import { expect, test } from "vitest";

import { createLogger, Level } from "../logging.ts";
import { githubResponse } from "../test/github_fixtures.ts";
import { exchangeOAuthToken, refreshOAuthToken } from "./github.ts";

const credentials = {
  githubClientId: "client-id",
  githubClientSecret: "client-secret",
};

const silentLogger = createLogger(Level.Silent);

function withFetch<T>(
  handler: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  run: () => Promise<T>,
): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = handler as typeof fetch;
  return run().finally(() => {
    globalThis.fetch = original;
  });
}

test("exchangeOAuthToken success, expiring token", async () => {
  const result = await withFetch(
    (_input, init) => {
      const body = JSON.parse(init?.body as string);
      expect(body).toStrictEqual({
        client_id: "client-id",
        client_secret: "client-secret",
        code: "the-code",
      });
      return Promise.resolve(
        githubResponse({
          access_token: "abc123",
          token_type: "bearer",
          refresh_token: "refresh123",
          expires_in: 28_800,
          refresh_token_expires_in: 15_897_600,
        }),
      );
    },
    () => exchangeOAuthToken(credentials, "the-code", silentLogger),
  );

  expect(result).toStrictEqual({
    ok: true,
    value: {
      accessToken: "abc123",
      refreshToken: "refresh123",
      expiresIn: 28_800,
      refreshTokenExpiresIn: 15_897_600,
    },
  });
});

test("exchangeOAuthToken success, non-expiring token", async () => {
  const result = await withFetch(
    () =>
      Promise.resolve(
        githubResponse({ access_token: "abc123", token_type: "bearer" }),
      ),
    () => exchangeOAuthToken(credentials, "the-code", silentLogger),
  );

  expect(result).toStrictEqual({
    ok: true,
    value: {
      accessToken: "abc123",
      refreshToken: undefined,
      expiresIn: undefined,
      refreshTokenExpiresIn: undefined,
    },
  });
});

test("exchangeOAuthToken GitHub-declared error", async () => {
  const result = await withFetch(
    () =>
      Promise.resolve(
        githubResponse({
          error: "bad_verification_code",
          error_description: "The code passed is incorrect or expired.",
          error_uri: "https://docs.github.com/apps/managing-oauth-apps",
        }),
      ),
    () => exchangeOAuthToken(credentials, "bad-code", silentLogger),
  );

  expect(result.ok).toStrictEqual(false);
  if (!result.ok) {
    expect(result.error).toStrictEqual(
      "The code passed is incorrect or expired. (bad_verification_code, " +
        "https://docs.github.com/apps/managing-oauth-apps)",
    );
  }
});

test("exchangeOAuthToken network failure returns a generic error", async () => {
  const result = await withFetch(
    () => Promise.reject(new Error("network down")),
    () => exchangeOAuthToken(credentials, "code", silentLogger),
  );

  expect(result).toStrictEqual({
    ok: false,
    error: "Service temporarily unavailable",
  });
});

test("exchangeOAuthToken HTTP failure returns a generic error", async () => {
  const result = await withFetch(
    () => Promise.resolve(new Response("bad gateway", { status: 502 })),
    () => exchangeOAuthToken(credentials, "code", silentLogger),
  );

  expect(result).toStrictEqual({
    ok: false,
    error: "Service temporarily unavailable",
  });
});

test("refreshOAuthToken sends grant info and returns the new token", async () => {
  const result = await withFetch(
    (_input, init) => {
      const body = JSON.parse(init?.body as string);
      expect(body).toStrictEqual({
        client_id: "client-id",
        client_secret: "client-secret",
        grant_type: "refresh_token",
        refresh_token: "the-refresh-token",
      });
      return Promise.resolve(
        githubResponse({
          access_token: "new-token",
          token_type: "bearer",
          refresh_token: "new-refresh-token",
          expires_in: 28_800,
          refresh_token_expires_in: 15_897_600,
        }),
      );
    },
    () => refreshOAuthToken(credentials, "the-refresh-token", silentLogger),
  );

  expect(result).toStrictEqual({
    ok: true,
    value: {
      accessToken: "new-token",
      refreshToken: "new-refresh-token",
      expiresIn: 28_800,
      refreshTokenExpiresIn: 15_897_600,
    },
  });
});

test("refreshOAuthToken surfaces a GitHub-declared error", async () => {
  const result = await withFetch(
    () =>
      Promise.resolve(
        githubResponse({
          error: "bad_refresh_token",
          error_description:
            "The refresh token passed is incorrect or expired.",
          error_uri: "https://docs.github.com/apps/managing-oauth-apps",
        }),
      ),
    () => refreshOAuthToken(credentials, "bad-refresh-token", silentLogger),
  );

  expect(result.ok).toStrictEqual(false);
  if (!result.ok) {
    expect(result.error).toStrictEqual(
      "The refresh token passed is incorrect or expired. " +
        "(bad_refresh_token, https://docs.github.com/apps/managing-oauth-apps)",
    );
  }
});
