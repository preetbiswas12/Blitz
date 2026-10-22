#!/usr/bin/env bun
// kilocode_change - patches @opentui/solid to re-export missing solid-js primitives
// that babel-preset-solid needs when compiling JSX with moduleName: "@opentui/solid"
import { readFileSync, writeFileSync, existsSync } from "fs"
import { join } from "path"

const target = join(
  import.meta.dir,
  "../node_modules/@opentui/solid/index.js",
)

if (!existsSync(target)) {
  process.exit(0) // not installed yet, skip
}

const content = readFileSync(target, "utf8")

if (content.includes("kilocode_change - re-export solid-js primitives")) {
  process.exit(0) // already patched
}

const reexport = `// kilocode_change - re-export solid-js primitives that babel-preset-solid needs
export { Show, For, Switch, Match, Suspense, ErrorBoundary, Index, splitProps } from "solid-js"

`

// Anchor on the export block that carries writeSolidToScrollback; it is the
// first `export {` in the file on both 0.2.x and 0.6.x.
const anchor = content.indexOf("export {")
if (anchor === -1) {
  console.error("patch-opentui-solid: could not find insertion point")
  process.exit(1)
}

writeFileSync(target, content.slice(0, anchor) + reexport + content.slice(anchor))
console.log("patch-opentui-solid: patched @opentui/solid/index.js")
