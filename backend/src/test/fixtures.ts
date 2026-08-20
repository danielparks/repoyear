// Test helpers for building real git repos on disk.

import { execFile } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/** Run `git` in `cwd`, isolated from the real user/system git config. */
export async function runGit(
  home: string,
  cwd: string,
  args: string[],
): Promise<{ success: boolean; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync("git", args, {
      cwd,
      env: {
        ...process.env,
        HOME: home,
        GIT_CONFIG_GLOBAL: join(home, ".gitconfig"),
        GIT_CONFIG_SYSTEM: "/dev/null",
      },
      encoding: "utf8",
    });
    return { success: true, stdout, stderr };
  } catch (error) {
    const { code, stdout, stderr } = error as {
      code: unknown;
      stdout: string;
      stderr: string;
    };
    if (typeof code !== "number") throw error;
    return { success: false, stdout, stderr };
  }
}

/**
 * The home directory for `git` operations in a test.
 *
 * `user.name`/`user.email` must be set for commits to work, and setting
 * `init.defaultBranch` avoids `git` warning about (and, worse, behaving
 * inconsistently around) the default branch name.
 */
export class Home {
  readonly path: string;

  private constructor(path: string) {
    this.path = path;
  }

  static async init(path: string): Promise<Home> {
    const home = new Home(path);
    await mkdir(path, { recursive: true });
    await writeFile(
      join(path, ".gitconfig"),
      "[user]\n" +
        "name = Name\n" +
        "email = name@example.com\n" +
        "[init]\n" +
        "defaultBranch = main\n" +
        "[advice]\n" +
        "detachedHead = false\n" +
        "skippedCherryPicks = false\n",
    );
    return home;
  }

  /** Run `git` in `cwd` (relative to this home) and throw on failure. */
  async git(cwd: string, args: string[]): Promise<string> {
    const result = await runGit(this.path, cwd, args);
    if (!result.success) {
      throw new Error(
        `\`git ${args.join(
          " ",
        )}\` in ${cwd} failed:\n${result.stdout}${result.stderr}`,
      );
    }
    return result.stdout;
  }

  async gitInit(relPath: string): Promise<Repo> {
    const repoPath = join(this.path, relPath);
    await this.git(this.path, ["init", "--quiet", repoPath]);
    return new Repo(this, repoPath);
  }

  async gitInitBare(relPath: string): Promise<Repo> {
    const repoPath = join(this.path, relPath);
    await this.git(this.path, ["init", "--quiet", "--bare", repoPath]);
    return new Repo(this, repoPath);
  }
}

/** A git repo (bare or not) rooted at `path`. */
export class Repo {
  readonly home: Home;
  readonly path: string;

  constructor(home: Home, path: string) {
    this.home = home;
    this.path = path;
  }

  async git(args: string[]): Promise<string> {
    return await this.home.git(this.path, args);
  }

  async write(relPath: string, content: string): Promise<void> {
    const target = join(this.path, relPath);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  /** Make a commit with files `a` and `b`. */
  async makeCommit(n: number): Promise<void> {
    await this.write("a", `${n}a`);
    await this.write("b", `${n}b`);
    await this.git(["add", "a", "b"]);
    await this.git(["commit", "-m", `commit ${n}`]);
  }

  async clone(newRelPath: string): Promise<Repo> {
    const newPath = join(this.home.path, newRelPath);
    await this.home.git(this.home.path, ["clone", this.path, newPath]);
    return new Repo(this.home, newPath);
  }
}

/** Make a fresh temp directory for a test to use as its home/root. */
export async function tempDir(): Promise<string> {
  return await mkdtemp(join(tmpdir(), "repoyear-backend-test-"));
}
