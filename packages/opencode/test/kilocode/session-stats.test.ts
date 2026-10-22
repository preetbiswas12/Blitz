import { describe, expect } from "bun:test"
import { Effect } from "effect"
import { get, totalTokens } from "../../src/kilocode/session/stats"
import { MessageV2 } from "../../src/session/message-v2"
import { ProviderID, ModelID } from "../../src/provider/schema"
import { Session } from "../../src/session/session"
import { MessageID, SessionID } from "../../src/session/schema"
import * as Log from "@opencode-ai/core/util/log"
import { testEffect } from "../lib/effect"

void Log.init({ print: false })

const it = testEffect(Session.defaultLayer)

const model = { providerID: ProviderID.make("test"), modelID: ModelID.make("test-model") }

function assistant(sessionID: SessionID, parentID: MessageID, input: number, output: number): MessageV2.Assistant {
  return {
    id: MessageID.ascending(),
    role: "assistant",
    parentID,
    sessionID,
    mode: "build",
    agent: "build",
    cost: 0,
    path: { cwd: "/tmp", root: "/tmp" },
    tokens: { input, output, reasoning: 0, cache: { read: 0, write: 0 } },
    modelID: model.modelID,
    providerID: model.providerID,
    time: { created: Date.now() },
  }
}

describe("session stats", () => {
  it.instance("aggregates tokens, sessions, and daily activity", () =>
    Effect.gen(function* () {
      const svc = yield* Session.Service
      const session = yield* svc.create({ title: "stats" })

      const user = yield* svc.updateMessage({
        id: MessageID.ascending(),
        role: "user",
        sessionID: session.id,
        agent: "build",
        model,
        time: { created: Date.now() },
      })
      yield* svc.updateMessage(assistant(session.id, user.id, 100, 20))

      const stats = yield* get({ from: 0, sessionIDs: [session.id] })

      expect(stats.sessions).toBe(1)
      expect(stats.steps).toBe(1)
      expect(stats.tokens.input).toBeGreaterThanOrEqual(100)
      expect(stats.tokens.output).toBeGreaterThanOrEqual(20)
      expect(totalTokens(stats.tokens)).toBe(
        stats.tokens.input +
          stats.tokens.output +
          stats.tokens.reasoning +
          stats.tokens.cache.read +
          stats.tokens.cache.write,
      )
      expect(stats.activeDays).toBeGreaterThanOrEqual(1)
      expect(stats.streak).toBeGreaterThanOrEqual(1)
      expect(stats.activity.length).toBe(stats.activeDays)
      expect(stats.activity.every((day) => day.steps > 0)).toBe(true)
    }),
  )

  it.instance("counts child sessions as subagents", () =>
    Effect.gen(function* () {
      const svc = yield* Session.Service
      const parent = yield* svc.create({ title: "parent" })
      const child = yield* svc.create({ parentID: parent.id, title: "child" })

      const user = yield* svc.updateMessage({
        id: MessageID.ascending(),
        role: "user",
        sessionID: child.id,
        agent: "build",
        model,
        time: { created: Date.now() },
      })
      yield* svc.updateMessage(assistant(child.id, user.id, 5, 5))

      const stats = yield* get({ from: 0, sessionIDs: [parent.id, child.id] })

      // The child session's messages carry the parent's id, so they count as a
      // subagent rather than a top-level session.
      expect(stats.subagents).toBe(1)
      expect(stats.sessions).toBe(0)
    }),
  )
})
