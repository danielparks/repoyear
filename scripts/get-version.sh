#!/bin/sh

# Make sure the index matches what’s on disk. Without this the version might
# contain "-dirty" even if there are no apparent changes in `git status`.
#
# N.B: `&>` is a bashism; it would background the command under sh.
git update-index --refresh -q >/dev/null 2>&1 || true

git describe --dirty --broken --always --match 'v*'
