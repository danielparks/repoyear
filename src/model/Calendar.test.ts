import { assert, expect, test } from "vitest";

import * as gql from "../github/gql.ts";
import { Calendar, Day, Repository } from "./index.ts";

test("Calendar should return repository URLs", () => {
  const calendar = new Calendar("testuser");
  calendar.repositories.set(
    "https://github.com/test/repo1",
    new Repository("https://github.com/test/repo1"),
  );
  calendar.repositories.set(
    "https://github.com/test/repo2",
    new Repository("https://github.com/test/repo2"),
  );

  const urls = [...calendar.repoUrls()];
  urls.sort();
  expect(urls).toStrictEqual([
    "https://github.com/test/repo1",
    "https://github.com/test/repo2",
  ]);
});

test("Calendar should calculate max contributions", () => {
  const days = [
    new Day(new Date(2025, 0, 1), 5),
    new Day(new Date(2025, 0, 2), 10),
    new Day(new Date(2025, 0, 3), 3),
  ];
  const calendar = new Calendar("testuser", days);
  calendar.updateRepoCounts();
  expect(calendar.maxContributions()).toStrictEqual(10);
});

test("Calendar.updateRepoCounts() should clear stale unknown repo", () => {
  const date = new Date(2025, 0, 1);
  // Simulates progressive loading: summary arrives first (all contributions
  // appear unknown), then specific events arrive that account for everything.
  const calendar = new Calendar("testuser", [new Day(date, 5)]);

  // First call: summary only, no specific repos yet.
  calendar.updateRepoCounts();

  // Add specific events that account for all contributions.
  calendar.repoDay(date, "repo1")!.setCommits(5);

  // Second call: should clear the stale "unknown" RepositoryDay.
  calendar.updateRepoCounts();

  const day = calendar.day(date);
  expect(day?.unknownCount()).toStrictEqual(0);
  expect(day?.repositories.has("unknown")).toStrictEqual(false);
});

test("Calendar should sort repos by contribution count", () => {
  const date = new Date(2025, 0, 1);
  const calendar = new Calendar("testuser", [new Day(date)]);
  calendar.repoDay(date, "repo1")!.setCommits(5);
  calendar.repoDay(date, "repo2")!.setCommits(10);
  calendar.repoDay(date, "repo3")!.setCommits(3);
  calendar.updateRepoCounts();

  const sorted = calendar
    .mostUsedRepos()
    .map((repo) => `${repo.url} ${repo.contributions}`);
  expect(sorted).toStrictEqual(["repo2 10", "repo1 5", "repo3 3"]);
});

test("Calendar should assign distinct hues to repos by usage", () => {
  const date = new Date(2025, 0, 1);
  const calendar = new Calendar("testuser", [new Day(date)]);

  const repo1 = new Repository("https://github.com/test/repo1");
  calendar.repositories.set(repo1.url, repo1);
  calendar.repoDay(date, repo1.url)!.setCommits(10);

  const repo2 = new Repository("https://github.com/test/repo2");
  calendar.repositories.set(repo2.url, repo2);
  calendar.repoDay(date, repo2.url)!.setCommits(5);

  const repo3 = new Repository("https://github.com/test/repo3");
  calendar.repositories.set(repo3.url, repo3);
  calendar.repoDay(date, repo3.url)!.setCommits(3);

  calendar.updateRepoCounts();
  calendar.updateRepoColors();

  expect(repo1.hue).toStrictEqual(285);
  expect(repo2.hue).toStrictEqual(340);
  expect(repo3.hue).toStrictEqual(35);
});

test("Calendar should wrap hues around 360 degrees", () => {
  const calendar = new Calendar("testuser");

  for (let i = 0; i < 10; i++) {
    const repo = new Repository(`https://github.com/test/repo${i}`);
    repo.contributions = 10 - i;
    calendar.repositories.set(repo.url, repo);
  }

  calendar.updateRepoColors();

  const repos = calendar.mostUsedRepos();
  expect(repos[7].hue).toStrictEqual((285 + 55 * 7) % 360);
});

test("Calendar should deduplicate repositories", () => {
  const calendar = new Calendar("testuser");
  const repoData = {
    url: "https://github.com/test/repo",
    isFork: false,
    isPrivate: false,
  } as gql.Repository;

  const repo1 = calendar.internRepository(repoData);
  const repo2 = calendar.internRepository(repoData);

  expect(repo1).toBe(repo2);
  expect(calendar.repositories.size).toStrictEqual(1);
});

/**
 * Check that a week has 7 sequential days starting with `startDate`, a Sunday.
 */
