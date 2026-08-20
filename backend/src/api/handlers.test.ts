import { expect, test } from "vitest";

import { createLogger, Level } from "../logging.ts";
import { Home, tempDir } from "../test/fixtures.ts";
import { getContributions } from "./handlers.ts";

const baseState = {
  githubClientId: "id",
  githubClientSecret: "secret",
  scanConfig: undefined,
  version: "test",
  logger: createLogger(Level.Silent),
};

test("getContributions with no scan config returns empty", async () => {
  expect(await getContributions(baseState)).toStrictEqual({});
});

test("getContributions scans configured repos", async () => {
  const home = await Home.init(await tempDir());
  const repo = await home.gitInit("repo");
  await repo.makeCommit(0);

  const result = await getContributions({
    ...baseState,
    scanConfig: { repos: [{ root: repo.path, replaceRoot: "BASE" }] },
  });

  expect(Object.keys(result)).toStrictEqual(["BASE"]);
  expect(result.BASE.length).toStrictEqual(1);
});

test("getContributions skips repos that fail to scan", async () => {
  const home = await Home.init(await tempDir());
  const good = await home.gitInit("good");
  await good.makeCommit(0);
  const empty = await home.gitInit("empty"); // no commits: fails to scan

  const result = await getContributions({
    ...baseState,
    scanConfig: {
      repos: [
        { root: good.path, replaceRoot: "GOOD" },
        { root: empty.path, replaceRoot: "EMPTY" },
      ],
    },
  });

  expect(Object.keys(result)).toStrictEqual(["GOOD"]);
});
