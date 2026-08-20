# RepoYear development guide

This is a web application that shows GitHub contributions as a calendar heat
map, much like the one GitHub has. It displays a 53 by 7 grid with each cell
representing a day. Cells may contain multiple color segments indicating which
repositories were contributed to.

It has three parts:

1. A React/TypeScript app in the root directory.
2. A TypeScript API server in `backend/` (a pnpm workspace package with its own
   `package.json`).
3. The API contract in `shared/` (workspace package `repoyear-api`): Zod schemas
   and route paths imported by both of the above.

Both run on Node 26 and are managed with `pnpm` (see `packageManager` in
`package.json`). Node runs the TypeScript directly (type stripping), so source
must use only erasable syntax: no `enum`, no constructor parameter properties.
`tsc` enforces this with `erasableSyntaxOnly`.

## Codebase structure

### Entry points

The app has three modes, each with its own HTML file and TypeScript entry point:

1. **Dynamic mode** (`index.html` → `src/main.tsx`): Interactive mode that
   fetches data from GitHub via OAuth
2. **Static mode** (`static.html` → `src/static.tsx`): Displays pre-generated
   contribution data from `dist/assets/github.json` and `dist/assets/local.json`
3. **Compact mode** (`compact.html` → `src/compact.tsx`): Minimal static view
   without UI chrome

### Frontend structure (`src/`)

- **`model/`** - Core domain classes: `Calendar`, `Day`, `Repository`, `Filter`
- **`components/`** - React components
- **`hooks/`** - React hooks
- **`github/`** - GitHub GraphQL API client and types
- **`api/`** - Backend API client; validates responses against the schemas in
  `shared/`
- **`__fixtures__`** - Test data

### Backend structure (`backend/`)

TypeScript/Node API server that scans local git repositories for contribution
history not visible to GitHub, and handles OAuth token exchange with GitHub.

Uses Hono. Request and response schemas live in `shared/` (`repoyear-api`),
which must not depend on Hono, Node, or the DOM. The backend validates requests
with them, and the frontend validates responses at runtime, so a type change
shows up as a type error on both sides. Because an older frontend may talk to a
newer backend (the static builds are not redeployed with the server), response
changes must be backward compatible: add optional fields, don't remove or
retype them, and don't use `z.strictObject` on responses.

### Key concepts

- **Calendar**: Represents a user's contribution history, organized by days and
  repositories
- **Filter**: Controls which repositories are visible in the graph
- Each day can have contributions to multiple repositories, visualized with
  multiple colors per grid cell

## Dependencies and scripts

Use `pnpm add package` (with `-D` for a development dependency; add `-w` or
`--filter repoyear-backend` to pick the package).

As much configuration as possible should be put in `package.json`.

The static data scripts in `scripts/` and the backend are bundled into
self-contained `.mjs` files (`pnpm build:scripts`, `pnpm --filter
repoyear-backend build`) so that deploying them only requires Node.

## Branching

When creating a branch, prefix it with "claude-".

## Committing

This project has pre-commit hooks that check formatting, linting, types, and
tests.

Before committing, you will want to run something like:

    pnpm fmt && pnpm lint:fix && pnpm typecheck

Formatting is `oxfmt`; linting is `oxlint` with type-aware rules.

## Changelog

`CHANGELOG.md` security entries cover only issues affecting the deployed app,
the backend, or the release process. Do not list advisories that are limited to
development-only dependencies (build, test, and code generation tools).

## Code comments

Inline comments should only be used when the code isn't clear, the reason for
the code isn't clear, or there is a non-obvious consideration that future
developers should know about.

## Collaboration style

Let me know when you think I'm making a mistake, or if there is something that I
don't seem to have realized.

Be concise and avoid hype.
