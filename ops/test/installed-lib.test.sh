#!/usr/bin/env bash
# @file   ops/test/installed-lib.test.sh
# @module ops/test
# @brief  Every lib file the installer copies to /opt/smg/lib is complete: what it sources is copied too.
#
# Responsibility: reads the file list of install_files in ops/lib/config.sh and, in each listed
#                 file, every `source "$(dirname ...)/<name>"` line; fails when <name> is not in
#                 the list (an installed server's release or update would then fail). Seconds;
#                 no root, no Docker.
# Depends on:     bash, grep, sed, ../lib/config.sh
# Used by:        ./.github/workflows/ci.yml (job ops), or by hand: bash ops/test/installed-lib.test.sh
# Spec:           docs/spec/10-repository-structure.md §6
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIB="$HERE/../lib"
fail() {
  printf 'FAILED: %s\n' "$*" >&2
  exit 1
}

# The names after `for name in` on the line that installs into $SMG_ROOT/lib.
list=$(sed -n 's/^  for name in \(.*\); do$/\1/p' "$LIB/config.sh" | grep '\.sh' | tail -n 1)
[[ -n $list ]] || fail "the installed lib list was not found in config.sh"
[[ $(grep -c 'SMG_ROOT/lib/\$name' "$LIB/config.sh") -ge 1 ]] || fail "config.sh no longer installs into lib/"

for name in $list; do
  [[ -f $LIB/$name ]] || fail "$name is in the installed list but is not in ops/lib"
  while IFS= read -r sourced; do
    [[ " $list " == *" $sourced "* ]] || fail "$name sources $sourced, which the installer does not copy"
  done < <(sed -n 's|^source "\$(dirname "\${BASH_SOURCE\[0\]}")/\(.*\)"$|\1|p' "$LIB/$name")
done
printf 'installed-lib test passed (%s files)\n' "$(wc -w <<<"$list")"
