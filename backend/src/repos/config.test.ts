import { mkdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "vitest";

import { Home, tempDir } from "../test/fixtures.ts";
import { type Config, configRepoIter, parseConfig } from "./config.ts";

test("parseConfig", () => {
  const config = parseConfig(`{
    // a comment, since this is JSONC
    "repos": [
      { "root": "/srv/git", "replaceRoot": "oxidized.org:git" },
      { "root": "/home/daniel/special-repo" },
    ],
  }`);

  expect(config).toStrictEqual({
    repos: [
      { root: "/srv/git", replaceRoot: "oxidized.org:git" },
      { root: "/home/daniel/special-repo", replaceRoot: undefined },
    ],
  });
});

/** Get a comparable, sorted summary of everything `configRepoIter` yields. */
async function summarizeConfig(config: Config): Promise<string[]> {
  const results: string[] = [];
  for await (const item of configRepoIter(config)) {
    results.push(
      "error" in item ? `Err(${item.error})` : `Ok(${item.name}, ${item.path})`,
    );
  }
  results.sort();
  return results;
}

test("empty_config", async () => {
  expect(await summarizeConfig(parseConfig('{"repos": []}'))).toStrictEqual([]);
});

test("tree_no_repos", async () => {
  const home = await Home.init(await tempDir());
  await mkdir(join(home.path, "a/b/c1"), { recursive: true });
  await mkdir(join(home.path, "a/b/c2"), { recursive: true });
  await writeFile(join(home.path, "a/foo"), "n/a\n");

  expect(await summarizeConfig({ repos: [{ root: home.path }] })).toStrictEqual(
    [],
  );
});

test("tree_is_repo_unnamed", async () => {
  const home = await Home.init(await tempDir());
  const repo = await home.gitInit("repo");
  await repo.makeCommit(0);

  const results = await summarizeConfig({ repos: [{ root: repo.path }] });
  expect(results.length).toStrictEqual(1);
  expect(results[0].startsWith(`Ok(${repo.path}, `)).toStrictEqual(true);
  expect(results[0].endsWith(".git)")).toStrictEqual(true);
});

test("tree_is_repo_named", async () => {
  const home = await Home.init(await tempDir());
  const repo = await home.gitInit("repo");
  await repo.makeCommit(0);

  const results = await summarizeConfig({
    repos: [{ root: repo.path, replaceRoot: "BASE" }],
  });
  expect(results.length).toStrictEqual(1);
  expect(results[0].startsWith("Ok(BASE, ")).toStrictEqual(true);
  expect(results[0].endsWith(".git)")).toStrictEqual(true);
});

test("tree_contains_repos_named", async () => {
  const home = await Home.init(await tempDir());
  const repo1 = await home.gitInit("repos/one");
  await repo1.makeCommit(0);
  const repo2 = await home.gitInit("repos/two");
  await repo2.makeCommit(0);
  const repo3 = await home.gitInit("three");
  await repo3.makeCommit(0);

  const results = await summarizeConfig({
    repos: [{ root: home.path, replaceRoot: "BASE" }],
  });
  expect(results.length).toStrictEqual(3);
  const names = results.map((r) => r.slice(0, r.indexOf(", ") + 1));
  expect(names.sort()).toStrictEqual(
    ["Ok(BASE/repos/one,", "Ok(BASE/repos/two,", "Ok(BASE/three,"].sort(),
  );
});

test("tree_contains_symlinked_repo_unnamed", async () => {
  const home = await Home.init(await tempDir());
  const repo = await home.gitInit("real/repo");
  await repo.makeCommit(0);
  await mkdir(join(home.path, "base"), { recursive: true });
  await symlink(join(home.path, "real/repo"), join(home.path, "base/link"));

  const results = await summarizeConfig({
    repos: [{ root: join(home.path, "base") }],
  });
  expect(results.length).toStrictEqual(1);
  expect(
    results[0].startsWith(`Ok(${join(home.path, "base/link")}, `),
  ).toStrictEqual(true);
});

test("tree_contains_symlinked_repo_named", async () => {
  const home = await Home.init(await tempDir());
  const repo = await home.gitInit("real/repo");
  await repo.makeCommit(0);
  await mkdir(join(home.path, "base"), { recursive: true });
  await symlink(join(home.path, "real/repo"), join(home.path, "base/link"));

  const results = await summarizeConfig({
    repos: [{ root: join(home.path, "base"), replaceRoot: "BASE" }],
  });
  expect(results.length).toStrictEqual(1);
  expect(results[0].startsWith("Ok(BASE/link, ")).toStrictEqual(true);
});
