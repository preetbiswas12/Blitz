// kilocode_change - new file
import { createResource, Show } from "solid-js"
import { TextAttributes } from "@opentui/core"
import { useTheme } from "@tui/context/theme"
import { Filesystem } from "@/util/filesystem"

export function FilePreview(props: {
  filePath: string
  lineStart?: number
  lineEnd?: number
  onClose: () => void
}) {
  const { theme } = useTheme()

  const [content] = createResource(async () => {
    try {
      const text = await Filesystem.readText(props.filePath)
      const lines = text.split("\n")
      const start = props.lineStart ?? 1
      const end = props.lineEnd ?? lines.length
      return lines.slice(start - 1, end).join("\n")
    } catch {
      return `Error reading file: ${props.filePath}`
    }
  })

  return (
    <box
      flexDirection="column"
      border={["left"]}
      borderColor={theme.border}
      paddingLeft={1}
      paddingRight={1}
      flexGrow={1}
    >
      <box flexDirection="row" justifyContent="space-between" marginBottom={1}>
        <text fg={theme.text} attributes={TextAttributes.BOLD}>
          {props.filePath}
          {props.lineStart && <span style={{ fg: theme.textMuted }}> (lines {props.lineStart}-{props.lineEnd})</span>}
        </text>
        <text fg={theme.textMuted}>[Press Esc to close]</text>
      </box>
      <box flexGrow={1} overflow="hidden">
        <Show when={content()}>
          <text fg={theme.text}>{content()}</text>
        </Show>
      </box>
    </box>
  )
}
