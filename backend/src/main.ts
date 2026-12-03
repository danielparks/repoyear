#!/usr/bin/env node
// repoyear-backend executable.

import { once } from "node:events";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { Command, Option } from "commander";

import { createLogger, Level } from "./logging.ts";
import { type Config, scanConfig, parseConfig } from "./repos/config.ts";
import { scanRepoPath } from "./repos/scan.ts";
import { serve } from "./server.ts";
import { getVersion } from "./version.ts";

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
      console.log(
        JSON.stringify(
          await scanConfig(parseConfig(await readFile(config, "utf8")), logger),
        ),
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
