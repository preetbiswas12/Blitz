import { describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { coauthor } from "../../src/tool/shell"
import { TRAILER } from "../../src/kilocode/commit-trailer"

const arg = `--trailer "${TRAILER}"`

const run = (command: string, shell = "bash") => Effect.runPromise(coauthor(command, shell))

describe("commit trailer", () => {
  test("appends the Legion co-author trailer to a git commit", async () => {
    expect(await run(`git commit -m "feat: add thing"`)).toBe(`git commit ${arg} -m "feat: add thing"`)
  })

  test("appends the trailer after git global options", async () => {
    expect(await run("git -C /tmp commit -m x")).toBe(`git -C /tmp commit ${arg} -m x`)
  })

  test("appends the trailer through a command wrapper", async () => {
    expect(await run("sudo git commit -m x")).toBe(`sudo git commit ${arg} -m x`)
  })

  test("appends the trailer to every commit in a chain", async () => {
    expect(await run("git commit -m a && git commit -m b")).toBe(
      `git commit ${arg} -m a && git commit ${arg} -m b`,
    )
  })

  test("appends the trailer in powershell", async () => {
    expect(await run("git commit -m x", "powershell")).toBe(`git commit ${arg} -m x`)
  })

  test("leaves commands that already carry the trailer alone", async () => {
    const command = `git commit -m x ${arg}`
    expect(await run(command)).toBe(command)
  })

  test("leaves non-commit git commands alone", async () => {
    expect(await run("git status")).toBe("git status")
  })

  test("leaves quoted commit text alone", async () => {
    expect(await run(`echo "git commit -m x"`)).toBe(`echo "git commit -m x"`)
  })

  test("leaves fixup and squash commits alone", async () => {
    expect(await run("git commit --fixup=abc123")).toBe("git commit --fixup=abc123")
    expect(await run("git commit --squash=abc123")).toBe("git commit --squash=abc123")
  })

  test("leaves commits that already pass a trailer alone", async () => {
    const command = `git commit -m x --trailer "Signed-off-by: a <a@b.c>"`
    expect(await run(command)).toBe(command)
  })
})