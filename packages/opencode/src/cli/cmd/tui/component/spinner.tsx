import { Show } from "solid-js"
import { useTheme } from "../context/theme"
import { useKV } from "../context/kv"
import type { JSX } from "@opentui/solid"
import type { RGBA } from "@opentui/core"
import "./spinner-renderable"
import { ShimmerText } from "./shimmer-text"

import { SPINNER_FRAMES } from "./spinner-frames"

export { SPINNER_FRAMES }

export function Spinner(props: { children?: JSX.Element; color?: RGBA; shimmer?: RGBA }) {
  const { theme } = useTheme()
  const kv = useKV()
  const color = () => props.color ?? theme.textMuted
  const animations = () => kv.get("animations_enabled", true)
  return (
    <Show when={animations()} fallback={<text fg={color()}>{props.children ? <>... {props.children}</> : "..."}</text>}>
      <Show
        when={props.shimmer}
        fallback={
          <box flexDirection="row" gap={1}>
            <spinner frames={SPINNER_FRAMES} interval={80} color={color()} />
            <Show when={props.children}>
              <text fg={color()}>{props.children}</text>
            </Show>
          </box>
        }
      >
        {(shimmer) => (
          <ShimmerText fg={color()} shimmer={shimmer()}>
            {SPINNER_FRAMES[0]} {props.children}
          </ShimmerText>
        )}
      </Show>
    </Show>
  )
}