/** @jsxImportSource @opentui/solid */
import { describe, expect, test } from "bun:test"
import type { GlobalEvent, Model, Provider } from "@legion/sdk/v2"
import { directory, json, mount, wait } from "../../../../cli/cmd/tui/sync-fixture"

function model(id: string): Model {
  return {
    id,
    providerID: "test",
    api: { id, url: "https://example.com", npm: "@ai-sdk/openai-compatible" },
    name: id,
    capabilities: {
      temperature: true,
      reasoning: false,
      attachment: false,
      toolcall: true,
      input: { text: true, audio: false, image: false, video: false, pdf: false },
      output: { text: true, audio: false, image: false, video: false, pdf: false },
      interleaved: false,
    },
    cost: { input: 0, output: 0, cache: { read: 0, write: 0 } },
    limit: { context: 128000, output: 4096 },
    status: "active",
    options: {},
    headers: {},
    release_date: "",
  }
}

function provider(id: string): Provider {
  return { id, name: id, source: "config", env: [], options: {}, models: { [id]: model(id) } }
}

function refreshed(): GlobalEvent {
  return {
    directory: "global",
    project: "proj_test",
    payload: { type: "models-dev.refreshed", properties: {} },
  } as unknown as GlobalEvent
}

describe("TUI model refresh", () => {
  test("refetches providers when models.dev publishes new models", async () => {
    let calls = 0
    const { app, emit, sync } = await mount((url) => {
      if (url.pathname !== "/config/providers") return
      calls += 1
      if (calls === 1) return json({ providers: {}, default: {} })
      return json({ providers: [provider("fresh")], default: { test: "fresh" } })
    })

    try {
      expect(sync.data.provider).toEqual([])

      emit(refreshed())
      await wait(() => sync.data.provider.some((item) => item.id === "fresh"))

      expect(sync.data.provider_default.test).toBe("fresh")
      expect(calls).toBe(2)
    } finally {
      app.renderer.destroy()
    }
  })

  test("keeps the current list when the refresh request fails", async () => {
    let calls = 0
    const { app, emit, sync } = await mount((url) => {
      if (url.pathname !== "/config/providers") return
      calls += 1
      if (calls === 1) return json({ providers: [provider("kept")], default: { test: "kept" } })
      return new Response("boom", { status: 500 })
    })

    try {
      await wait(() => sync.data.provider.some((item) => item.id === "kept"))

      emit(refreshed())
      await wait(() => calls === 2)
      await Bun.sleep(50)

      expect(sync.data.provider.map((item) => item.id)).toEqual(["kept"])
    } finally {
      app.renderer.destroy()
    }
  })
})