# Change log

All notable changes to this project will be documented in this file.

Security fixes are listed here when they affect the deployed app, the backend,
or the release process. Advisories in development-only dependencies (build,
test, and code generation tools) are not.

## main branch

- No longer blurs days with contributions from unknown sources after data is
  fully loaded. This makes days with contributions to private repositories
  easier to understand.
- Reduced max lightness from 99% to 96%, since 99% looked white.
- Removed refresh/reload distinction because the new multi-year capable data
  model does not support it.
- Now displays “Loading…” instead of “No contributions data” when loading data
  from GitHub before any data has arrived.
- No longer loses cached data when the GitHub token refreshes.
- Extend calendar map to the edges of the screen in narrow windows or on mobile.

### Breaking changes

- The static data scripts (`scripts/generate-static.ts` and
  `scripts/check-static-data.ts`) now run on Node 26 instead of Deno. Releases
  include self-contained `generate-static.mjs` and `check-static-data.mjs`
  bundles that only need Node.

#### Backend

- Rewrote the backend in TypeScript for Node 26 (previously Rust). Local repo
  scanning now shells out to `git` instead of linking `libgit2`.
- The backend is now distributed as a single `repoyear-backend.mjs` file that
  requires Node 26 or later, rather than as per-platform binaries.
- The HTTP API now uses camelCase field names (`accessToken`, `refreshToken`,
  `expiresIn`, `refreshTokenExpiresIn`, `requestId`, `errorCode`) and the
  `refreshToken` query parameter, instead of snake_case.
- The local repo configuration file is now JSONC formatted instead of TOML.

### Development

- Development tooling moved from Deno to pnpm, Vitest, oxlint, and oxfmt.
- Updated frontend dependencies, including React 19.3, Vite 8.3, and Vitest 5.
- The frontend and backend now share Zod schemas (`shared/`) instead of an
  OpenAPI spec and generated client. The backend no longer serves
  `/api/openapi.json`. The frontend validates responses at runtime.

## 0.8.1 (2026-03-07)

- Bugfix: if local contributions were displayed with GitHub contributions some
  high activity days would appear blank.

## 0.8.0 (2026-02-14)

- You can now select multiple days to get a summary of those days.
- Lightness function is now logarithmic.
- Other users’ contributions can now be displayed with `?user=username`.

## 0.7.0 (2026-01-04)

- Now able to scan and visualize contributions on local repositories.
- GitHub authorization now allows collecting data about private repos.
- Significant UI improvements.
