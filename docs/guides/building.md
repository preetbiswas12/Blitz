# Build Process

Legion CLI is built with Bun and packaged as `@legioncli/cli` plus per-platform optional packages.

## Development

```bash
# Run in development mode (from repo root)
bun run dev

# Run with arguments
bun run dev -- help
bun run dev -- run "implement feature"
```

## Production build

```bash
cd packages/opencode
bun run build
```

Build artifacts are written to `packages/opencode/dist/` as platform package directories (for example `dist/@legioncli/cli-linux-x64/`) containing the `legion` binary and bundled assets.

For a single-platform local build:

```bash
cd packages/opencode
bun run script/build.ts --single --skip-install
```

## Checks

```bash
# Typecheck all packages (from repo root)
bun turbo typecheck

# Lint (from repo root)
bun run lint

# Tests (from packages/opencode, not repo root)
cd packages/opencode
bun test

# Single test
bun test ./test/tool/tool-define.test.ts
```

## Release

npm releases are published via the **Build and Publish** GitHub Actions workflow (`.github/workflows/build-and-publish.yml`). It builds all platforms, publishes platform packages, then publishes `@legioncli/cli`. The workflow is OIDC/trusted-publishing ready (npm CLI upgraded in CI); configure trusted publishers for the `@legioncli/*` packages on npmjs.com or provide a valid `NPM_TOKEN`.

See [npm.md](../../npm.md) for publishing details and trusted-publisher setup.

## Troubleshooting

```bash
# Clean and rebuild
rm -rf packages/opencode/dist
bun install
cd packages/opencode && bun run build
```

If a build or test fails, fix the introduced issue before considering the change ready. For targeted investigation, run package-level typecheck/tests for the area you changed.
