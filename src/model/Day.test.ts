import { assert, expect, test } from "vitest";

import { Calendar, Day, Filter, Repository, RepositoryDay } from "./index.ts";

function testRepoDay() {
  return new RepositoryDay(new Repository("https://github.com/test/repo"));
}

test("RepositoryDay should start with zero counts", () => {
  const repoDay = testRepoDay();
  expect(repoDay.commitCount).toStrictEqual(0);
  expect(repoDay.created).toStrictEqual(0);
  expect(repoDay.issues).toStrictEqual(new Set());
  expect(repoDay.prs).toStrictEqual(new Set());
  expect(repoDay.reviews).toStrictEqual(new Set());
  expect(repoDay.count()).toStrictEqual(0);
});

test("RepositoryDay should add commits", () => {
  const repoDay = testRepoDay();
  repoDay.addCommits(5);
  expect(repoDay.commitCount).toStrictEqual(5);
  expect(repoDay.count()).toStrictEqual(5);
});

test("RepositoryDay should add multiple commits", () => {
  const repoDay = testRepoDay();
  repoDay.addCommits(3);
  repoDay.addCommits(2);
  expect(repoDay.commitCount).toStrictEqual(5);
  expect(repoDay.count()).toStrictEqual(5);
});

test("RepositoryDay should add repository creation", () => {
  const repoDay = testRepoDay();
  repoDay.addCreate();
  expect(repoDay.created).toStrictEqual(1);
  expect(repoDay.count()).toStrictEqual(1);
});

test("RepositoryDay should count all contribution types", () => {
  const repoDay = testRepoDay();
  repoDay.addCommits(3);
  repoDay.addCreate();
  repoDay.issues.add("https://github.com/test/repo/issues/1");
  repoDay.issues.add("https://github.com/test/repo/issues/2");
  repoDay.prs.add("https://github.com/test/repo/pull/1");
  repoDay.reviews.add("https://github.com/test/repo/pull/1#review");

  expect(repoDay.count()).toStrictEqual(8);
});

test("Day should calculate known contribution count", () => {
  const day = new Day(new Date(2025, 0, 15), 10);
  const repo1 = new Repository("https://github.com/test/repo1");
  const repo2 = new Repository("https://github.com/test/repo2");

  const repoDay1 = new RepositoryDay(repo1);
  repoDay1.addCommits(3);
  day.repositories.set(repo1.url, repoDay1);

  const repoDay2 = new RepositoryDay(repo2);
  repoDay2.addCommits(2);
  repoDay2.issues.add("https://github.com/test/repo2/issues/1");
  day.repositories.set(repo2.url, repoDay2);

  expect(day.knownContributionCount()).toStrictEqual(6);
});

test("Day.unknownCount() is correct when 0", () => {
  const day = new Day(new Date(2025, 0, 15), 5);
  const repoDay = testRepoDay();
  repoDay.addCommits(5);
  day.repositories.set(repoDay.url(), repoDay);

  const calendar = new Calendar("testuser", [day]);
  calendar.updateRepoCounts();

  expect(day.unknownCount()).toStrictEqual(0);
});

test("Day.unknownCount() is correct extra specific commits", () => {
  // Sometimes there is no summary data, but there is specific data.
  const day = new Day(new Date(2025, 0, 15), null);
  const repoDay = testRepoDay();
  repoDay.addCommits(5);
  day.repositories.set(repoDay.url(), repoDay);

  const calendar = new Calendar("testuser", [day]);
  calendar.updateRepoCounts();

  expect(day.unknownCount()).toStrictEqual(0);
});

test("Day.unknownCount() is correct when greater than 0", () => {
  const day = new Day(new Date(2025, 0, 15), 10);
  const repoDay = testRepoDay();
  repoDay.addCommits(5);
  day.repositories.set(repoDay.url(), repoDay);

  const calendar = new Calendar("testuser", [day]);
  calendar.updateRepoCounts();

  expect(day.unknownCount()).toStrictEqual(5);
});

test("Day should filter repositories by filter", () => {
  const day = new Day(new Date(2025, 0, 15));
  const repo1 = new Repository("https://github.com/test/repo1");
  const repo2 = new Repository("https://github.com/test/repo2");

  day.repositories.set(repo1.url, new RepositoryDay(repo1));
  day.repositories.set(repo2.url, new RepositoryDay(repo2));

  const filter = Filter.withOnlyRepos(repo1.url);
  const filtered = day.filteredRepos(filter);

  expect(filtered.length).toStrictEqual(1);
  expect(filtered[0].url()).toStrictEqual(repo1.url);
});

test("Day.filteredCount() should only include filtered repos", () => {
  const day = new Day(new Date(2025, 0, 15));
  const repo1 = new Repository("https://github.com/test/repo1");
  const repo2 = new Repository("https://github.com/test/repo2");

  const repoDay1 = new RepositoryDay(repo1);
  repoDay1.addCommits(3);
  day.repositories.set(repo1.url, repoDay1);

  const repoDay2 = new RepositoryDay(repo2);
  repoDay2.addCommits(5);
  day.repositories.set(repo2.url, repoDay2);

  const filter = Filter.withOnlyRepos(repo1.url);
  expect(day.filteredCount(filter)).toStrictEqual(3);
});

test("Day.filteredCount() should filter unknowns", () => {
  const day = new Day(new Date(2025, 0, 15), 9);
  const repo1 = new Repository("https://github.com/test/repo1");
  const repo2 = new Repository("https://github.com/test/repo2");

  const repoDay1 = new RepositoryDay(repo1);
  repoDay1.addCommits(3);
  day.repositories.set(repo1.url, repoDay1);

  const repoDay2 = new RepositoryDay(repo2);
  repoDay2.addCommits(5);
  day.repositories.set(repo2.url, repoDay2);

  const filter = Filter.withOnlyRepos(repo1.url);
  expect(day.filteredCount(filter)).toStrictEqual(3);
});

test("Day should check if day has specific repo", () => {
  const day = new Day(new Date(2025, 0, 15));
  const repo = new Repository("https://github.com/test/repo");
  day.repositories.set(repo.url, new RepositoryDay(repo));

  assert(day.hasRepo("https://github.com/test/repo"));
  assert(!day.hasRepo("https://github.com/other/repo"));
});

test.skipIf(Intl.DateTimeFormat().resolvedOptions().timeZone === "UTC")(
  "Day.dateString() is in the local timezone",
  () => {
    for (let h = 0; h < 24; h++) {
      expect(new Day(new Date(2025, 0, 1, h)).dateString()).toStrictEqual(
        "2025-01-01",
      );
    }
  },
);
