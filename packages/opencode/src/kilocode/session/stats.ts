/**
 * Session usage statistics for the `/stats` command.
 *
 * Aggregates token usage, cost, and daily activity from persisted sessions so
 * the TUI can render a poster with a streak and a contribution calendar.
 */
import { Database } from "@/storage/db"
import { MessageTable, SessionTable } from "@/session/session.sql"
import type { SessionID } from "@/session/schema"
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm"
import { Effect } from "effect"

export type Tokens = {
  input: number
  output: number
  reasoning: number
  cache: { read: number; write: number }
}

export type Stats = {
  range: { from: number; to: number }
  sessions: number
  subagents: number
  prompts: number
  steps: number
  tokens: Tokens
  cost: number
  activeDays: number
  streak: number
  activity: { date: string; steps: number }[]
  models: { id: string; providerID: string; steps: number; tokens: Tokens; cost: number }[]
}

type MessageRow = {
  sessionID: string
  parentID: string | null
  type: "user" | "assistant"
  timeCreated: number
  providerID: string | null
  modelID: string | null
  input: number | null
  output: number | null
  reasoning: number | null
  cacheRead: number | null
  cacheWrite: number | null
  cost: number | null
}

function emptyTokens(): Tokens {
  return { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } }
}

function addTokens(target: Tokens, source: Tokens) {
  target.input += source.input
  target.output += source.output
  target.reasoning += source.reasoning
  target.cache.read += source.cache.read
  target.cache.write += source.cache.write
}

function makeDateKey(timezone = "UTC") {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  return (time: number) => {
    const parts = Object.fromEntries(formatter.formatToParts(time).map((part) => [part.type, part.value]))
    return `${parts.year}-${parts.month}-${parts.day}`
  }
}

function dayOrdinal(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)
}

function longestStreak(days: string[]) {
  return days.reduce(
    (result, day, index) => {
      const previous = days[index - 1]
      const current = previous && dayOrdinal(day) - dayOrdinal(previous) === 1 ? result.current + 1 : 1
      return { current, longest: Math.max(result.longest, current) }
    },
    { current: 0, longest: 0 },
  ).longest
}

export const get = Effect.fn("SessionStats.get")(function* (input?: {
  from?: number
  to?: number
  timezone?: string
  sessionIDs?: string[]
}) {
  const to = input?.to ?? Date.now()
  const from = input?.from ?? 0
  const dateKey = makeDateKey(input?.timezone)

  const sessionIDs = input?.sessionIDs
  const rows = Database.use((db) =>
    db
      .select({
        sessionID: MessageTable.session_id,
        parentID: SessionTable.parent_id,
        type: sql<string>`json_extract(${MessageTable.data}, '$.role')`,
        timeCreated: MessageTable.time_created,
        providerID: sql<string | null>`json_extract(${MessageTable.data}, '$.providerID')`,
        modelID: sql<string | null>`json_extract(${MessageTable.data}, '$.modelID')`,
        input: sql<number | null>`json_extract(${MessageTable.data}, '$.tokens.input')`,
        output: sql<number | null>`json_extract(${MessageTable.data}, '$.tokens.output')`,
        reasoning: sql<number | null>`json_extract(${MessageTable.data}, '$.tokens.reasoning')`,
        cacheRead: sql<number | null>`json_extract(${MessageTable.data}, '$.tokens.cache.read')`,
        cacheWrite: sql<number | null>`json_extract(${MessageTable.data}, '$.tokens.cache.write')`,
        cost: sql<number | null>`json_extract(${MessageTable.data}, '$.cost')`,
      })
      .from(MessageTable)
      .innerJoin(SessionTable, eq(SessionTable.id, MessageTable.session_id))
      .where(
        and(
          sql`json_extract(${MessageTable.data}, '$.role') IN ('user', 'assistant')`,
          gte(MessageTable.time_created, from),
          lt(MessageTable.time_created, to),
          sessionIDs?.length ? inArray(MessageTable.session_id, sessionIDs as SessionID[]) : undefined,
        ),
      )
      .all(),
  ) as MessageRow[]

  const sessions = new Set<string>()
  const subagents = new Set<string>()
  const activity = new Map<string, number>()
  const models = new Map<string, Stats["models"][number]>()
  const totals = { prompts: 0, steps: 0, tokens: emptyTokens(), cost: 0 }

  for (const row of rows) {
    if (row.parentID === null) sessions.add(row.sessionID)
    else subagents.add(row.sessionID)
    if (row.type === "user") {
      if (row.parentID === null) totals.prompts++
      continue
    }
    totals.steps++
    const tokens: Tokens = {
      input: row.input ?? 0,
      output: row.output ?? 0,
      reasoning: row.reasoning ?? 0,
      cache: { read: row.cacheRead ?? 0, write: row.cacheWrite ?? 0 },
    }
    addTokens(totals.tokens, tokens)
    totals.cost += row.cost ?? 0
    const day = dateKey(row.timeCreated)
    activity.set(day, (activity.get(day) ?? 0) + 1)
    if (!row.providerID || !row.modelID) continue
    const key = `${row.providerID}/${row.modelID}`
    const model = models.get(key) ?? {
      id: row.modelID,
      providerID: row.providerID,
      steps: 0,
      tokens: emptyTokens(),
      cost: 0,
    }
    models.set(key, model)
    model.steps++
    model.cost += row.cost ?? 0
    addTokens(model.tokens, tokens)
  }

  const days = [...activity.entries()].sort(([a], [b]) => a.localeCompare(b))
  return {
    range: { from, to },
    sessions: sessions.size,
    subagents: subagents.size,
    prompts: totals.prompts,
    steps: totals.steps,
    tokens: totals.tokens,
    cost: totals.cost,
    activeDays: days.length,
    streak: longestStreak(days.map(([date]) => date)),
    activity: days.map(([date, steps]) => ({ date, steps })),
    models: [...models.values()].sort((a, b) => totalTokens(b.tokens) - totalTokens(a.tokens)),
  } satisfies Stats
})

export function totalTokens(tokens: Tokens) {
  return tokens.input + tokens.output + tokens.reasoning + tokens.cache.read + tokens.cache.write
}
