# Change log

All notable changes to this project will be documented in this file.

## main branch

### Security

- Upgrade h2 to fix [RUSTSEC-2026-0258]. It’s unclear if this crate was affected.
- Upgrade spin to avoid yanked version.
- Upgrade tokio to fix [RUSTSEC-2026-0386] (I/O safety). It’s unclear if this crate was affected.
- Upgrade futures and hyper to avoid unmaintained pin-utils crate ([RUSTSEC-2026-0441]).
- Upgrade [git2] version to avoid two vulnerabilities ([RUSTSEC-2026-0183] and [RUSTSEC-2026-0184]).
- Upgrade [libz-sys] to avoid heap buffer overflow ([RUSTSEC-2026-0544]). It’s unclear if this crate was affected.
- Update [url] to avoid stack overflow ([RUSTSEC-2026-0592]).
- Update [serde_json] to avoid various deserialization vulnerabilities ([RUSTSEC-2026-0649], [RUSTSEC-2026-0650], [RUSTSEC-2026-0659]).

[RUSTSEC-2026-0258]: https://rustsec.org/advisories/RUSTSEC-2026-0258
[RUSTSEC-2026-0386]: https://rustsec.org/advisories/RUSTSEC-2026-0386
[RUSTSEC-2026-0441]: https://rustsec.org/advisories/RUSTSEC-2026-0441
[git2]: https://crates.io/crates/git2
[RUSTSEC-2026-0183]: https://rustsec.org/advisories/RUSTSEC-2026-0183
[RUSTSEC-2026-0184]: https://rustsec.org/advisories/RUSTSEC-2026-0184
[libz-sys]: https://github.com/rust-lang/libz-sys
[RUSTSEC-2026-0544]: https://rustsec.org/advisories/RUSTSEC-2026-0544
[url]: https://github.com/servo/rust-url
[RUSTSEC-2026-0592]: https://rustsec.org/advisories/RUSTSEC-2026-0592
[serde_json]: https://github.com/serde-rs/json
[RUSTSEC-2026-0649]: https://rustsec.org/advisories/RUSTSEC-2026-0649
[RUSTSEC-2026-0650]: https://rustsec.org/advisories/RUSTSEC-2026-0650
[RUSTSEC-2026-0659]: https://rustsec.org/advisories/RUSTSEC-2026-0659
