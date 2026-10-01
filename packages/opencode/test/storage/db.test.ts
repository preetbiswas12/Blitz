import { describe, expect } from "bun:test"
import path from "path"
import fs from "fs/promises"
import os from "os"
import { Effect } from "effect"
import { Global } from "@opencode-ai/core/global"
import { InstallationChannel } from "@opencode-ai/core/installation/version"
import { RuntimeFlags } from "@/effect/runtime-flags"
import { Database } from "@/storage/db"
import { LegacyPath } from "@/kilocode/storage/legacy-path" // kilocode_change
import { it } from "../lib/effect"

describe("Database.getChannelPath", () => {
  it.effect("returns database path for the current channel", () =>
    Effect.gen(function* () {
      const flags = yield* RuntimeFlags.Service
      const safe = InstallationChannel.replace(/[^a-zA-Z0-9._-]/g, "-")
      const expected = ["latest", "beta", "prod"].includes(InstallationChannel)
        ? path.join(Global.Path.data, "legion.db") // kilocode_change
        : path.join(Global.Path.data, `legion-${safe}.db`) // kilocode_change

      expect(Database.getChannelPath(flags)).toBe(expected)
    }).pipe(Effect.provide(RuntimeFlags.layer())),
  )

  it.effect("uses the shared database path when channel databases are disabled", () =>
    Effect.gen(function* () {
      const flags = yield* RuntimeFlags.Service

      expect(Database.getChannelPath(flags)).toBe(path.join(Global.Path.data, "legion.db")) // kilocode_change
    }).pipe(Effect.provide(RuntimeFlags.layer({ disableChannelDb: true }))),
  )

  it.effect("accepts RuntimeFlags with skipMigrations for database callers", () =>
    Effect.gen(function* () {
      const flags = yield* RuntimeFlags.Service

      expect(flags.skipMigrations).toBe(true)
      expect(Database.getChannelPath(flags)).toBe(Database.getChannelPath({ disableChannelDb: flags.disableChannelDb }))
    }).pipe(Effect.provide(RuntimeFlags.layer({ skipMigrations: true }))),
  )
})

// kilocode_change start
describe("LegacyPath", () => {
  const scope = Effect.gen(function* () {
    const dir = yield* Effect.promise(() => fs.mkdtemp(path.join(os.tmpdir(), "legacy-path-")))
    return { dir: yield* Effect.promise(() => fs.realpath(dir)), dispose: () => fs.rm(dir, { recursive: true, force: true }) }
  })

  const withDir = <A>(body: (dir: string) => Promise<A>) =>
    Effect.gen(function* () {
      const { dir, dispose } = yield* scope
      return yield* Effect.promise(() => body(dir).finally(dispose))
    })

  it.live("returns the new name when nothing exists yet", () =>
    withDir(async (dir) => {
      const next = path.join(dir, "legion.db")
      expect(LegacyPath.file(next, [path.join(dir, "kilo.db")])).toBe(next)
      expect(await fs.readdir(dir)).toEqual([])
    }),
  )

  it.live("moves a legacy database and its write-ahead log onto the new name", () =>
    withDir(async (dir) => {
      const old = path.join(dir, "kilo.db")
      const next = path.join(dir, "legion.db")
      await fs.writeFile(old, "db")
      await fs.writeFile(old + "-wal", "wal")
      await fs.writeFile(old + "-shm", "shm")

      expect(LegacyPath.file(next, [old])).toBe(next)
      expect((await fs.readdir(dir)).sort()).toEqual(["legion.db", "legion.db-shm", "legion.db-wal"])
      expect(await fs.readFile(next, "utf-8")).toBe("db")
      expect(await fs.readFile(next + "-wal", "utf-8")).toBe("wal")
    }),
  )

  it.live("prefers the most recent legacy name and leaves an existing new name alone", () =>
    withDir(async (dir) => {
      const names = ["opencode.db", "kilo.db"]
      for (const name of names) await fs.writeFile(path.join(dir, name), name)
      const next = path.join(dir, "legion.db")

      // `previous` is ordered newest-first, so the opencode entry must be ignored.
      expect(LegacyPath.file(next, [path.join(dir, "kilo.db"), path.join(dir, "opencode.db")])).toBe(next)
      expect(await fs.readFile(next, "utf-8")).toBe("kilo.db")
      expect(await fs.readFile(path.join(dir, "opencode.db"), "utf-8")).toBe("opencode.db")

      // A second call must be a no-op rather than clobbering the migrated data.
      await fs.writeFile(path.join(dir, "kilo.db"), "stale")
      expect(LegacyPath.file(next, [path.join(dir, "kilo.db")])).toBe(next)
      expect(await fs.readFile(next, "utf-8")).toBe("kilo.db")
    }),
  )

  it.live("stays on the legacy path when the rename fails", () =>
    withDir(async (dir) => {
      const old = path.join(dir, "kilo.db")
      await fs.writeFile(old, "db")
      // A directory at the target cannot be replaced by a file rename on any platform.
      await fs.mkdir(path.join(dir, "legion.db"))

      expect(LegacyPath.file(path.join(dir, "legion.db"), [old])).toBe(old)
    }),
  )

  it.live("migrates a legacy directory", () =>
    withDir(async (dir) => {
      const old = path.join(dir, "kilo-sandbox-policy")
      await fs.mkdir(old)
      await fs.writeFile(path.join(old, "state.json"), "{}")
      const next = path.join(dir, "legion-sandbox-policy")

      expect(LegacyPath.dir(next, [old])).toBe(next)
      expect(await fs.readdir(next)).toEqual(["state.json"])
      expect(await fs.readdir(dir)).toEqual(["legion-sandbox-policy"])
    }),
  )
})
// kilocode_change end