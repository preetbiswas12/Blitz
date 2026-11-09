// kilocode_change new file
import { TextAttributes } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { activityCalendar } from "@opencode-ai/core/util/activity-calendar"
import { Effect } from "effect"
import { For, Show, createMemo, createResource } from "solid-js"
import { useDialog } from "@tui/ui/dialog"
import { useTheme, tint } from "@tui/context/theme"
import { Logo } from "@tui/component/logo"
import { get, totalTokens, type Stats } from "@/kilocode/session/stats"

const digits: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  ".": ["0", "0", "0", "0", "1"],
  K: ["101", "110", "100", "110", "101"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  B: ["110", "101", "110", "101", "110"],
  T: ["111", "010", "010", "010", "010"],
}

function statsNumber(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
}

export function StatsPoster(props: { stats: Stats }) {
  const dimensions = useTerminalDimensions()
  const { theme } = useTheme()
  const width = () => dimensions().width - 2
  const compact = () => dimensions().height < 38

  const tokens = createMemo(() => totalTokens(props.stats.tokens))
  const number = createMemo(() => statsNumber(tokens()))
  const letters = createMemo(() => Array.from(number()).map((char) => digits[char]))
  const large = () =>
    letters().every(Boolean) && letters().reduce((sum, char) => sum + char[0].length * 2 + 2, -2) <= width()

  const dates = createMemo(() =>
    new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).formatRange(
      new Date(props.stats.range.from),
      new Date(Math.max(props.stats.range.from, props.stats.range.to - 1)),
    ),
  )

  const calendar = createMemo(() =>
    activityCalendar({
      activity: props.stats.activity,
      from: props.stats.range.from,
      to: props.stats.range.to,
      maxWeeks: Math.floor((width() - 4) / 2),
    }),
  )

  const shades = createMemo(() => [
    theme.textMuted,
    ...[0.3, 0.5, 0.75, 1].map((alpha) => tint(theme.background, theme.primary, alpha)),
  ])

  const metrics = createMemo(() => [
    { label: "best streak", value: props.stats.streak, suffix: " days" },
    { label: "active days", value: props.stats.activeDays, suffix: "" },
    { label: "sessions", value: props.stats.sessions, suffix: "" },
  ])

  return (
    <box width="100%" height="100%" flexDirection="column" alignItems="center" gap={compact() ? 1 : 2}>
      <box width="100%" flexDirection={width() < 44 ? "column" : "row"} justifyContent="space-between">
        <text fg={theme.text} attributes={TextAttributes.BOLD}>
          legion / stats
        </text>
        <text fg={theme.textMuted}>{dates()}</text>
      </box>
      <Show when={!compact()}>
        <Logo />
      </Show>
      <box alignItems="center" gap={1}>
        <Show
          when={large()}
          fallback={
            <text fg={theme.text} attributes={TextAttributes.BOLD}>
              {number()}
            </text>
          }
        >
          <box>
            <For each={[0, 1, 2, 3, 4]}>
              {(row) => (
                <text fg={theme.text} selectable={false}>
                  {letters()
                    .map((char) => char[row].replaceAll("1", "██").replaceAll("0", "  "))
                    .join("  ")}
                </text>
              )}
            </For>
          </box>
        </Show>
        <text fg={theme.textMuted}>TOKENS</text>
      </box>
      <box flexDirection="column" width={4 + calendar().weeks.length * 2}>
        <box flexDirection="row">
          <text fg={theme.textMuted} width={4}>
            {" "}
          </text>
          <For each={calendar().months}>
            {(month) => (
              <text fg={theme.textMuted} width={month.span * 2}>
                {month.label.length <= month.span * 2 ? month.label : ""}
              </text>
            )}
          </For>
        </box>
        <For each={["M", "T", "W", "T", "F", "S", "S"]}>
          {(day, index) => (
            <box flexDirection="row" height={1}>
              <text fg={theme.textMuted} width={4}>
                {day + "   "}
              </text>
              <For each={calendar().weeks}>
                {(week) => (
                  <text fg={shades()[Math.max(0, week[index()].level)]} selectable={false} width={2}>
                    {week[index()].level < 0 ? "  " : week[index()].level === 0 ? "· " : "■ "}
                  </text>
                )}
              </For>
            </box>
          )}
        </For>
        <Show when={calendar().clipped}>
          <text fg={theme.textMuted}>Your last {calendar().weeks.length} weeks</text>
        </Show>
      </box>
      <box width="100%" flexDirection="row" justifyContent="space-around">
        <For each={metrics()}>
          {(metric) => (
            <box alignItems="center">
              <text fg={theme.text} attributes={TextAttributes.BOLD}>
                {statsNumber(metric.value)}
                {metric.suffix}
              </text>
              <text fg={theme.textMuted}>{metric.label}</text>
            </box>
          )}
        </For>
      </box>
      <box width="100%" flexDirection="row" justifyContent="flex-end">
        <text fg={theme.text}>legion.ai</text>
      </box>
    </box>
  )
}

export function DialogStats() {
  const dialog = useDialog()
  dialog.setSize("fullscreen") // kilocode_change - full-page stats poster
  const [result] = createResource(async () => {
    const now = new Date()
    return Effect.runPromise(
      get({
        from: new Date(now.getFullYear(), 0, 1).getTime(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      }),
    )
  })

  return (
    <box width="100%" height="100%" backgroundColor={useTheme().theme.background}>
      <scrollbox
        flexGrow={1}
        contentOptions={{
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100%",
          paddingTop: 1,
          paddingBottom: 1,
        }}
      >
        <Show
          when={!result.error}
          fallback={<text fg={useTheme().theme.error}>Could not load stats. Reopen /stats to try again.</text>}
        >
          <Show when={result()} fallback={<text fg={useTheme().theme.textMuted}>Gathering your stats…</text>}>
            {(value) => <StatsPoster stats={value()} />}
          </Show>
        </Show>
      </scrollbox>
    </box>
  )
}
