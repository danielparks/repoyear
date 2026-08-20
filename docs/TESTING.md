# Testing Guide

## Frontend and shared code

```sh
pnpm test
```

All tests use [Vitest] and are found in `*.test.ts` and `*.test.tsx` files, e.g.
[`src/model/Calendar.test.ts`] and [`src/components/RepositoryList.test.tsx`].

## Backend

```sh
pnpm test:backend
```

The backend’s tests are in `backend/src/**/*.test.ts`. Many of them build real
git repositories in temporary directories, so `git` must be installed.

## Smoke Test

```sh
pnpm test src/App.test.tsx
```

[`src/App.test.tsx`] runs offline using [Vitest’s built-in mocking] with
[fixture data] from GitHub. Its primary purpose is to verify that query data is
processed and displayed without errors.

### Updating fixture data

When you modify the GitHub GraphQL query or want to test with fresh data:

```sh
GITHUB_READONLY_TOKEN=ghp_your_token_here pnpm generate:fixture
```

See [`src/__fixtures__/README.md`][fixture data] for more information.

[Vitest]: https://vitest.dev/
[`src/model/Calendar.test.ts`]: ../src/model/Calendar.test.ts
[`src/components/RepositoryList.test.tsx`]: ../src/components/RepositoryList.test.tsx
[`src/App.test.tsx`]: ../src/App.test.tsx
[Vitest’s built-in mocking]: https://vitest.dev/guide/mocking
[fixture data]: ../src/__fixtures__/README.md
