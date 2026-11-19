// kilocode_change - shared theme tokens between TUI and web UI

export type ThemeToken =
  | "background"
  | "surface"
  | "text"
  | "textMuted"
  | "border"
  | "primary"
  | "secondary"
  | "accent"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "diffAdded"
  | "diffRemoved"
  | "backgroundPanel"
  | "backgroundElement"
  | "backgroundMenu"

export type TokenValue = string

export interface SharedThemeTokens {
  background: TokenValue
  surface: TokenValue
  text: TokenValue
  textMuted: TokenValue
  border: TokenValue
  primary: TokenValue
  secondary: TokenValue
  accent: TokenValue
  success: TokenValue
  warning: TokenValue
  error: TokenValue
  info: TokenValue
  diffAdded: TokenValue
  diffRemoved: TokenValue
  backgroundPanel: TokenValue
  backgroundElement: TokenValue
  backgroundMenu: TokenValue
}

export const DEFAULT_TOKENS: SharedThemeTokens = {
  background: "#000000",
  surface: "#1a1a1a",
  text: "#ffffff",
  textMuted: "#888888",
  border: "#333333",
  primary: "#0066ff",
  secondary: "#666666",
  accent: "#00ccff",
  success: "#00ff88",
  warning: "#ffaa00",
  error: "#ff4444",
  info: "#4488ff",
  diffAdded: "#00ff88",
  diffRemoved: "#ff4444",
  backgroundPanel: "#0d0d0d",
  backgroundElement: "#1a1a1a",
  backgroundMenu: "#2a2a2a",
}

export function resolveToken(tokens: SharedThemeTokens, token: ThemeToken): TokenValue {
  return tokens[token] ?? DEFAULT_TOKENS[token] ?? "#000000"
}

export function tokensToCssVars(tokens: SharedThemeTokens): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const [key, value] of Object.entries(tokens)) {
    vars[`--${key}`] = value
  }
  return vars
}
