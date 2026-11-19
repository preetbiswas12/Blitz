# Publishing Legion CLI to npm

Legion CLI is published as `@legioncli/cli` with platform-specific optional dependencies (`@legioncli/cli-darwin-arm64`, `@legioncli/cli-darwin-x64`, `@legioncli/cli-linux-arm64`, `@legioncli/cli-linux-x64`, `@legioncli/cli-win32-arm64`, `@legioncli/cli-win32-x64`).

## Recommended: GitHub Actions (trusted publishing)

Use the **Build and Publish** workflow (`.github/workflows/build-and-publish.yml`, `workflow_dispatch`) from the publishing repo.

### One-time npm setup (per package)

For each of the 7 packages above, configure a trusted publisher on npmjs.com:

1. **Packages → (package) → Settings → Trusted Publisher → GitHub Actions**
2. Organization/user: `preetbiswas12`
3. Repository: `Blitz`
4. Workflow filename: `build-and-publish.yml`
5. Environment: leave blank
6. **Allowed actions:** enable `npm publish` (configs created after Sep 3, 2026 default to stage-only)

Notes:
- A newly created trusted-publisher config must complete its first successful publish within 2 days or it expires.
- Trusted publishing requires npm CLI ≥ 11.5.1 in the workflow; the workflow upgrades npm before publishing.
- With trusted publishing, provenance is generated automatically for eligible publishes.

### Running a release

1. Ensure the workflow file on the publishing repo includes the latest `.github/workflows/build-and-publish.yml` from this repo.
2. Trigger **Actions → Build and Publish** and choose a bump (`patch`/`minor`/`major`) or an explicit version.
3. The workflow builds all platforms, publishes each platform package, then publishes `@legioncli/cli`.

## Token-based publishing (fallback)

If you cannot use OIDC yet, publish with an npm token that is allowed to publish (e.g. a granular access token with publish rights for the `@legioncli` scope, or a classic automation token where permitted). In GitHub Actions this is read from the `NPM_TOKEN` secret.

Limitations:
- In npm 11+, non-interactive CI cannot satisfy an OTP challenge; an `EOTP` error means the provided credential is not valid for 2FA-bypass publishing in that context.
- 2FA-bypass granular tokens are being restricted for direct publishing (see [npm docs](https://docs.npmjs.com/trusted-publishers) and [GitHub changelog](https://github.blog/changelog/2026-07-31-restricting-npm-bypass2fa-granular-access-tokens/)); migrate to trusted publishing.

## Local build and manual publish

```bash
cd packages/opencode
bun run build
```

Build artifacts are written under `packages/opencode/dist/` (one directory per `@legioncli/cli-*` platform package). The main `@legioncli/cli` package is assembled by the workflow; for a manual publish, mirror the packaging steps in `.github/workflows/build-and-publish.yml` (copy `bin/`, `script/postinstall.mjs`, license/readme, generate `package.json` with `optionalDependencies` pointing at the platform package versions).

Publish order: platform packages first, then `@legioncli/cli`.

```bash
# from each dist/@legioncli/cli-*/ directory
npm publish --access public

# then from the assembled dist/@legioncli/cli directory
npm publish --access public
```

## User installation

```bash
npm install -g @legioncli/cli
```

The installer resolves the matching platform package via `optionalDependencies` and exposes the `legion` (and `legioncli`) binaries.
