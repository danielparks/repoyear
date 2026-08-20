import { expect, test } from "vitest";

import { getVersion } from "./version.ts";

test("getVersion prefers REPOYEAR_VERSION", async () => {
  process.env.REPOYEAR_VERSION = "v9.9.9-test";
  try {
    expect(await getVersion()).toStrictEqual("v9.9.9-test");
  } finally {
    delete process.env.REPOYEAR_VERSION;
  }
});

test("getVersion falls back to scripts/get-version.sh in a checkout", async () => {
  const saved = process.env.REPOYEAR_VERSION;
  delete process.env.REPOYEAR_VERSION;
  try {
    const version = await getVersion();
    expect(version).not.toStrictEqual("unknown");
    expect(version.trim()).toStrictEqual(version);
  } finally {
    if (saved !== undefined) process.env.REPOYEAR_VERSION = saved;
  }
});
