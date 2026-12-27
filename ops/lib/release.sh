#!/usr/bin/env bash
# @file   ops/lib/release.sh
# @module ops
# @brief  The app image of an install or update: the release's signed image; nothing is built here.
#
# Responsibility: fetch the ref's source (its stack files are installed from it) and set
#                 SMG_IMAGE=smg-app:<commit>. An image of that commit that is already on the server
#                 is used as it is. Otherwise the ref must be a released version: a tag vX.Y.Z,
#                 or a commit that carries one. The kit installs its pinned cosign, and
#                 `sk_image_verify` takes the release's image only where the kit's release
#                 workflow (.github/workflows/release.yml calls it) signed it in this repository
#                 for the tag's commit; it is pulled by that digest. The server builds nothing
#                 (kit K109, T454). The image and its repository come from SMG_GITHUB_REPO
#                 (common.sh); SMG_IMAGE_NAME and SMG_IMAGE_REPOSITORY name another registry
#                 and repository.
# Depends on:     ./common.sh (info, die, SMG_GITHUB_REPO), ./kitops.sh (the kit's image.sh out of its pinned ops
#                 bundle, fetched when a release is pulled), git, docker, curl
# Used by:        ops/install.sh, ops/smg
# Spec:           docs/spec/10-repository-structure.md §6; kit docs/OPERATIONS.md "Signed release
#                 images"

# shellcheck source=./kitops.sh
source "$(dirname "${BASH_SOURCE[0]}")/kitops.sh"

# release_tag <source> <ref> <commit>: the version tag the ref is, or the newest one on the
# commit; nothing when there is none.
release_tag() {
  local src=$1 ref=$2 commit=$3 version='^v[0-9]+\.[0-9]+\.[0-9]+$'
  if [[ $ref =~ $version ]]; then
    printf '%s' "$ref"
    return 0
  fi
  git -C "$src" tag --points-at "$commit" --list 'v*' | grep -E "$version" | sort -V | tail -1 || true
}

# pull_release <tag> <commit>: the tag's verified release image as $SMG_IMAGE.
pull_release() {
  local tag=$1 commit=$2 verified
  local name=${SMG_IMAGE_NAME:-ghcr.io/$SMG_GITHUB_REPO}
  info "  taking the release image of $tag (its signature is checked first)"
  # The kit's image functions come first, from the pinned bundle (./kitops.sh).
  fetch_kit_ops
  sk_cosign_install || die "cosign could not be installed (above)"
  verified=$(SK_IMAGE_REPOSITORY=${SMG_IMAGE_REPOSITORY:-$SMG_GITHUB_REPO} \
    SK_IMAGE_COMMIT=$commit sk_image_verify "$name:${tag#v}") ||
    die "the release image of $tag was refused (above); nothing was changed"
  docker pull --quiet "$verified" || die "the release image of $tag could not be pulled"
  docker tag "$verified" "$SMG_IMAGE"
  SMG_CHANGES=$((SMG_CHANGES + 1))
}

# fetch_image <repo> <ref>: sets SMG_IMAGE=smg-app:<commit> and pulls its release when missing.
fetch_image() {
  local repo=$1 ref=$2 src="$SMG_ROOT/src" commit tag
  if [[ $SMG_DRY_RUN == 1 ]]; then
    # A dry run touches nothing, not even the checkout (Bingo audit O11).
    info "  would fetch $ref from $repo into $src and pull its signed release image as smg-app:<commit>"
    SMG_IMAGE="smg-app:<commit of $ref>"
    return 0
  fi
  if [[ ! -d $src/.git ]]; then
    git clone --quiet "$repo" "$src"
  elif [[ $(git -C "$src" remote get-url origin) != "$repo" ]]; then
    git -C "$src" remote set-url origin "$repo"
  fi
  git -C "$src" fetch --quiet --tags origin
  commit=$(git -C "$src" rev-parse --verify --quiet "origin/$ref^{commit}" || git -C "$src" rev-parse --verify "$ref^{commit}")
  SMG_IMAGE="smg-app:${commit:0:12}"
  if docker image inspect "$SMG_IMAGE" >/dev/null 2>&1; then
    info "  image $SMG_IMAGE is there already ($ref)"
    return 0
  fi
  tag=$(release_tag "$src" "$ref" "$commit")
  [[ -n $tag ]] ||
    die "$ref is no released version, and the server builds no image: take a release's tag (--ref v1.2.3, or smg update v1.2.3)"
  pull_release "$tag" "$commit"
}
