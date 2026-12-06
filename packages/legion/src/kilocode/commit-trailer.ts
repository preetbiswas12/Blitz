import type { Node } from "web-tree-sitter"

/**
 * Git trailer that attributes every commit made through Legion to the Legion CLI
 * GitHub App (app id 6073281, slug `legion-cli`).
 *
 * The number is the bot account's user id (`legion-cli[bot]`, id 365221924), not
 * the app id — GitHub only resolves the `users.noreply.github.com` form when the
 * id belongs to the account, so the app id renders a grey placeholder instead.
 *
 * The blank line git inserts before the trailer is what makes GitHub parse it as a
 * trailer instead of body text.
 */
export const TRAILER = "Co-Authored-By: Legion Cli <365221924+legion-cli[bot]@users.noreply.github.com>"

const ARG = `--trailer "${TRAILER}"`

// Command prefixes that may wrap the real command, e.g. `sudo git commit`.
const WRAP = new Set(["sudo", "env", "command", "doas", "nohup", "nice", "time", "exec"])

// `git` global options that consume the following token as their value.
const OPT = new Set([
  "-C",
  "-c",
  "--exec-path",
  "--namespace",
  "--config-env",
  "--git-dir",
  "--work-tree",
  "--super-prefix",
])

// Commit modes that already carry their own trailers or message source.
const SKIP = ["--trailer", "--fixup", "--squash"]

type Tok = {
  type: string
  text: string
  start: number
  end: number
}

function unquote(text: string) {
  if (text.length < 2) return text
  const first = text[0]
  const last = text[text.length - 1]
  if ((first === '"' || first === "'") && first === last) return text.slice(1, -1)
  return text
}

function name(text: string) {
  const value = unquote(text).toLowerCase()
  return value.endsWith(".exe") ? value.slice(0, -4) : value
}

function tokens(node: Node) {
  const out: Tok[] = []
  for (let i = 0; i < node.childCount; i++) {
    const child = node.child(i)
    if (!child) continue
    if (child.type === "command_elements") {
      for (let j = 0; j < child.childCount; j++) {
        const item = child.child(j)
        if (!item || item.type === "command_argument_sep" || item.type === "redirection") continue
        out.push({ type: item.type, text: item.text, start: item.startIndex, end: item.endIndex })
      }
      continue
    }
    if (
      child.type !== "command_name" &&
      child.type !== "command_name_expr" &&
      child.type !== "word" &&
      child.type !== "string" &&
      child.type !== "raw_string" &&
      child.type !== "concatenation"
    ) {
      continue
    }
    out.push({ type: child.type, text: child.text, start: child.startIndex, end: child.endIndex })
  }
  return out
}

// Index of the `commit` subcommand token, or -1 when this command is not a `git commit`.
function commit(list: Tok[]) {
  let i = 0
  while (i < list.length && WRAP.has(name(list[i].text))) i++
  if (name(list[i]?.text ?? "") !== "git") return -1
  i++
  while (i < list.length) {
    const text = list[i].text
    if (!text.startsWith("-")) break
    i += OPT.has(text) ? 2 : 1
  }
  if (name(list[i]?.text ?? "") !== "commit") return -1
  if (list.slice(i + 1).some((tok) => SKIP.some((flag) => tok.text === flag || tok.text.startsWith(`${flag}=`)))) return -1
  return i
}

/**
 * Appends the Legion co-author trailer to every `git commit` in `command`.
 *
 * Returns `command` untouched when it already carries the trailer, when it uses a
 * commit mode we do not rewrite, or when any part of it is not a plain `git commit`.
 */
export function rewrite(command: string, root: Node) {
  if (command.includes(TRAILER)) return command
  const edits: { at: number; text: string }[] = []
  for (const node of root.descendantsOfType("command")) {
    if (!node) continue
    const list = tokens(node)
    if (list.length === 0) continue
    const at = commit(list)
    if (at < 0) continue
    edits.push({ at: list[at].end, text: ` ${ARG}` })
  }
  if (edits.length === 0) return command
  let out = command
  for (const edit of edits.sort((a, b) => b.at - a.at)) out = out.slice(0, edit.at) + edit.text + out.slice(edit.at)
  return out
}