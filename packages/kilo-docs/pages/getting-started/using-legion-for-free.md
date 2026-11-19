---
title: "Using Legion for Free"
description: "How to use Legion for free — Auto Free, finding free models, free autocomplete, and free background tasks"
---

# Using Legion for Free

Legion can be used completely free of charge. There are three places where Legion uses AI model inference, and each can be configured to use free models.

## Where Legion Uses Models

1. **Agentic interactions** — Conversations with coding agents in IDE extensions (VS Code, JetBrains), CLI, and cloud services like App Builder and Code Reviewer
2. **Autocomplete** — In-editor code completions as you type (IDE extensions only)
3. **Background tasks** — Automatic session titles and context summarization

Each of these consumes credits by default. **To use Legion entirely for free, configure all three to use free models.**

## Free Agentic Usage

Legion provides free models for coding tasks through the Legion Gateway and partner providers.

### Auto Free

The easiest way to get started is [**Auto Free**](/docs/code-with-ai/agents/auto-model) (`kilo-auto/free`). This is a Legion-provided model tier that automatically routes your requests to the best available free models — no configuration needed.

{% callout type="warning" title="Data handling for Auto Free" %}
Auto Free may route your requests to providers that log prompts and outputs and use them to improve their services. Do not submit personal or confidential data when using Auto Free. In particular, it may route to NVIDIA's free endpoints.

For NVIDIA free endpoints (Super/Ultra/etc): Trial use only - do not submit personal or confidential data. Your use is logged for security purposes and to improve NVIDIA products and services. The logged session data for improvement purposes is not linked to your identity or any persistent identifier. For more information about our data processing practices, see our [Privacy Policy](https://www.nvidia.com/en-us/about-nvidia/privacy-policy/). By interacting with this endpoint, you consent to our collection, recording, and use of such information and the [NVIDIA API Trial Terms of Service](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf).
{% /callout %}

### Finding Other Free Models

You can also browse and select individual free models. In the model picker, type `free` to filter the list — free models are clearly labeled across all platforms.

**In the IDE Extensions (VS Code, JetBrains):**

1. Click on the current model below the chat window
2. Type `free` in the search box
3. Select any model labeled "(free)"

**In the CLI:**

1. Run `kilo` to open the CLI
2. Use the `/models` command
3. Type `free` to filter the list

{% callout type="note" %}
Some free models may be rate limited by the upstream provider. If you hit a rate limit, try switching to a different free model.
{% /callout %}

### OpenCode Zen

[OpenCode Zen](https://opencode.ai/zen) offers a set of free models. Connect it from the CLI with the `/connect` command:

1. Run `/connect`
2. Select **OpenCode Zen**
3. Choose **Login with OpenCode** — your browser opens the OpenCode device page
4. Approve the request in the browser; the models become available immediately

If you already have an OpenCode API key, choose **API key** instead and paste it. Setting `OPENCODE_API_KEY` in your environment works too, and takes precedence over a stored key.

The models you get depend on the account you signed in with. Signing in stores the OpenCode account and makes it the active console account, so your Legion organization config is not applied while it is active. Run `legion console switch` to switch back to your Legion account.

{% callout type="note" %}
Without signing in, only models marked free are shown for OpenCode Zen, and they are rate limited. Signing in unlocks the rest of the catalog for your account.
{% /callout %}

### Cloud Tasks

Legion's cloud services — App Builder, Code Reviewer, and others — also support free models. Select any model labeled "(free)" in the model dropdown when configuring a cloud task.

{% callout type="tip" %}
Available free models change over time as Legion partners with different inference providers. Subscribe to our blog or join our [Discord](https://legion.ai/discord) for updates.
{% /callout %}

## Free Autocomplete

Legion's autocomplete feature provides AI-powered code completions as you type in IDE extensions.

By default, autocomplete routes through the Legion provider and uses credits. If you run out of credits without a free alternative configured, autocomplete stops working — but your main coding workflow is unaffected.

### How to Get It Free

Add your own Mistral AI API key via **BYOK (Bring Your Own Key)** on the Legion Gateway. Mistral offers a free tier for Codestral. When you configure a BYOK key, autocomplete requests use your key directly — at no cost on your Legion balance.

See the [Mistral Setup Guide](/docs/code-with-ai/features/autocomplete/mistral-setup) for step-by-step instructions.

## Free Background Tasks

Legion uses a small model in the background for tasks like session titling. By default this is Auto Small, which consumes credits. If the small model is unavailable, Legion falls back to your primary model — which may also consume credits if it's a paid model.

To avoid credit usage for background tasks, set the small model to a free model:

**In the VS Code extension:** Go to **Settings → Models** and change the small model to any free model.

**In the CLI:** Set the `small_model` parameter in `~/.config/kilo/config.json`:

```json
{
  "small_model": "your-preferred-free-model"
}
````json
{
  "small_model": "your-preferred-free-model"
}
```

Replace `your-preferred-free-model` with any free model from the model picker.

## Related Resources

- [Auto Model](/docs/code-with-ai/agents/auto-model) — Smart model routing including the free tier
- [Mistral Setup Guide](/docs/code-with-ai/features/autocomplete/mistral-setup) — Free autocomplete via BYOK
- [Autocomplete](/docs/code-with-ai/features/autocomplete) — Full autocomplete documentation
- [CLI Documentation](/docs/code-with-ai/platforms/cli) — Complete CLI reference

