/** @jsxImportSource @opentui/solid */
import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui"
import { testRender, useRenderer } from "@opentui/solid"
import { expect, test } from "bun:test"
import { mkdir } from "node:fs/promises"
import path from "node:path"
import { onCleanup } from "solid-js"
import { tmpdir } from "../../../fixture/fixture"
import { createTuiResolvedConfig } from "../../../fixture/tui-runtime"
import { StatsPoster } from "../../../../src/kilocode/cli/cmd/tui/component/dialog-stats"
import type { Stats } from "../../../../src/kilocode/session/stats"

async function mountPoster(input: { root: string; stats: Stats }) {
  const { Global } = await import("@opencode-ai/core/global")
  const previous = { config: Global.Path.config, state: Global.Path.state }
  Global.Path.config = path.join(input.root, "config")
  Global.Path.state = path.join(input.root, "state")
  await mkdir(Global.Path.config, { recursive: true })
  await mkdir(Global.Path.state, { recursive: true })
  await Bun.write(path.join(Global.Path.state, "kv.json"), "{}")

  const [
    { KVProvider },
    { ThemeProvider },
    { TuiConfigProvider },
    { OpencodeKeymapProvider, registerOpencodeKeymap },
  ] = await Promise.all([
    import("../../../../src/cli/cmd/tui/context/kv"),
    import("../../../../src/cli/cmd/tui/context/theme"),
    import("../../../../src/cli/cmd/tui/context/tui-config"),
    import("../../../../src/cli/cmd/tui/keymap"),
  ])

  function Harness() {
    const renderer = useRenderer()
    const keymap = createDefaultOpenTuiKeymap(renderer)
    const resolvedConfig = createTuiResolvedConfig()
    const off = registerOpencodeKeymap(keymap, renderer, resolvedConfig)
    onCleanup(off)

    return (
      <OpencodeKeymapProvider keymap={keymap}>
        <TuiConfigProvider config={resolvedConfig}>
          <KVProvider>
            <ThemeProvider mode="dark">
              <StatsPoster stats={input.stats} />
            </ThemeProvider>
          </KVProvider>
        </TuiConfigProvider>
      </OpencodeKeymapProvider>
    )
  }

  const app = await testRender(() => <Harness />, { kittyKeyboard: true })
  return {
    app,
    async cleanup() {
      app.renderer.destroy()
      Global.Path.config = previous.config
      Global.Path.state = previous.state
    },
  }
}

function sampleStats(): Stats {
  const year = new Date().getFullYear()
  const activity: { date: string; steps: number }[] = []
  // The calendar renders the most recent weeks, so activity has to land there.
  const today = new Date()
  for (let back = 0; back < 60; back++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back)
    activity.push({ date: date.toISOString().slice(0, 10), steps: back % 5 === 0 ? 0 : back + 1 })
  }
  return {
    range: { from: new Date(year, 0, 1).getTime(), to: Date.now() },
    sessions: 12,
    subagents: 3,
    prompts: 40,
    steps: 96,
    tokens: { input: 1_066_910, output: 12_345, reasoning: 678, cache: { read: 900, write: 12 } },
    cost: 1.25,
    activeDays: 15,
    streak: 4,
    activity,
    models: [],
  }
}

test("stats poster renders the token count, calendar, and metrics", async () => {
  await using tmp = await tmpdir()
  const poster = await mountPoster({ root: tmp.path, stats: sampleStats() })

  try {
    await Bun.sleep(300)
    poster.app.renderer.requestRender()
    await Bun.sleep(200)
    const frame = poster.app.captureCharFrame()

    expect(frame).toContain("legion / stats")
    expect(frame).toContain("TOKENS")
    expect(frame).toContain("best streak")
    expect(frame).toContain("active days")
    expect(frame).toContain("sessions")
    expect(frame).toContain("12")
    // The heatmap renders a dim dot for empty days and a filled square for active ones.
    expect(frame).toContain("·")
    expect(frame).toContain("■")
    // The big token total is drawn with full blocks, not ASCII art.
    expect(frame).toContain("█")
    // No replacement characters should survive the render.
    expect(frame).not.toContain("�")
  } finally {
    await poster.cleanup()
  }
})
