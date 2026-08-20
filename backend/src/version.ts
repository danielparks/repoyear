// Application version.

import { execFile } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Get the application's build/git identity.
 *
 * Prefers `REPOYEAR_VERSION` (meant to be baked in at bundle time; see
 * `tsdown.config.ts`), then falls back to `scripts/get-version.sh` for local
 * development, then `"unknown"`.
 *
 * The script is also what the frontend build (`vite.config.ts`) uses, so both
 * report the same version. It only exists in a source checkout, which is the
 * only place this fallback is needed.
 *
 * Used for the `version` CLI subcommand and `/api/version`.
 */
export async function getVersion(): Promise<string> {
  const envVersion = process.env.REPOYEAR_VERSION;
  if (envVersion) return envVersion;

  try {
    const root = fileURLToPath(new URL("../..", import.meta.url));
    const { stdout } = await execFileAsync(
      join(root, "scripts", "get-version.sh"),
      { cwd: root, encoding: "utf8" },
    );
    const version = stdout.trim();
    if (version.length > 0) return version;
  } catch {
    // Script failed, git failed, or not a git checkout; fall through.
  }

  return "unknown";
}
