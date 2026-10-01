/**
 * Forward-migration for paths renamed by rebranding Legion.
 *
 * The data directories were renamed `opencode` -> `kilo` -> `legion`, but file
 * names inside them were left behind, so a fresh install and an upgraded one
 * disagreed on where their state lived. Rather than fall back to the old name
 * forever, move the old file to the new name the first time it is opened.
 *
 * A SQLite database can only be moved together with its write-ahead log:
 * transactions committed to `db-wal` are not in `db` until a checkpoint runs.
 * The database itself is moved first so that an interrupted migration leaves a
 * complete database under the new name and an orphaned log under the old one,
 * which costs a few uncheckpointed commits instead of a torn database.
 */
import { renameSync, statSync } from "fs"
import * as Log from "@opencode-ai/core/util/log"

const log = Log.create({ service: "storage.legacy-path" })

const SIDECARS = ["", "-wal", "-shm"]

/**
 * Tests the *type* as well as existence: a leftover directory sitting where a
 * database is expected must not be mistaken for one, or the caller is handed a
 * path that cannot be opened and the migration is skipped entirely.
 */
function is(target: string, type: "file" | "directory") {
  try {
    const stat = statSync(target)
    return type === "file" ? stat.isFile() : stat.isDirectory()
  } catch {
    return false
  }
}

export namespace LegacyPath {
  /**
   * Returns `next`, moving the first existing entry of `previous` onto it.
   *
   * Never clobbers: if `next` already exists the legacy paths are left alone,
   * which also makes this idempotent across runs and safe to call while another
   * process may be opening the same data directory.
   */
  export function file(next: string, previous: string[]) {
    if (is(next, "file")) return next
    const from = previous.find((candidate) => is(candidate, "file"))
    if (!from) return next
    try {
      for (const suffix of SIDECARS) {
        if (!is(from + suffix, "file")) continue
        if (is(next + suffix, "file")) continue
        renameSync(from + suffix, next + suffix)
      }
    } catch (err) {
      log.warn("could not rename legacy database, staying on the old path", {
        from,
        to: next,
        error: err instanceof Error ? err.message : String(err),
      })
      return from
    }
    return next
  }

  /** Same contract as {@link file}, for a directory with no sidecar files. */
  export function dir(next: string, previous: string[]) {
    if (is(next, "directory")) return next
    const from = previous.find((candidate) => is(candidate, "directory"))
    if (!from) return next
    try {
      renameSync(from, next)
    } catch (err) {
      log.warn("could not rename legacy directory, staying on the old path", {
        from,
        to: next,
        error: err instanceof Error ? err.message : String(err),
      })
      return from
    }
    return next
  }
}