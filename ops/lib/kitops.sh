#!/usr/bin/env bash
# @file   ops/lib/kitops.sh
# @module ops
# @brief  The kit's ops bundle for the installer: fetched by tag over https, checked against the
#         checksum pinned here, then sourced (`sk_cosign_install`, `sk_image_verify`).
#
# Responsibility: a server that builds nothing has no node_modules and no image yet, so the
#                 installer takes the kit's `ops/lib/image.sh` from the kit's release asset
#                 `seasonal-kit-ops-<tag>.tar.gz`. The pin below is one tag and one SHA-256, changed
#                 in the same reviewed pull request that moves the kit's version, so a changed
#                 bundle is a change someone read; nothing is signed and no key exists (kit K109).
#                 The fetch lines are the kit's, as docs/OPERATIONS.md "The ops bundle" has them
#                 (the kit's own test runs them against a local file server; ops/test/kitops.test.sh
#                 runs this file's the same way): https only (plain http only for the test's
#                 127.0.0.1), a 2-minute and 1 MiB limit, the checksum compared before anything is
#                 unpacked or sourced, one sentence and nothing left behind on a refusal.
#                 To read the checksum of a version without the asset: on a checkout of its tag,
#                 `bash scripts/ops-bundle.sh vX.Y.Z "$(mktemp -d)"`.
# Depends on:     bash, curl, tar, gzip, sha256sum
# Used by:        ./release.sh
# Spec:           docs/spec/10-repository-structure.md §6; kit docs/OPERATIONS.md "The ops bundle"

# The pin (the kit's v0.70.0 release; the same 64 digits come from its release asset and from
# scripts/ops-bundle.sh on a checkout of the tag; the same bytes as v0.68.0 to v0.69.1; the tag follows the release branch).
SK_OPS_TAG=v0.70.0
SK_OPS_SHA256=cd8731bd0fb277653c6efa3e68681de29f5ebc24afc591e1858ae928b162ce51

# fetch_kit_ops: the kit's image functions, or the installer stops with one sentence.
fetch_kit_ops() {
  local base=${SK_OPS_BASE:-https://github.com/weudlll-cyber/seasonal-kit/releases/download}
  local proto='=https' archive
  # The kit's own test serves the bundle from this machine; nothing else may use plain http.
  [[ $base =~ ^http://127\.0\.0\.1:[0-9]+$ ]] && proto='=http,https'
  # The pin is one checksum and nothing more: sha256sum would skip a malformed line.
  [[ $SK_OPS_SHA256 =~ ^[0-9a-f]{64}$ ]] || {
    echo 'ops bundle: the pinned checksum is not 64 hex digits.' >&2
    exit 1
  }
  archive=$(mktemp) || exit 1
  curl -fsSL --proto "$proto" --proto-redir '=https' --tlsv1.2 --max-time 120 --max-filesize 1048576 \
    -o "$archive" "$base/$SK_OPS_TAG/seasonal-kit-ops-$SK_OPS_TAG.tar.gz" 2>/dev/null || {
    rm -f "$archive"
    echo 'ops bundle: it could not be downloaded.' >&2
    exit 1
  }
  # Checked before anything is unpacked, let alone sourced.
  if ! printf '%s  %s\n' "$SK_OPS_SHA256" "$archive" | sha256sum -c --status 2>/dev/null; then
    rm -f "$archive"
    echo 'ops bundle: its checksum is not the pinned one, so it is not used.' >&2
    exit 1
  fi
  KIT=$(mktemp -d) || { rm -f "$archive"; exit 1; }
  tar -xzf "$archive" -C "$KIT" --no-same-owner || { rm -rf "$KIT" "$archive"; exit 1; }
  rm -f "$archive"
  # shellcheck source=/dev/null # the kit's file, out of the unpacked bundle
  source "$KIT/ops/lib/image.sh"
}
