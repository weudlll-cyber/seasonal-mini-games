# Mini Games: the production parts that need no server (2026-12-01)

Branch `feat/production` from `7215be6` (the head of `feat/kit-0.22`), draft PR to `master`. Not merged. Nothing on any server; no tag, no release.

## Done

1. **Privacy data list (K107):** [PRIVACY-DATA.md](../PRIVACY-DATA.md) from the kit's template, `apps/server/src/privacyData.test.ts`. The test finds no unanswered cell. What writing it showed is under "Needs the owner".
2. **Security scan (K108, T453):** job `scan` in `ci.yml` calls the kit's `scan.yml`, report-only as Bingo's `master` calls it.
3. **Signed release images (K109, T454):** `release.yml`; `ops/lib/release.sh` (the server pulls the verified release image and builds nothing); `SK_ROUTE_TRUSTED`; the operator guide, README, spec 10.
4. **Database pool:** a lost idle connection is logged; one unit test.
5. **Review:** [PROD-READINESS.md](../PROD-READINESS.md).

## Running

- Nothing.

## Proofs and what is not proven

| What                              | Proof                                                                                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| The installer's changed steps     | `ops/test/release-image.test.sh`, 8 checks, in a throw-away `node:22-bookworm` container                                         |
| The copy of the kit's `image.sh`  | `kitImageLibrary.test.ts` (byte for byte); the kit's own `ops/test/image.test.sh` at v0.42.1 against the copy, all checks passed |
| Shell scripts                     | shellcheck over the changed ones (SC1091, "not following", left out)                                                             |
| Workflows                         | actionlint over `ci.yml` and `release.yml`                                                                                       |
| The release itself                | **not proven:** `release.yml` runs on a version tag only, and the kit's workflow refuses anything else                           |
| A pull of a real signed image     | **not proven:** there is none yet                                                                                                |
| `ops/test/installer-test.sh`      | **not run**, as the task says; its standalone case is changed (T454)                                                             |
| The kit's `website-route.test.sh` | not run: it starts nginx and Caddy containers of its own; only the setting the game passes is tested                             |

## CI and the first scan

[Run 46538855845](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/46538855845) on `db60aa7`, the one run of this branch: green in all 9 jobs, 13 minutes. Job `scan`: the image built, Trivy over the image and the lockfile **clean**, ZAP baseline over 6 addresses: no high or medium alert, one low (`Cross-Origin-Embedder-Policy` missing, accepted as a false positive in [security-pass.md](../security-pass.md)) and three informational. The commit after it changes documents only.

## Forks taken (today's behaviour kept)

- **Trivy stays blocking.** The task asked for the kit's scan in place of the security job's Trivy step. That step is in the `image` job, and it **blocks**; the scan at Bingo's level only reports. Taking the step out would drop a gate (CLAUDE.md "Never disable a ... protection"), so both run.
- **An image already on the server is used.** The server builds nothing; a rehearsal, which has no release to pull, loads its image as `smg-app:<commit>` first.
- **The installer's Docker installation** is no longer proven by `installer-test.sh`'s standalone case, which now installs Docker itself to load that image.
- **`release.yml` checks the tag** (on `master`, green run) before the kit's workflow, as the kit leaves to the game and Bingo does. No GitHub release is made.

## Exemptions

| What                                             | Why                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `ops/kit/ops/lib/image.sh`, a copy of a kit part | the installer verifies the first image before it has the kit from any image; kit `ops/lib/image.sh`, held equal by a test |

## Needs the owner

Each with a proposal; none was acted on.

1. **The old Trivy step:** remove it and let the kit's scan block (`blocking: true`) before the first production (K113)? Proposal: keep both until the first scan's findings are triaged, then block with the kit's and remove the step. The kit says its baseline scan still fails on warnings.
2. **Branch protection** names neither `scan` nor `e2e-timing`. Proposal: add the three `e2e-timing` jobs now; `scan` once it blocks.
3. **A standalone account deletion fails** for an account a board adjustment names (the append-only trigger; read from the schema, not run). Proposal: a migration that lets the trigger allow only taking the account's name off.
4. **The website's deletion keeps** abuse signals (with an IP address) and saved game preferences. Proposal: the anonymising step deletes both.
5. **No age limit** on `webhook_deliveries` (players' names). Proposal: a daily purge after 30 days.
6. **No data export** (`/me/export`), which the kit's rules ask for. Proposal: a task of its own before production.
7. **A first release** is needed before the server rehearsal. Proposal: tag a release candidate after this branch and the kit branch are on `master`; the package is then set to public by hand (operator guide §8).
8. The other open lines of [PROD-READINESS.md](../PROD-READINESS.md), each with its proposal there.

## Noticed and left alone

- `Dockerfile` names `apps/server/test/deployment.integration.test.ts`, which does not exist (the check is `productionBundle.test.ts` and others).
- A connection lost while a transaction holds it still raises an unheard error (PROD-READINESS).

## For the kit planning

- A server that builds nothing needs `ops/lib/image.sh` before it has any image: a game copies it into its repository. The kit could say so, or ship it for that purpose.
- `scan.yml` has no input to keep a game's own blocking level for the image alone: a game that blocks today loses that when it takes the scan report-only.
- `release-image.yml` cannot be tried without a tag, so a game's first release is also the workflow's first run in it.

## The branch against its base (`7215be6`)

Lines per file (this sheet apart):

| File                                      | Base | Branch |
| ----------------------------------------- | ---- | ------ |
| `.github/workflows/ci.yml`                | 191  | 213    |
| `.github/workflows/release.yml`           | -    | 59     |
| `README.md`                               | 31   | 31     |
| `apps/server/src/db/pool.test.ts`         | -    | 34     |
| `apps/server/src/db/pool.ts`              | 48   | 60     |
| `apps/server/src/kitImageLibrary.test.ts` | -    | 24     |
| `apps/server/src/privacyData.test.ts`     | -    | 23     |
| `apps/web/vite.config.ts`                 | 126  | 128    |
| `docs/BACKLOG.md`                         | 278  | 280    |
| `docs/DECISIONS.md`                       | 631  | 633    |
| `docs/OPEN.md`                            | 39   | 43     |
| `docs/PRIVACY-DATA.md`                    | -    | 63     |
| `docs/PROD-READINESS.md`                  | -    | 51     |
| `docs/operator-guide.md`                  | 199  | 205    |
| `docs/spec/10-repository-structure.md`    | 172  | 174    |
| `ops/compose.yml`                         | 182  | 181    |
| `ops/install.sh`                          | 242  | 244    |
| `ops/kit/ops/lib/image.sh`                | -    | 116    |
| `ops/lib/config.sh`                       | 229  | 200    |
| `ops/lib/release.sh`                      | -    | 75     |
| `ops/lib/website.sh`                      | 290  | 294    |
| `ops/smg`                                 | 224  | 226    |
| `ops/test/installer-test.sh`              | 139  | 156    |
| `ops/test/release-image.test.sh`          | -    | 133    |
