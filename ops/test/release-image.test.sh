#!/usr/bin/env bash
# shellcheck source-path=SCRIPTDIR
# @file   ops/test/release-image.test.sh
# @module ops/test
# @brief  The installer takes a signed release image and builds nothing (ops/lib/release.sh).
#
# Responsibility: in throw-away git repositories, with docker and the kit's two image functions and the bundle's fetch as
#                 stand-ins that record their calls: a version tag, and a commit that carries one,
#                 are verified for that commit and pulled by digest as smg-app:<commit>; an image
#                 of the commit that is there already is used untouched; a ref without a release,
#                 a refused signature and a failed pull stop; docker is never asked to build. The
#                 route settings give the kit's route file the trusted proxies only where they
#                 are addresses, and the kit's default identity headers, all ten the website sends;
#                 a game's own list that leaves one out is refused by name (kit v0.57.1, K154).
#                 Seconds; no root, no Docker, no network.
# Depends on:     bash, git, ../lib/common.sh, ../lib/release.sh, ../lib/website.sh, the kit's
#                 ops/lib/website-route.sh (node_modules)
# Used by:        the operator or a night run, by hand: bash ops/test/release-image.test.sh
# Spec:           docs/spec/10-repository-structure.md §6; DECISIONS T454
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=../lib/common.sh
source "$HERE/../lib/common.sh"
# shellcheck source=../lib/release.sh
source "$HERE/../lib/release.sh"
# shellcheck source=../lib/website.sh
source "$HERE/../lib/website.sh"

WORK=$(mktemp -d)
cleanup_path "$WORK"
LOG=$WORK/calls
fail() {
  printf 'FAILED: %s\n' "$*" >&2
  exit 1
}
ok() { printf '  ok   %s\n' "$1"; }
g() { git -C "$WORK/origin" -c user.name=test -c user.email=test@example.org "$@"; }

# The stand-ins: what the kit's functions and docker would be asked.
# The pinned bundle's fetch is ./kitops.test.sh's; here it is only recorded, and it comes first.
fetch_kit_ops() { echo 'kit ops' >>"$LOG"; }
sk_cosign_install() { echo 'cosign install' >>"$LOG"; }
sk_image_verify() {
  echo "verify $1 $SK_IMAGE_REPOSITORY $SK_IMAGE_COMMIT" >>"$LOG"
  [[ ! -e $WORK/unsigned ]] || return 1
  printf 'ghcr.io/weudlll-cyber/seasonal-mini-games@sha256:abc\n'
}
docker() {
  echo "docker $*" >>"$LOG"
  case "$1 $2" in
    'image inspect') [[ -e $WORK/present ]] ;;
    'pull --quiet') [[ ! -e $WORK/no-pull ]] ;;
    *) return 0 ;;
  esac
}

git init --quiet -b master "$WORK/origin"
g commit --quiet --allow-empty -m released
g tag -a v1.2.0 -m v1.2.0
released=$(g rev-parse HEAD)
g commit --quiet --allow-empty -m unreleased
unreleased=$(g rev-parse HEAD)

# fetch <ref>: fetch_image in a shell of its own; $said holds its words, $status its end.
fetch() {
  : >"$LOG"
  rm -rf "$WORK/root"
  status=0
  # shellcheck disable=SC2034 # read by fetch_image
  said=$( (
    SMG_ROOT=$WORK/root
    fetch_image "$WORK/origin" "$1"
    echo "image=$SMG_IMAGE"
  ) 2>&1) || status=$?
}
has() { grep -qF -e "$1" "$LOG"; }
never_built() { ! grep -qE '^docker (build|buildx build)' "$LOG" || fail "$1: the server built an image"; }

for ref in v1.2.0 "$released"; do
  fetch "$ref"
  ((status == 0)) || fail "$ref stopped: $said"
  has "verify ghcr.io/weudlll-cyber/seasonal-mini-games:1.2.0 weudlll-cyber/seasonal-mini-games $released" ||
    fail "$ref was not verified for its commit"
  [[ $(grep -nE '^(kit ops|cosign install)' "$LOG" | cut -d: -f2 | head -1) == 'kit ops' ]] || fail "$ref: the kit's bundle did not come first"
  has 'docker pull --quiet ghcr.io/weudlll-cyber/seasonal-mini-games@sha256:abc' || fail "$ref was not pulled by digest"
  has "docker tag ghcr.io/weudlll-cyber/seasonal-mini-games@sha256:abc smg-app:${released:0:12}" || fail "$ref got another name"
  [[ $said == *"image=smg-app:${released:0:12}"* ]] || fail "$ref set another image"
  never_built "$ref"
  ok "a released ref (${ref:0:12}) is verified and pulled"
