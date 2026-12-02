#!/usr/bin/env bash
# @file   ops/test/kitops.test.sh
# @module ops/test
# @brief  The installer's fetch of the kit's ops bundle takes only the pinned checksum.
#
# Responsibility: the kit's own pattern (its ops/test/ops-bundle.test.sh) against this
#                 repository's lines (ops/lib/kitops.sh): the pin is one 64-digit checksum and its
#                 tag is the installed kit's version, and it is the checksum of the bundle built
#                 from the installed kit's `ops/lib/image.sh` the way the kit builds it (so a kit
#                 move that leaves the pin behind fails here, as the byte-for-byte copy test did);
#                 then a file server on 127.0.0.1 (node, stopped at the end) serves that bundle
#                 and `fetch_kit_ops` runs with: the pinned checksum (the bundle is unpacked and
#                 `sk_image_verify` is there), a wrong checksum, an archive that changed after the
#                 pin, a tag the server does not have, a plain-http address that is not this
#                 machine, a loopback look-alike and a pin that is not one checksum. A refusal says
#                 one sentence, sources nothing and leaves no temporary file. No root, no Docker,
#                 no network; everything it makes, the server included, is removed.
# Depends on:     bash, GNU tar, gzip, curl, sha256sum, node, the installed @seasonal/kit
# Used by:        the operator or a night run, by hand: bash ops/test/kitops.test.sh
# Spec:           docs/spec/10-repository-structure.md §6; DECISIONS T475
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIB=$HERE/../lib/kitops.sh
KITPKG=$HERE/../../node_modules/@seasonal/kit
WORK=$(mktemp -d)
server=''
trap '[[ -z $server ]] || kill "$server" 2>/dev/null || true; rm -rf "$WORK"' EXIT

fail() {
  printf 'FAILED: %s\n' "$*" >&2
  exit 1
}
ok() { printf '  ok   %s\n' "$1"; }
equals() { [[ $2 == "$3" ]] && ok "$1" || fail "$1: got [$2], wanted [$3]"; }

# shellcheck source=../lib/kitops.sh
source "$LIB"
pinned_tag=$SK_OPS_TAG
pinned_sum=$SK_OPS_SHA256

# --- the pin ---------------------------------------------------------------------------------
[[ $pinned_sum =~ ^[0-9a-f]{64}$ ]] || fail 'the pin is not one 64-digit checksum'
version=$(grep -m1 -o "\"version\": \"[^\"]*\"" "$KITPKG/package.json" | cut -d\" -f4)
equals "the pinned tag is the installed kit's version" "$pinned_tag" "v$version"
mkdir "$WORK/serve" "$WORK/tmp"
tag=$pinned_tag
archive=$WORK/serve/seasonal-kit-ops-$tag.tar.gz
# The kit's scripts/ops-bundle.sh, line for line (the package carries ops/, not scripts/).
tar --sort=name --mtime='2000-01-01 00:00:00 UTC' --owner=0 --group=0 --numeric-owner \
  --mode='u=rwX,go=rX' -C "$KITPKG" -cf - ops/lib/image.sh | gzip -n -9 >"$archive"
equals 'the pin is the checksum of the installed kit'"'"'s bundle' \
  "$(sha256sum <"$archive" | cut -d' ' -f1)" "$pinned_sum"

# --- the lines, against a file server on this machine ------------------------------------------
node -e '
const http = require("http"), fs = require("fs"), path = require("path");
http.createServer((q, r) => {
  fs.readFile(path.join(process.argv[1], path.basename(q.url.split("?")[0])), (e, d) => {
    if (e) { r.statusCode = 404; r.end(); } else r.end(d);
  });
}).listen(0, "127.0.0.1", function () { fs.writeFileSync(process.argv[2], String(this.address().port)); });
' "$WORK/serve" "$WORK/port" &
server=$!
for _ in $(seq 1 100); do [[ -s $WORK/port ]] && break; sleep 0.1; done
[[ -s $WORK/port ]] || fail 'the file server did not start'
base=http://127.0.0.1:$(<"$WORK/port")

# install <tag> <sha256> <base>: fetch_kit_ops in a shell of its own; status, words, what is left.
install() {
  rm -rf "$WORK/tmp" && mkdir "$WORK/tmp"
  status=0
  out=$(TMPDIR=$WORK/tmp bash -c \
    'set -euo pipefail; source "$1"; SK_OPS_TAG=$2 SK_OPS_SHA256=$3 SK_OPS_BASE=$4; fetch_kit_ops; declare -F sk_image_verify >/dev/null && echo SOURCED' \
    _ "$LIB" "$1" "$2" "$3" 2>"$WORK/err") || status=$?
  said=$(<"$WORK/err")
  left=$(find "$WORK/tmp" -mindepth 1 -maxdepth 1 | wc -l | tr -d ' ')
}
# refused <what> <sentence>: the last install stopped with exactly that and left nothing behind.
refused() {
  equals "$1: stops" "$status" 1
  equals "$1: one sentence" "$said" "$2"
  equals "$1: nothing sourced" "$out" ''
  equals "$1: nothing left behind" "$left" 0
}

install "$tag" "$pinned_sum" "$base"
equals 'the pinned checksum: installed and sourced' "$out" SOURCED
equals 'the pinned checksum: nothing said' "$said" ''
equals 'the pinned checksum: only the unpacked kit is left' "$left" 1

install "$tag" "$(printf '0%.0s' {1..64})" "$base"
refused 'a wrong checksum' 'ops bundle: its checksum is not the pinned one, so it is not used.'

# A bundle that changed after the pin: another archive under the tag the installer asks for.
printf 'echo not the kit\n' >"$WORK/other.sh"
tar -czf "$WORK/serve/seasonal-kit-ops-v9.9.8.tar.gz" -C "$WORK" other.sh
install v9.9.8 "$pinned_sum" "$base"
refused 'an archive that changed after the pin' \
  'ops bundle: its checksum is not the pinned one, so it is not used.'

install v9.9.7 "$pinned_sum" "$base"
refused 'a tag the server does not have' 'ops bundle: it could not be downloaded.'

install "$tag" "$pinned_sum" http://example.org
refused 'plain http beyond this machine' 'ops bundle: it could not be downloaded.'

install "$tag" "$pinned_sum" http://127.0.0.1:1@example.org
refused 'a loopback look-alike address' 'ops bundle: it could not be downloaded.'

empty=$(sha256sum </dev/null | cut -d' ' -f1)
install "$tag" "$(printf '%s  /dev/null\nx' "$empty")" "$base"
refused 'a pin that is not one checksum' 'ops bundle: the pinned checksum is not 64 hex digits.'

printf 'kitops test passed\n'
