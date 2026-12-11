// Run a command.

import { execFile, type ExecFileOptions } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface RunResult {
  success: boolean;
  stdout: string;
  stderr: string;
}

/**
 * Run a command.
 *
 * A non-zero exit is reported as `success: false`. Failing to run the command
 * at all, e.g. if it doesn’t exist, throws.
 */
export async function run(
  [command, ...args]: readonly [string, ...string[]],
  options: ExecFileOptions = {},
): Promise<RunResult> {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      ...options,
      encoding: "utf8",
    });
    return { success: true, stdout, stderr };
  } catch (error) {
    if (isExitError(error)) {
      return { success: false, stdout: error.stdout, stderr: error.stderr };
    }
    throw error;
  }
}

/** Whether `error` is `execFile` reporting a non-zero exit status. */
function isExitError(
  error: unknown,
): error is Error & { code: number; stdout: string; stderr: string } {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "number" &&
    "stdout" in error &&
    typeof error.stdout === "string" &&
    "stderr" in error &&
    typeof error.stderr === "string"
  );
}