done

for ref in master "$unreleased"; do
  fetch "$ref"
  ((status != 0)) || fail "$ref has no release and went on"
  [[ $said == *'is no released version'* ]] || fail "$ref stopped without saying why: $said"
  ! has 'docker pull' || fail "$ref pulled an image"
  never_built "$ref"
  ok "a ref without a release (${ref:0:12}) stops"
done

touch "$WORK/present"
fetch master
((status == 0)) || fail "an image that is there already stopped: $said"
! has 'verify ' || fail "an image that is there already was fetched again"
ok 'an image of the commit that is there already is used'
rm "$WORK/present"

touch "$WORK/unsigned"
fetch v1.2.0
((status != 0)) || fail "a refused signature went on"
! has 'docker pull' || fail "an unverified image was pulled"
ok 'a refused signature stops before any pull'
rm "$WORK/unsigned"

touch "$WORK/no-pull"
fetch v1.2.0
((status != 0)) || fail "a failed pull went on"
! has 'docker tag' || fail "a failed pull was tagged"
ok 'a failed pull stops'

# trusted <value>: what route_settings hands the kit for an env file with these proxies.
trusted() {
  mkdir -p "$WORK/etc"
  printf "SMG_WEBSITE_MODE='nginx'\nSMG_TRUSTED_PROXIES='%s'\n" "$1" >"$WORK/etc/prod.env"
  (
    # shellcheck disable=SC2034 # read by route_settings
    SMG_ETC=$WORK/etc
    SK_ROUTE_TRUSTED=stale
    route_settings prod
    printf '%s' "${SK_ROUTE_TRUSTED-unset}"
  )
}
[[ $(trusted '172.30.250.0/24,172.18.0.0/16') == '172.30.250.0/24,172.18.0.0/16' ]] || fail "addresses were not passed on"
[[ $(trusted uniquelocal) == unset ]] || fail "a word that is no address was passed on"
[[ $(trusted '') == unset ]] || fail "an empty value was passed on"
ok 'the route file gets the trusted proxies where they are addresses'

# The route clears from the browser and passes from the authorize answer every identity header the
# website sends (kit v0.57.1, K154): Mini Games passes no list of its own, so the kit's route
# uses its default. The ten are written out here on purpose, not taken from the kit, so a header
# the route leaves out turns this red.
ALL_IDENTITY='X-Acting-User-Id X-Acting-User X-Acting-User-Roles X-Acting-User-Email-Verified
X-Acting-User-Can-Host X-Acting-User-Can-Test X-Acting-User-Steps X-Acting-User-Figure
X-Acting-Guest X-Game-Testers-Only'
KIT_ROUTE=$HERE/../../node_modules/@seasonal/kit/ops/lib/website-route.sh
[[ -f $KIT_ROUTE ]] || fail "the kit's route file step is not installed (pnpm install)"
headers=$(
  # shellcheck source=/dev/null
  source "$KIT_ROUTE"
  # shellcheck disable=SC2034 # read by route_settings
  SMG_ETC=$WORK/etc
  SK_ROUTE_IDENTITY_HEADERS='X-Acting-User-Id X-Acting-User'
  route_settings prod
  [[ -z ${SK_ROUTE_IDENTITY_HEADERS+set} ]] || fail "route_settings passes a list of its own"
  [[ -z $(sk_route_missing) ]] || fail "the kit's default list leaves out $(sk_route_missing)"
  sk_route_headers
)
for h in $ALL_IDENTITY; do
  [[ " $headers " == *" $h "* ]] || fail "the route file's headers lack $h"
done
ok "the route file's identity headers are all ten the website sends"
# A list of a game's own that leaves the three late headers out is refused by name (sabotage).
missing=$(
  # shellcheck source=/dev/null
  source "$KIT_ROUTE"
  SK_ROUTE_IDENTITY_HEADERS='X-Acting-User-Id X-Acting-User X-Acting-User-Roles X-Acting-User-Email-Verified
X-Acting-User-Can-Host X-Acting-User-Steps X-Acting-Guest'
  sk_route_missing | tr '\n' ' '
)
[[ $missing == 'X-Acting-User-Can-Test X-Acting-User-Figure X-Game-Testers-Only ' ]] ||
  fail "a short list was not refused by name: '$missing'"
ok "a list that leaves a header out is refused, naming it"

printf 'release-image test passed\n'
