import { expect, test } from "vitest";
import * as z from "zod/mini";

import {
  ContributionsResponseSchema,
  OAuthTokenResponseSchema,
} from "./index.ts";

test("response schemas ignore unknown fields", () => {
  const parsed = z.parse(OAuthTokenResponseSchema, {
    accessToken: "a",
    addedByANewerServer: 1,
  });
  expect(parsed).toStrictEqual({ accessToken: "a" });
});

test("response schemas reject wrong shapes", () => {
  expect(
    z.safeParse(ContributionsResponseSchema, { repos: { a: ["x"] } }).success,
  ).toStrictEqual(false);
});
