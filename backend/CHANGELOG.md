# Change log

All notable changes to this project will be documented in this file.

## main branch

### Changed

- Rewrote the backend in TypeScript for Node 26 (previously Rust). Local repo
  scanning now shells out to `git` instead of linking `libgit2`.
- The backend is now distributed as a single `repoyear-backend.mjs` file that
  requires Node 26 or later, rather than as per-platform binaries.
- The frontend and backend now share Zod schemas (`shared/`) instead of an
  OpenAPI spec and generated client. The backend no longer serves
  `/api/openapi.json`. The frontend validates responses at runtime.
- The HTTP API now uses camelCase field names (`accessToken`, `refreshToken`,
  `expiresIn`, `refreshTokenExpiresIn`, `requestId`, `errorCode`) and the
  `refreshToken` query parameter, instead of snake_case.