function assertWeek(week: Day[], startDate: Date, msg = "") {
  let prefix = "";
  if (msg.length > 0) {
    prefix = `${msg}: `;
  }

  expect(week.length, `${prefix}week has 7 days`).toStrictEqual(7);

  const date = new Date(week[0].date);
  expect(date, `${prefix}week starts ${startDate.toString()}`).toStrictEqual(
    startDate,
  );
  expect(date.getDay(), `${prefix}week starts on Sunday`).toStrictEqual(0);
  week.forEach((day, i) => {
    expect(
      day.date,
      `${prefix}day ${i} must equal day ${i - 1} + 1`,
    ).toStrictEqual(date);
    date.setDate(date.getDate() + 1);
  });
}

/**
 * Check that there are `count` valid, sequential weeks in `weeks`.
 */
function assertWeeks(weeks: Day[][], count: number, startDate: Date, msg = "") {
  let prefix = "";
  if (msg.length > 0) {
    prefix = `${msg}: `;
  }

  expect(weeks.length, `${prefix}has ${count} weeks`).toStrictEqual(count);
  if (count == 0) {
    return;
  }

  const sunday = new Date(startDate);
  weeks.forEach((week, i) => {
    assertWeek(week, sunday, `${prefix}week ${i}`);
    sunday.setDate(sunday.getDate() + 7);
  });
}

/**
 * Convert weeks to contributions.
 */
function weeksToContributions(weeks: Day[][]): (number | null)[][] {
  return weeks.map((week) => week.map((day) => day.contributionCount));
}

/**
 * Check that there are `count` valid, sequential weeks in `weeks`.
 */
function assertWeeksContributions(
  weeks: Day[][],
  startDate: Date,
  contributions: (number | null)[][],
  msg = "",
) {
  let prefix = "";
  if (msg.length > 0) {
    prefix = `${msg}: `;
  }

  assertWeeks(weeks, contributions.length, startDate, msg);
  expect(
    weeksToContributions(weeks),
    `${prefix}expected contributions`,
  ).toStrictEqual(contributions);
}

test("Calendar.weeks() should returns 7 day weeks", () => {
  const days = [
    new Day(new Date(2025, 0, 1), 5),
    new Day(new Date(2025, 0, 2), 3),
    new Day(new Date(2025, 0, 3), 2),
  ];
  expect(days[0].date.getDay()).toStrictEqual(3);

  const calendar = new Calendar("testuser", days);
  assertWeeksContributions([...calendar.weeks()], new Date(2024, 11, 29), [
    [null, null, null, 5, 3, 2, null],
  ]);
});

test("Calendar.weeks() returns [] when calendar is empty", () => {
  expect([...new Calendar("testuser").weeks()]).toStrictEqual([]);
});

test("Calendar.day() should return existing day when in range", () => {
  const days = [
    new Day(new Date(2025, 0, 1), 5),
    new Day(new Date(2025, 0, 2), 3),
    new Day(new Date(2025, 0, 3), 2),
  ];
  const calendar = new Calendar("testuser", days);

  const day = calendar.day(new Date(2025, 0, 2));
  assert(day !== undefined);
  expect(day).toBe(days[1]);
  expect(day.contributionCount).toStrictEqual(3);
});

test("Calendar.day() should return undefined when out of range", () => {
  const calendar = new Calendar("testuser", [new Day(new Date(2025, 0, 1), 5)]);
  expect(calendar.day(new Date(2025, 1, 1))).toBe(undefined);
});

test("Calendar.day() returns undefined when calendar is empty", () => {
  const calendar = new Calendar("testuser");
  expect(calendar.day(new Date(2025, 0, 1))).toBe(undefined);
});

test("Calendar.day() should handle earlier day in the initial week", () => {
  const calendar = new Calendar("testuser", [
    new Day(new Date(2025, 0, 1), 10),
  ]);
  const day = calendar.day(new Date(2024, 11, 30));
  assert.exists(day);
  day!.contributionCount = 3;

  assertWeeksContributions([...calendar.weeks()], new Date(2024, 11, 29), [
    [null, 3, null, 10, null, null, null],
  ]);
});

test("Calendar.day() should handle later day in the initial week", () => {
  const calendar = new Calendar("testuser", [
    new Day(new Date(2025, 0, 1), 10),
  ]);
  const day = calendar.day(new Date(2025, 0, 3));
  assert.exists(day);
  day!.contributionCount = 3;

  assertWeeksContributions([...calendar.weeks()], new Date(2024, 11, 29), [
    [null, null, null, 10, null, 3, null],
  ]);
});

test("new Calendar() can accept out-of-order days", () => {
  const calendar = new Calendar("testuser", [
    new Day(new Date(2025, 0, 3), 12),
    new Day(new Date(2025, 0, 1), 10),
    new Day(new Date(2025, 0, 2), 11),
    new Day(new Date(2025, 0, 1), 2),
    new Day(new Date(2024, 11, 31), 1),
    new Day(new Date(2025, 0, 5), 5),
  ]);

  assertWeeksContributions([...calendar.weeks()], new Date(2024, 11, 29), [
    [null, null, 1, 2, 11, 12, null],
    [5, null, null, null, null, null, null],
  ]);
});
