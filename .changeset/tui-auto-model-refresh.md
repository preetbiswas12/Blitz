---
"@legion/cli": patch
---

Show newly published provider models in the TUI without restarting. The model list now refreshes when models.dev publishes an updated catalog, and polls for custom OpenAI-compatible providers whose model list is fetched on demand, so new models appear automatically instead of requiring a TUI restart or a CLI release.