import type { useSDK } from "@tui/context/sdk"
import * as Log from "@opencode-ai/core/util/log"

type Sdk = ReturnType<typeof useSDK>

const log = Log.create({ service: "models-refresh" })

/** Matches ModelCache's TTL, so a poll always sees a freshly fetched catalog. */
export const POLL_MS = 5 * 60 * 1000

/**
 * Re-reads the provider catalog so models published after the TUI started show
 * up without a restart. Returns undefined when the refresh fails so the caller
 * keeps the list it already has.
 */
export async function refresh(sdk: Sdk, workspace: string | undefined) {
  try {
    const [providers, list] = await Promise.all([
      sdk.client.config.providers({ workspace }, { throwOnError: true }),
      sdk.client.provider.list({ workspace }, { throwOnError: true }),
    ])
    return { providers: providers.data, list: list.data }
  } catch (err) {
    log.warn("model refresh failed", { err })
    return undefined
  }
}