#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import process from "node:process";

import {
  getQueryHash,
  STATIC_DATA_SCHEMA_VERSION,
  type StaticDataFile,
} from "../src/staticData.ts";

async function main() {
  if (process.argv.length - 2 !== 1) {
    console.error("check-static-data.ts: expected a path");
    process.exit(1);
  }

  const path = process.argv[2];
  try {
    const data = JSON.parse(await readFile(path, "utf8")) as StaticDataFile;

    if (
      // Check format
      typeof data.schemaVersion !== "number" ||
      typeof data.queryHash !== "string" ||
      typeof data.generatedAt !== "string" ||
      !Array.isArray(data.contributions) ||
      // Check version information
      data.schemaVersion !== STATIC_DATA_SCHEMA_VERSION ||
      data.queryHash !== (await getQueryHash())
    ) {
      process.exit(1);
    }

    process.exit(0);
  } catch {
    process.exit(1);
  }
}

await main();
