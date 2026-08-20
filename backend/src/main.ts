#!/usr/bin/env node
// repoyear-backend executable.

import { once } from "node:events";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { Command, Option } from "commander";

import { createLogger, Level, type Logger } from "./logging.ts";
import { type Config, configRepoIter, parseConfig } from "./repos/config.ts";
import { scanRepo, scanRepoPath } from "./repos/scan.ts";
import { serve } from "./server.ts";
import { getVersion } from "./version.ts";

/** Run one `scan`/`scan-repo`-style pass over a config, as JSON to stdout. */
async function scanConfigToStdout(
  config: Config,
  logger: Logger,
): Promise<void> {
  const result: Record<string, number[]> = {};
  for await (const item of configRepoIter(config)) {
    if ("error" in item) {
      logger.warn(item.error.message);
      continue;
    }
    try {
      result[item.name] = await scanRepo(item.path);
    } catch (error) {
      logger.warn(String(error));
    }
  }
  console.log(JSON.stringify(result));
}

async function main(): Promise<void> {
  const logger = createLogger(Level.Info);
  const version = await getVersion();
  const program = new Command().name("repoyear-backend").version(version);
  program
    .command("serve")
    .addOption(
      new Option("--bind <addr>", "address to bind to")
        .env("BIND")
        .default("127.0.0.1:3000"),
    )
    .addOption(
      new Option("--github-client-id <id>", "GitHub client ID")
        .env("GITHUB_CLIENT_ID")
        .makeOptionMandatory(),
    )
    .addOption(
      new Option("--github-client-secret <secret>", "GitHub client secret")
        .env("GITHUB_CLIENT_SECRET")
        .makeOptionMandatory(),
    )
    .addOption(
      new Option("--scan-config <path>", "Configuration file")
        .env("SCAN_CONFIG")
        .argParser((path: string) => parseConfig(readFileSync(path, "utf8"))),
    )
    .action(
      async ({
        bind,
        ...options
      }: {
        bind: string;
        githubClientId: string;
        githubClientSecret: string;
        scanConfig: Config | undefined;
      }) => {
        const server = serve(bind, {
          ...options,
          version,
          logger,
        });
        await once(server, "close");
      },
    );

  program
    .command("scan")
    .argument("<config>")
    .action(async (config: string) => {
      await scanConfigToStdout(
        parseConfig(await readFile(config, "utf8")),
        logger,
      );
    });

  program
    .command("scan-repo")
    .argument("<repositories...>")
    .action(async (repositories: string[]) => {
      const result: Record<string, number[]> = {};
      for (const path of repositories) {
        try {
          result[path] = await scanRepoPath(path);
        } catch (error) {
          logger.error(`Error in ${JSON.stringify(path)}: ${String(error)}`);
        }
      }
      console.log(JSON.stringify(result));
    });

  program.command("version").action(() => console.log(version));

  await program.parseAsync();
}

await main();
