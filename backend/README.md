# repoyear-backend

The [RepoYear] backend scans local git repositories for contribution history not
visible to GitHub, and proxies GitHub OAuth token exchange for the frontend.
Written in TypeScript; runs on [Node].

## Installation

The backend is a single self-contained JavaScript file. It only needs [Node] 26
or later.

### From bundle

Download `repoyear-backend.mjs` from the [GitHub releases page][releases], then
run it with Node:

```sh
node repoyear-backend.mjs <subcommand>
```

(It has a `#!/usr/bin/env node` line, so `chmod +x` it to run it directly.)

### From source

With [Node] 26 and [pnpm] installed, from the repository root:

```sh
pnpm install
pnpm --filter repoyear-backend start <subcommand>
```

Or build the bundle yourself with `pnpm --filter repoyear-backend build`, which
creates `backend/dist/repoyear-backend.mjs`.

## Development status

This is in active development. I am open to [suggestions][issues].

## License

Unless otherwise noted, this project is dual-licensed under the Apache 2 and MIT
licenses. You may choose to use either.

- [Apache License, Version 2.0](../LICENSE-APACHE)
- [MIT license](../LICENSE-MIT)

### Contributions

Unless you explicitly state otherwise, any contribution you submit as defined in
the Apache 2.0 license shall be dual licensed as above, without any additional
terms or conditions.

[RepoYear]: https://github.com/danielparks/repoyear/
[Node]: https://nodejs.org/
[pnpm]: https://pnpm.io/
[releases]: https://github.com/danielparks/repoyear/releases
[issues]: https://github.com/danielparks/repoyear/issues
