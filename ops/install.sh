#!/usr/bin/env bash
# @file   ops/install.sh
# @module ops
# @brief  One-command install of Seasonal Mini Games on Ubuntu 24.04: standalone or inside the website.
#
# Responsibility: ask (or take from flags) the install type first — standalone with its own
#                 domain and HTTPS, or integrated into the Seasonal Entertainment website on
#                 this server behind its proxy at /games/mini-games (O67) — then only what that
#                 type needs: the environment and the operator's age public key, standalone also
#                 the address and the operator's e-mail address (the kit's sk_operator_email:
#                 --email, else /etc/seasonal/operator.env, else asked once); a website install
#                 finds the rest itself
#                 (lib/website.sh) and stops plainly when the website does not serve Mini Games
#                 yet. Check the system; install Docker when missing; take the ref's signed
#                 release image (lib/release.sh; nothing is built here); write /etc/smg/<env>.env with fresh
#                 secrets; start the database and set up its owner and app roles (an install
#                 made before them is converted once, after a backup); start the stack (the
#                 migration step runs before the app) and wait for /readyz; website installs: the game's route file in the website's proxy,
#                 checked and reloaded, sign-in only through the website (O66), and a check
#                 through the website at the end (lib/website.sh, the kit's route file), with no
#                 manual step; install the backup timer; give a standalone server the kit's host
#                 baseline (firewall, security updates, fail2ban; a website server is the
#                 website's); print the next steps. Re-running keeps
#                 the earlier answers (read back from /etc/smg/<env>.env, also with --yes),
#                 changes only what changed and never switches the type without confirmation.
#                 It installs beside Seasonal Bingo Royale on one server: every name, path,
#                 port, network alias, group and timer is its own (smg-*, /opt/smg, 3100).
#                 Adapted from Bingo's ops/install.sh; Bingo's SMTP questions are left out
#                 because this server sends no e-mail yet.
# Depends on:     ops/lib/*.sh, ops/compose.yml, ops/compose.website.yml,
#                 ops/compose.website-nginx.yml, ops/Caddyfile, ops/smg, the kit's ops/lib
#                 (operator.sh, host-baseline.sh, website-route.sh, db-roles.sh; from the image)
# Spec:           docs/spec/10-repository-structure.md §6; Bingo 09 §1–§3, §6, §8
#
# Usage: sudo bash ops/install.sh [--type standalone|website] [--env prod|staging]
#          [--address <domain or IP>] [--email <admin e-mail>] [--age-key <age1…>]
#          [--website-domain <domain>] [--website-network <name>] [--website-login-path </login?next=>]
#          [--app-port <3920>] [--edge-subnet <cidr>] [--repo <git url or path>] [--ref <git ref>]
#          [--yes] [--change-type] [--dry-run] [--any-os]
set -euo pipefail
# Errors inside $(…) stop the script too (Bingo audit O1).
shopt -s inherit_errexit

OPS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib/common.sh
source "$OPS/lib/common.sh"
# shellcheck source=lib/host.sh
source "$OPS/lib/host.sh"
# shellcheck source=lib/website.sh
source "$OPS/lib/website.sh"
# shellcheck source=lib/config.sh
source "$OPS/lib/config.sh"
# shellcheck source=lib/backup.sh
source "$OPS/lib/backup.sh"
# shellcheck source=lib/release.sh
source "$OPS/lib/release.sh"

# The answers go to write_env (lib/config.sh), which reads several of them by name.
# shellcheck disable=SC2034
parse_flags() {
  while (($#)); do
    case $1 in
      --type) SMG_TYPE=$2; shift ;;
      --env) SMG_ENV=$2; shift ;;
      --address) SMG_ADDRESS=$2; shift ;;
      --email) SMG_ADMIN_EMAIL=$2; shift ;;
      --age-key) SMG_AGE_RECIPIENT=$2; shift ;;
      --website-domain) SMG_WEBSITE_DOMAIN=$2; shift ;;
      --website-network) SMG_WEBSITE_NETWORK=$2; shift ;;
      --website-login-path) SMG_WEBSITE_LOGIN_PATH=$2; shift ;;
      --app-port) SMG_APP_PORT=$2; shift ;;
      --edge-subnet) SMG_EDGE_SUBNET=$2; shift ;;
      --repo) SMG_REPO=$2; shift ;;
      --ref) SMG_REF=$2; shift ;;
      --yes) SMG_YES=1 ;;
      --change-type) SMG_CHANGE_TYPE=1 ;;
      --dry-run) SMG_DRY_RUN=1 ;;
      --any-os) SMG_ANY_OS=1 ;;
      *) die "unknown option $1 (see the usage at the top of this script)" ;;
    esac
    shift
  done
}

