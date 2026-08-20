import { expect, test } from "vitest";

import { createLogger, Level } from "../logging.ts";
import { Home, tempDir } from "../test/fixtures.ts";
import { githubResponse } from "../test/github_fixtures.ts";
import { createApp } from "./app.ts";

function baseState(scanConfig?: {
  repos: { root: string; replaceRoot?: string }[];
}) {
  return {
    githubClientId: "id",
    githubClientSecret: "secret",
    version: "1.2.3",
    logger: createLogger(Level.Silent),
    scanConfig,
  };
}

test("GET /api/health", async () => {
  const app = createApp(baseState());
  const res = await app.request("/api/health");
  expect(res.status).toStrictEqual(200);
  expect(await res.json()).toStrictEqual({ status: "ok" });
});

test("GET /api/version", async () => {
  const app = createApp(baseState());
  const res = await app.request("/api/version");
  expect(res.status).toStrictEqual(200);
  expect(await res.json()).toStrictEqual({ version: "1.2.3" });
});

test("GET /api/contributions with no scan config", async () => {
  const app = createApp(baseState());
  const res = await app.request("/api/contributions");
  expect(res.status).toStrictEqual(200);
  expect(await res.json()).toStrictEqual({ repos: {} });
});

test("GET /api/contributions scans configured repos", async () => {
  const home = await Home.init(await tempDir());
  const repo = await home.gitInit("repo");
  await repo.makeCommit(0);

  const app = createApp(
    baseState({ repos: [{ root: repo.path, replaceRoot: "BASE" }] }),
  );
  const res = await app.request("/api/contributions");
  expect(res.status).toStrictEqual(200);
  const body = await res.json();
  expect(Object.keys(body.repos)).toStrictEqual(["BASE"]);
  expect(body.repos.BASE.length).toStrictEqual(1);
});

test("GET /api/oauth/callback requires a code", async () => {
  const app = createApp(baseState());
  const res = await app.request("/api/oauth/callback");
  expect(res.status).toStrictEqual(400);
});

test("GET /api/oauth/callback surfaces GitHub errors as 400", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (() =>
    Promise.resolve(
      githubResponse({
        error: "bad_verification_code",
        error_description: "expired",
        error_uri: "https://docs.github.com/apps/managing-oauth-apps",
      }),
    )) as typeof fetch;

  try {
    const app = createApp(baseState());
    const res = await app.request("/api/oauth/callback?code=bad");
    expect(res.status).toStrictEqual(400);
    const body = await res.json();
    expect(body.message).toStrictEqual(
      "expired (bad_verification_code, " +
        "https://docs.github.com/apps/managing-oauth-apps)",
    );
    expect(typeof body.requestId).toStrictEqual("string");
  } finally {
    globalThis.fetch = original;
  }
});

test("GET /api/oauth/callback returns the token on success", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (() =>
    Promise.resolve(
      githubResponse({ access_token: "abc123", token_type: "bearer" }),
    )) as typeof fetch;

  try {
    const app = createApp(baseState());
    const res = await app.request("/api/oauth/callback?code=good");
    expect(res.status).toStrictEqual(200);
    expect(await res.json()).toStrictEqual({ accessToken: "abc123" });
  } finally {
    globalThis.fetch = original;
  }
});

test("GET /api/oauth/refresh requires a camelCase refreshToken", async () => {
  const app = createApp(baseState());
  const res = await app.request("/api/oauth/refresh?refresh_token=x");
  expect(res.status).toStrictEqual(400);
});
