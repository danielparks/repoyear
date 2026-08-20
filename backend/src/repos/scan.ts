// Scan repos for contribution data.

import { execFile } from "node:child_process";
import { lstat, readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Resolve `path` to the git directory it names, matching `git2`'s
 * `Repository::open` semantics: it must be one of
 *
 *   - A working directory containing a `.git` directory (or gitlink file)
 *   - A `.git` directory itself
 *   - A bare repository
 *
 * Unlike `git -C <path>` (or `git rev-parse --show-toplevel`), this does
 * NOT discover a repository in a parent directory — a path that isn't
 * itself one of the above returns `null`.
 */
export async function resolveGitDir(path: string): Promise<string | null> {
  const dotGit = join(path, ".git");
  try {
    const dotGitStat = await lstat(dotGit);
    if (dotGitStat.isDirectory()) {
      return (await isGitDirLayout(dotGit)) ? await realpath(dotGit) : null;
    }
    if (dotGitStat.isFile()) {
      // Worktree/submodule gitlink file: `gitdir: <path>`.
      const content = await readFile(dotGit, "utf8");
      const match = content.match(/^gitdir:\s*(.+)$/m);
      if (!match) return null;
      const target = match[1].trim();
      const resolved = isAbsolute(target) ? target : join(path, target);
      return (await isGitDirLayout(resolved)) ? await realpath(resolved) : null;
    }
    return null;
  } catch {
    // No `.git` entry; fall through to check whether `path` itself is a
    // git directory (a bare repo, or a `.git` directory passed directly).
  }
  return (await isGitDirLayout(path)) ? await realpath(path) : null;
}

async function isGitDirLayout(dir: string): Promise<boolean> {
  try {
    const [head, objects, refs] = await Promise.all([
      stat(join(dir, "HEAD")),
      stat(join(dir, "objects")),
      stat(join(dir, "refs")),
    ]);
    return head.isFile() && objects.isDirectory() && refs.isDirectory();
  } catch {
    return false;
  }
}

interface GitResult {
  success: boolean;
  stdout: string;
  stderr: string;
}

/**
 * Run `git --git-dir=<gitDir> ...args`, pinned to an exact git directory.
 *
 * A non-zero exit is reported as `success: false`; failing to run `git` at
 * all (e.g. it isn't installed) throws.
 */
async function runGit(gitDir: string, args: string[]): Promise<GitResult> {
  try {
    const { stdout, stderr } = await execFileAsync(
      "git",
      ["--git-dir", gitDir, ...args],
      // `git log` output scales with history; the default 1 MiB cap would
      // break on a large repository.
      { encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY },
    );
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
    error instanceof Error && "code" in error && typeof error.code === "number"
  );
}

/**
 * Split `s` on `sep` into at most `n` pieces, with the final piece holding
 * any remainder (unlike `String.prototype.split`, which truncates it).
 */
function splitN(s: string, sep: string, n: number): string[] {
  const parts: string[] = [];
  let rest = s;
  for (let i = 0; i < n - 1; i++) {
    const idx = rest.indexOf(sep);
    if (idx === -1) break;
    parts.push(rest.slice(0, idx));
    rest = rest.slice(idx + sep.length);
  }
  parts.push(rest);
  return parts;
}

/** Resolve `name` (a ref, branch name, or `HEAD`) to a commit hash. */
async function refToHash(gitDir: string, name: string): Promise<string | null> {
  const result = await runGit(gitDir, [
    "rev-parse",
    "--verify",
    "--quiet",
    name,
  ]);
  if (!result.success) return null;
  const hash = result.stdout.trim();
  return hash.length > 0 ? hash : null;
}

/**
 * Get the local branch name a remote `HEAD` points to, if any.
 *
 * Returns `null` if the remote `HEAD` is not a symbolic reference into
 * `refs/remotes/`. That’s weird but not an error; a tool could have written the
 * ref directly, or someone could have pointed it at `refs/heads/...` by hand.
 */
export async function remoteHeadToLocalBranch(
  gitDir: string,
  remote: string,
): Promise<string | null> {
  const result = await runGit(gitDir, [
    "symbolic-ref",
    `refs/remotes/${remote}/HEAD`,
  ]);
  if (!result.success) return null;

  const target = result.stdout.trim();
  if (!target.startsWith("refs/remotes/")) return null;

  const parts = splitN(target, "/", 4);
  return parts.length === 4 ? parts[3] : null;
}

/**
 * Find the default branch of a repository, as a commit hash.
 *
 * `git` doesn't really have a concept of a default branch, so this involves
 * some guesswork. We check:
 *
 *   1. `refs/remotes/origin/HEAD` to see if it points to a remote branch
 *   2. `refs/remotes/upstream/HEAD`
 *   3. Check if `$(git config init.defaultBranch)` is a branch
 *   4. Check if `main` is a branch
 *   5. Check if `master` is a branch
 *   6. Return `HEAD`
 *
 * @throws if none of the above resolve to a commit.
 */
export async function getDefaultBranch(gitDir: string): Promise<string> {
  for (const remote of ["origin", "upstream"]) {
    const branch = await remoteHeadToLocalBranch(gitDir, remote);
    if (branch !== null) {
      const hash = await refToHash(gitDir, branch);
      if (hash !== null) return hash;
    }
  }

  const configResult = await runGit(gitDir, [
    "config",
    "--get",
    "init.defaultBranch",
  ]);
  if (configResult.success) {
    const branch = configResult.stdout.trim();
    if (branch.length > 0) {
      const hash = await refToHash(gitDir, branch);
      if (hash !== null) return hash;
    }
  }

  for (const ref of ["refs/heads/main", "refs/heads/master", "HEAD"]) {
    const hash = await refToHash(gitDir, ref);
    if (hash !== null) return hash;
  }

  throw new Error("Could not find a default branch");
}

/**
 * Scan history of a repository; return commit dates as seconds since 1970.
 *
 * This returns `[]` for repos where *any* remotes are GitHub on the theory
 * GitHub is the canonical repository.
 */
export async function scanRepo(gitDir: string): Promise<number[]> {
  const defaultHash = await getDefaultBranch(gitDir);

  const remotesResult = await runGit(gitDir, ["remote"]);
  const remoteNames = remotesResult.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  for (const name of remoteNames) {
    const urlResult = await runGit(gitDir, ["remote", "get-url", name]);
    // Silently skip if we can’t get the URL. Probably not a GitHub remote.
    if (!urlResult.success) continue;
    const url = urlResult.stdout.trim();
    if (
      url.startsWith("git@github.com:") ||
      url.startsWith("https://github.com/")
    ) {
      // GitHub remote. Skip; GitHub is likely the canonical repository.
      return [];
    }
  }

  const logResult = await runGit(gitDir, ["log", "--format=%at", defaultHash]);
  if (!logResult.success) {
    throw new Error(`git log failed: ${logResult.stderr}`);
  }
  return logResult.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => Number.parseInt(line, 10));
}

/** Scan history of a repository at `path`; commit dates as seconds since 1970. */
export async function scanRepoPath(path: string): Promise<number[]> {
  const gitDir = await resolveGitDir(path);
  if (gitDir === null) {
    throw new Error(`Not a git repository: ${path}`);
  }
  return scanRepo(gitDir);
}