# The type asked first; a re-run keeps it unless the change is confirmed.
choose_type() {
  local wanted=${SMG_TYPE:-} recorded=${RECORDED_TYPE:-} answer
  if [[ -z $wanted ]]; then
    wanted=$recorded
    [[ -n $wanted ]] || ask wanted "Install standalone (own domain, own HTTPS) or integrate into the Seasonal Entertainment website on this server? [standalone/website]" standalone
  fi
  [[ $wanted == standalone || $wanted == website ]] || die "the type is standalone or website, not \"$wanted\""
  if [[ -n $recorded && $wanted != "$recorded" && ${SMG_CHANGE_TYPE:-0} != 1 ]]; then
    [[ ${SMG_YES:-0} != 1 ]] || die "this server is installed as $recorded; pass --change-type to switch to $wanted"
    read -r -p "This server is installed as $recorded. Switch to $wanted? Type yes to confirm: " answer
    [[ $answer == yes ]] || die "kept $recorded; nothing changed"
  fi
  SMG_TYPE=$wanted
}

ask_common() {
  ask SMG_ENV "Environment [prod/staging]" prod
  [[ $SMG_ENV =~ ^(prod|staging)$ ]] || die "the environment is prod or staging"
  if [[ $SMG_TYPE == standalone ]]; then
    ask SMG_ADDRESS "Public address: the domain (games.example.org) or the server's IP"
  fi
  # A re-run keeps what the last run wrote, unless a flag says otherwise (Bingo audit O4).
  read_saved_answers "$SMG_ENV"
  ask SMG_AGE_RECIPIENT "Your age public key for backups (age1…)"
  [[ $SMG_AGE_RECIPIENT == age1* ]] || die "an age public key starts with age1 (age-keygen prints it)"
}

# Where the source comes from: the flag, the last install, this checkout's origin, else the
# public repository; the ref: the flag, the last install, this checkout's branch (or commit,
# lib/config.sh checkout_ref; a clone of a branch names that branch, DECISIONS T244), else
# master. Only a released ref has an image (lib/release.sh).
default_source() {
  local origin
  origin=$(git -C "$OPS" remote get-url origin 2>/dev/null || true)
  SMG_REPO=${SMG_REPO:-$(env_value "$SMG_ETC/install.conf" SMG_REPO)}
  SMG_REPO=${SMG_REPO:-${origin:-https://github.com/$SMG_GITHUB_REPO.git}}
  SMG_REF=${SMG_REF:-$(env_value "$SMG_ETC/install.conf" SMG_REF)}
  SMG_REF=${SMG_REF:-$(checkout_ref "$OPS")}
  SMG_REF=${SMG_REF:-master}
  info "  image source: the signed release of $SMG_REF in $SMG_REPO"
}

next_steps() {
  info ""
  info "Done ($SMG_CHANGES change(s)). Next steps:"
  if [[ $SMG_TYPE == standalone ]]; then
    info "  1. Create the first admin:  sudo smg admin create-super"
    info "  2. Open https://$SMG_ADDRESS/"
    [[ $SMG_ADDRESS =~ ^[0-9.]+$|: ]] && warn "with an IP address the certificate comes from Caddy's own CA: browsers warn until you point a domain here and re-run with --address <domain>"
  else
    info "  1. Open https://$SMG_WEBSITE_DOMAIN/games/mini-games/ and sign in with your website account:"
    info "     the website's admins are the game's admins, members it lets start games may host (O66)."
    info "  2. Become super admin (after that first sign-in):  sudo smg admin promote-super --name <your website name>"
    info "     (or --website-id <your website user id>; a name two members share is refused)."
    info "  The website's $SMG_WEBSITE_MODE already serves the route ($SMG_WEBSITE_ROUTE_FILE)."
  fi
  info "  Backups run every night at 03:30 into $SMG_BACKUPS/$SMG_ENV/; pull them to your PC with $SMG_ROOT/kit/ops/pull-backups.ps1 (docs/operator-guide.md §5)."
  info "  Status: sudo smg status"
}

# Standalone: the e-mail address for the certificates, shared by every Seasonal installer on
# this server (the kit's operator.sh). Inside the website the certificate is the website's.
operator_address() {
  [[ $SMG_TYPE == standalone ]] || return 0
  if [[ $SMG_DRY_RUN == 1 ]]; then
    info "  would take the operator's e-mail address (--email, else /etc/seasonal/operator.env, else asked)"
    return 0
  fi
  # shellcheck source=/dev/null
  source "$SMG_ROOT/kit/ops/lib/operator.sh"
  SMG_ADMIN_EMAIL=$(sk_operator_email "${SMG_ADMIN_EMAIL:-}") || die "no operator e-mail address (see above)"
}

# The kit's firewall, security updates and fail2ban on a standalone server; it says that a
# website server is the website installer's.
host_baseline() {
  if [[ $SMG_DRY_RUN == 1 ]]; then
    info "  would apply the host baseline ($SMG_TYPE): firewall, security updates, fail2ban"
    return 0
  fi
  # shellcheck source=/dev/null
  source "$SMG_ROOT/kit/ops/lib/host-baseline.sh"
  sk_host_baseline "$SMG_TYPE" || die "installed and running, but the host baseline failed (see above); run the installer again once it is fixed"
}

# start_database <env>: the database alone, then its two roles. A database with the game's data
# but no app role yet (an install from before the roles) is backed up first; asked of the
# database itself, so a run after a stopped one still backs up.
start_database() {
  info "Starting the database"
  run compose "$1" up -d --wait postgres
  if [[ $SMG_DRY_RUN == 1 ]]; then
    info "  would set up the database roles smg_owner and smg_app"
    return 0
  fi
  local older
  older=$(compose "$1" exec -T postgres psql -X -U smg -d smg -tA -c \
    "SELECT to_regnamespace('smg') IS NOT NULL AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'smg_app')")
  if [[ $older == t ]]; then
    info "  a database from before its two roles: backed up first"
    do_backup "$1"
  fi
  apply_db_roles "$1"
}

main() {
  local recorded_env
  parse_flags "$@"
  [[ $SMG_DRY_RUN == 1 || $EUID -eq 0 ]] || die "run as root: sudo bash $0"
  [[ $SMG_DRY_RUN == 1 ]] && info "DRY RUN: nothing is changed, every step is shown."
  RECORDED_TYPE=''
  if [[ -f $SMG_ETC/install.conf ]]; then
    RECORDED_TYPE=$(env_value "$SMG_ETC/install.conf" SMG_TYPE)
    recorded_env=$(env_value "$SMG_ETC/install.conf" SMG_ENV)
    # One environment per server for now (Bingo 09 §7): a second one would take over the
    # record, the website route or ports 80/443 of the first.
    if [[ -n ${SMG_ENV:-} && $SMG_ENV != "$recorded_env" ]]; then
      die "this server runs $recorded_env; staging and prod need separate servers for now (docs/operator-guide.md §4)"
    fi
    SMG_ENV=${SMG_ENV:-$recorded_env}
    SMG_ADDRESS=${SMG_ADDRESS:-$(env_value "$SMG_ETC/install.conf" SMG_ADDRESS)}
    SMG_WEBSITE_DOMAIN=${SMG_WEBSITE_DOMAIN:-$(env_value "$SMG_ETC/install.conf" SMG_WEBSITE_DOMAIN)}
  fi
  info "Checking the server"
  check_os
  check_resources
  install_prereqs
  choose_type
  ask_common
  install_docker
  if [[ $SMG_TYPE == standalone ]]; then check_ports "$SMG_ENV"; else detect_website; fi
  info "Preparing the app"
  default_source
  fetch_image "$SMG_REPO" "$SMG_REF"
  # The stack files, the CLI and the kit's scripts (out of the image, so the pinned kit version's);
  # operator_address reads the kit's scripts.
  install_files "$OPS"
  operator_address
  write_env "$SMG_ENV"
  write_keys "$SMG_ENV"
  write_record
  start_database "$SMG_ENV"
  info "Starting the stack"
  run compose "$SMG_ENV" up -d --remove-orphans
  [[ $SMG_DRY_RUN == 1 ]] || wait_ready "$SMG_ENV"
  # A changed Caddyfile takes effect without a restart; an unchanged one changes nothing.
  if [[ $SMG_TYPE == standalone ]]; then
    run compose "$SMG_ENV" exec -T caddy caddy reload --config /etc/caddy/Caddyfile
  else
    # Once the app answers, so the website's proxy never forwards to nothing.
    install_route "$SMG_ENV"
  fi
  install_backup_units "$SMG_ENV"
  [[ $SMG_TYPE == standalone ]] || verify_website
  host_baseline
  next_steps
}

main "$@"
