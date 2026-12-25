## LEDGER

games/seasonal-target/web/text.test.ts | read | no finding
games/seasonal-target/web/text.ts | read | S21-12
games/seasonal-target/web/tileHighlight.ts | read | no finding
games/seasonal-target/web/tiles.css | read | S21-16
games/seasonal-target/web/tsconfig.json | read | no finding
games/seasonal-target/web/words.ts | read | S21-11
knip.json | read | no finding
lefthook.yml | read | S21-17
load/guessStorm.mjs | read | S21-8, S21-9
load/http.mjs | read | no finding
load/measure.mjs | read | no finding
load/mindStorm.mjs | read | S21-8, S21-9, S21-10
load/mindWorker.mjs | read | S21-8
load/package.json | read | S21-10
load/parallelStorm.mjs | read | S21-8
load/scenarios.mjs | read | S21-9
load/stack.mjs | read | S21-15
load/storm.mjs | read | S21-8, S21-9
load/stormWorker.mjs | read | S21-8, S21-9
ops/.env.dev.example | read | S21-15
ops/Caddyfile | read | no finding
ops/compose.dev.yml | read | S21-1
ops/compose.website-nginx.yml | read | no finding
ops/compose.website.yml | read | no finding
ops/compose.yml | read | S21-1, S21-13, S21-14, S21-18
ops/dev-drill.sh | read | S21-1
ops/examples/Caddyfile | read | no finding
ops/examples/nginx.conf | read | no finding
ops/install.sh | read | S21-3, S21-7
ops/lib/backup.sh | read | S21-1
ops/lib/common.sh | read | S21-4, S21-5
ops/lib/config.sh | read | S21-2, S21-3, S21-6, S21-14
ops/lib/host.sh | read | no finding
ops/lib/kitops.sh | read | S21-2, S21-7
ops/lib/release.sh | read | S21-2, S21-7
ops/lib/website.sh | read | S21-6, S21-14
ops/smg | read | S21-4, S21-5
ops/test/Dockerfile | read | no finding
ops/test/checkout-ref.test.sh | read | S21-19
ops/test/installer-test.sh | read | S21-19
ops/test/kitops.test.sh | read | no finding
ops/test/release-image.test.sh | read | S21-19
ops/test/stub-app.py | read | no finding
ops/test/stub-website.py | read | no finding
ops/test/website-cases.sh | read | S21-6, S21-19

## FINDINGS

### S21-1 [config/ops] [two-mechanisms]

- Where: ops/compose.dev.yml:21 and :39; ops/compose.yml:105 and :141; ops/lib/backup.sh:28; ops/test/website-cases.sh:32-34; ops/test/Dockerfile:16; ops/dev-drill.sh:41
- Today: `postgres:17-alpine` is pinned by THREE different digests: dev compose (mirror.gcr.io, 84962f84...), prod compose (`${IMAGE_REGISTRY:-docker.io}`, f9cf3e1f...), backup/drill image `PG_IMAGE` (b0f9560a...). The drill restores into a PostgreSQL image that is not the one the stack runs. Registry choice is two mechanisms: `IMAGE_REGISTRY` variable in prod, hard-coded `mirror.gcr.io` in dev compose, test Dockerfile and website-cases.
- Simpler: one pinned PostgreSQL digest and one registry variable (one place, e.g. the env file or a single constant that compose.yml and backup.sh both read); the dev compose uses the same variable.
- Owner sees a difference: no (dev drill / restore drill would run on the same image as production, which is the point).
- Size: small

### S21-2 [config/ops] [dead-code risk, probable defect]

- Where: ops/lib/config.sh:142 (`for name in common.sh host.sh website.sh config.sh backup.sh release.sh`); ops/lib/release.sh:22 (`source .../kitops.sh`); ops/smg:41-42
- Today: `install_files` copies six lib files to /opt/smg/lib but NOT `kitops.sh`. `release.sh` sources `kitops.sh` from its own directory at load time, and `smg` sources `release.sh` from /opt/smg/lib. On an installed server `smg` (every verb) would then fail on a missing sibling file. The check is by reading only; the installer test (ops/test/installer-test.sh) that would catch it is manual and CI runs only kitops.test.sh and release-image.test.sh (both source from the repo, not from an installed copy). Not verified by running; may have been fixed elsewhere (e.g. a glob I did not see).
- Simpler: copy `lib/*.sh` (a glob) instead of a hand-kept list, so a new lib file cannot be forgotten; add a CI step that checks that every file sourced by ops/smg exists in the install list.
- Owner sees a difference: yes if confirmed (smg status/update/backup would work on the server).
- Size: small

### S21-3 [duplication] [patch-on-patch]

- Where: ops/install.sh:221 and ops/lib/config.sh:147 (inside `install_files`, called at install.sh:226)
- Today: `install_kit_ops "$SMG_IMAGE"` runs twice in one install: once explicitly "so kit scripts exist" before `operator_address`, once at the end of `install_files` (which `smg update` needs). Second run does docker create/cp/put_file again for nothing.
- Simpler: keep the call in `install_files` only and call `install_files` earlier, or make the explicit call the only one and drop it from `install_files` after giving `game_install_stack` its own call.
- Owner sees a difference: no
- Size: small

### S21-4 [kit-overlap] [FOR THE KIT]

- Where: ops/lib/common.sh:34-39 (info/warn/die), :56-59 (env_value), :62-65 (set_env_value), :115-125 (wait_ready), :77-95 (put_file); kit node_modules/@seasonal/kit/ops/lib/admin.sh:40-45, :63-76, :93-103, admin-update.sh:76-92
- Today: the helpers are copies of the kit's: `info/warn/die` are byte-identical to admin.sh; `env_value` is `sk_admin_value`; `set_env_value` is `sk_admin_set` (ours via put_file, theirs via mktemp+mv); `wait_ready` is `sk_admin_wait_ready` (same 90 x 2 s, same text); `put_file` is similar to `sk_admin_put`. `smg` sources common.sh and then the kit's admin.sh, which silently redefines `info/warn/die`.
- Simpler: FOR THE KIT: ship these as one small `ops/lib/common.sh` (messages, env value read/write, ready wait, put-if-changed) that install scripts and the admin command both source. Then this repo's common.sh keeps only dry-run/ask/compose. No workaround here.
- Owner sees a difference: no
- Size: medium (kit change plus ~60 lines here)

### S21-5 [config/ops] [FOR THE KIT] [two-mechanisms]

- Where: ops/lib/common.sh:25-30 (`trap smg_cleanup EXIT`); ops/lib/config.sh:152-168 (`install_kit_ops` uses cleanup_path/cleanup_container); ops/smg:119-128 (`game_install_stack` runs it inside a subshell); kit admin.sh:257 (`trap sk_admin_cleanup EXIT`)
- Today: two EXIT-trap mechanisms. The kit's `sk_admin_main` sets its own EXIT trap and replaces ours, and `game_install_stack` is a `( )` subshell, where the parent's lists are never filled. So during `smg update` the temp folder and the `docker create`d container from `install_kit_ops` are probably never removed (a stopped container left per update). By reading only; not run.
- Simpler: FOR THE KIT: let the kit's cleanup call a game hook (e.g. `game_cleanup`) or chain an existing trap; here `install_kit_ops` removes its own container and folder in the function (`trap ... RETURN` or explicit rm) instead of the global lists.
- Owner sees a difference: no (a stale exited container per update on the server)
- Size: small

### S21-6 [stale-comment] [patch-on-patch]

- Where: ops/lib/config.sh:43 and :63; ops/test/website-cases.sh:169; (also ops/lib/website.sh has long one-liners at :172, :175)
- Today: `for key in A B C     D ...` lists with runs of 4-5 spaces in the middle: lost line continuations from an earlier edit that was flattened to one line; the lists are long single lines (config.sh:63 is ~200 chars).
- Simpler: one name per line in a bash array.
- Owner sees a difference: no
- Size: small

### S21-7 [duplication] [magic-number]

- Where: ops/install.sh:121; ops/lib/release.sh:38 and :43; ops/lib/kitops.sh:30
- Today: the GitHub org/repo (`weudlll-cyber/seasonal-mini-games`, its ghcr image name, and the kit's download base) is spelled out three times in two forms (`github.com/.../seasonal-mini-games.git`, `ghcr.io/.../seasonal-mini-games`, `weudlll-cyber/seasonal-mini-games`); `release-image.test.sh:47,83-87` repeats it a fourth time. Real organisation name in code that CLAUDE.md wants kept to `example.org` style for host names (it is a public repository, so this is a style point, not a leak).
- Simpler: one `SMG_GITHUB_REPO` variable in common.sh from which the clone URL, image name and repository are derived.
- Owner sees a difference: no
- Size: small

### S21-8 [duplication]

- Where: load/mindStorm.mjs:32-42, :44-51, :60-70(refused sum at :112-114), :72-87, :124-166; load/storm.mjs:24-30, :34-47, :51-75, :79-94, :99-107, :145-147; load/mindWorker.mjs:15-47, :84-98; load/stormWorker.mjs:21-66, :162-182; load/guessStorm.mjs:44-75; load/parallelStorm.mjs:59-92
- Today: the L5 driver is a second copy of the shared driver instead of using it: `startWorkers` is the same code as `storm.startWorkers` (only the worker file differs); `untilEnded` is a copy (5 min vs 4 min, 1 s poll vs `pollMs`); raising and restoring `match.maxPlayers` is written inline instead of `raiseLimit/restoreLimit`; `DELETE /dev/load-accounts` inline instead of `deleteLoadAccounts`; sign-in naming `load-NNNN` and the join loop (`setUp`) repeat `signInLoad` + `joinedMatch` except for `gameId`; connect-and-watch is repeated; the "sum refused" loop is repeated. `mindWorker.mjs` repeats `send`, `pause`, `connect`, the `connect/play/stop` message loop of `stormWorker.mjs`. Small drifts have already begun: mindStorm ends with `await withLoadStack(main)` (no `.catch` / `exit(1)`, unlike the other two), and it writes the JSON without a final newline.
- Simpler: `storm.joinedMatch(host, players, title, gameId)`, `storm.startWorkers(..., workerFile)`, use `raiseLimit/restoreLimit/deleteLoadAccounts/untilEnded`; a tiny `socketWorker.mjs` with `connect/send/pause` imported by both worker files; one `runMain(main)` and one `writeSummary(summary, out)`.
- Owner sees a difference: no
- Size: medium

### S21-9 [magic-number] [duplication]

- Where: load/stormWorker.mjs:124 (`high: 1_000_000`); load/scenarios.mjs:26 (`'round.rangeHigh': 1_000_000`); load/storm.mjs:39 and :56, load/mindStorm.mjs:82 and :130 (`1_000` max players); load/storm.mjs:29, load/mindStorm.mjs:77 (`9`, `1_000` pause); `25` join group; `SPECTATORS=100`, `WORKERS=6` in guessStorm and mindStorm; `process.exit(1)/.catch` block in guessStorm:77-80 and parallelStorm:94-97; summary `problems:` block in all three drivers
- Today: the same numbers live in several files; the worker's search range silently depends on the scenario's `rangeHigh` (change one and the binary search is wrong for the other). Pacing numbers (9 per group, 1 s pause, 600/minute) are explained in one comment in http.mjs but hard-coded elsewhere.
- Simpler: export `RANGE`, `MAX_PLAYERS`, `SIGN_IN_GROUP`, `SIGN_IN_PAUSE_MS` from one place (`scenarios.mjs` or `http.mjs`) and pass the range to the worker in `workerData`.
- Owner sees a difference: no
- Size: small

### S21-10 [stale-comment]

- Where: load/package.json:6 and :9; load/mindStorm.mjs:12-13; load/stack.mjs:17
- Today: description says "Load check of one shared round" while four drivers exist (guess, parallel, mind, burst); the only script is `guess-storm`; CI (.github/workflows/load.yml) calls `node load/...` directly, so the script is unused (no script for parallel/mind either). mindStorm's usage line says `node mindStorm.mjs` while the others say `node load/xxx.mjs`. stack.mjs says "Used by ./http", correct, but http.mjs is not a driver.
- Simpler: either scripts for all drivers or none; align description and usage lines.
- Owner sees a difference: no
- Size: small

### S21-11 [stale-comment] [dead-code]

- Where: games/seasonal-target/web/words.ts:101 and :115-121; games/seasonal-target/src/views.ts:247
- Today: two stacked comments above `heatWord`: the first ("The server's tier of an answer in a word, in every mode ..., or 'Found': the ranking's row names the colour of a player's hottest tile so (O208)") describes `tierWord`, which is defined three lines BELOW `heatWord` and is used only by `shortAnswer`. The local `const FOUND = 'Target found!'` has the same name as the exported `FOUND = 'hit the target'` from @smg-game/seasonal-target that text.ts imports: one name, two meanings, one file apart.
- Simpler: move the first comment to `tierWord`; rename the local one (`FOUND_ANSWER`) or inline it.
- Owner sees a difference: no
- Size: small

### S21-12 [stale-comment]

- Where: games/seasonal-target/web/text.ts:19 and :48
- Today: "Used by ./index, ./text.test" but `CODES` is also imported by ./TargetInput; the comment at :48 says "'outside the target area' is the input row's own, from the view" while `CODES` has `OUT_OF_AREA` and TargetInput.tsx:67 and :99 read it from here.
- Simpler: fix both lines.
- Owner sees a difference: no
- Size: small

### S21-13 [config/ops] [duplication]

- Where: ops/compose.yml:49-64 (migrate), :78-102 (app), :110-136 (postgres), :146-172 (caddy)
- Today: the container hardening (`read_only`, `tmpfs: /tmp`, `security_opt: no-new-privileges`, `cap_drop: ALL`, `logging`, `restart`) is written out four times; only `logging` has a YAML anchor (`x-logging`). The header says "a test holds the file to it", so each copy must stay in step.
- Simpler: `x-hardened: &hardened` anchor (merge `<<: *hardened`) next to `x-logging`; services add only their `cap_add`, tmpfs extras and limits.
- Owner sees a difference: no
- Size: small

### S21-14 [magic-number] [duplication]

- Where: port 3100 in ops/compose.yml:72 and :91, ops/Caddyfile:37, ops/compose.website-nginx.yml:17, ops/lib/common.sh:118, ops/smg:51, ops/lib/website.sh:197, ops/lib/website.sh:249; path `/games/mini-games/` in ops/lib/config.sh:84 and ops/lib/website.sh:36 (`BASE=/games/mini-games`, no trailing slash), AUTHORIZE_PATH website.sh:39, ops/install.sh:136
- Today: app port and mount path are literals in seven to eight places; config.sh writes `base=/games/mini-games/` while website.sh has `BASE=/games/mini-games`; compose.website.yml / compose.website-nginx.yml comments carry the path too. `wait_ready` (common.sh:118) and `SK_ADMIN_READY_URL` (smg:51) are two copies of the same URL.
- Simpler: `SMG_APP_PORT_INTERNAL=3100` and `SMG_BASE=/games/mini-games` in common.sh; wait_ready (or the kit's) takes the one `SK_ADMIN_READY_URL`.
- Owner sees a difference: no
- Size: small

### S21-15 [config/ops] [two-mechanisms]

- Where: load/stack.mjs:28-40; ops/.env.dev.example:9-15; ops/lib/kitops.sh vs ops/lib/config.sh:152-168
- Today: (a) the load check gets its database credentials by hand-parsing `ops/.env.dev.example` (a documentation/example file) with a regex; the example's header carries a list of ports of other projects on this machine (Bingo, Entertainment, race and mining games), which has nothing to do with this repository's config. (b) The kit's ops reach the server by two paths: `kitops.sh` fetches a pinned bundle by https just for `image.sh`, and `install_kit_ops` copies the whole folder out of the image (`/app/kit-ops`); the stub app image in website-cases.sh copies a third time. The bundle is needed because no image exists yet at that point; this is a bootstrap order cost, not an error, but two pinned sources of the kit's ops can differ (the pin test only compares with node_modules).
- Simpler: (a) a plain `load/.env`-style small file or `SMG_DEV_DATABASE_URL` default in one place read by `pnpm dev` and the load stack; move the other-projects port list into a docs file. (b) FOR THE KIT (question): can the bundle contain the whole ops folder so that the image copy and the pin are one mechanism? I am unsure this is wanted.
- Owner sees a difference: no
- Size: small (a), medium (b)

### S21-16 [magic-number]

- Where: games/seasonal-target/web/tiles.css:105-111 (48cqmin), :125 (12cqh), :142 (30cqmin), :203 (26cqmin), :166 / :230 (opacity 0.3 twice, 0.12 in dark), :179-181 and :187-189 (2px/5px and 1px/2.5px own-frame widths)
- Today: the tile sizing and the two fade values are bare numbers tuned over several nights (comments cite T151, night-6/7 reviews); `data-out` and `data-hl='off'` share the same 0.3 without a shared name. No kit state is written (only own `st-` classes and `data-*` of the game; `--sk-*` is only read), no colour literal. Nothing wrong, only patched-in numbers.
- Simpler: custom properties `--st-fade` and `--st-own-ring` set once, with the thin variant overriding the property.
- Owner sees a difference: no
- Size: small

### S21-17 [stale-comment]

- Where: lefthook.yml:6-8 and :17-18
- Today: "the image CI uses, pinned by digest ... (kit v0.48.0)" while the kit is at v0.67.6 (CLAUDE.md, package.json, kitops pin); the pin of the digest itself is in scripts/gitleaks-staged.sh (not read in this slice).
- Simpler: say "the kit's pinned step" without a version, or update it.
- Owner sees a difference: no
- Size: small

### S21-18 [security] [config/ops]

- Where: ops/compose.yml:44 and :68 (`env_file: ${SMG_ENV_FILE}`), :46-48 and :75-77 (blanking with `''`)
- Today: both `migrate` and `app` load the WHOLE env file (all passwords and keys: POSTGRES_PASSWORD, SMG_DB_OWNER_PASSWORD, SMG_DB_APP_PASSWORD, round key, recovery key, proxy secret). Least privilege is then done by blanking single variables in `environment:` (`POSTGRES_PASSWORD: ''`, app: also `SMG_DB_OWNER_PASSWORD: ''`). The migrate step is NOT blanked for `SMG_DB_APP_PASSWORD`, `SMG_ROUND_KEY`, `SMG_RECOVERY_KEY`, the proxy secret, which it does not need; a new secret added to the env file reaches both containers until someone remembers to blank it (deny-list instead of allow-list). Mild: containers are hardened, internal network, same image.
- Simpler: two env files (app, migrate) written by config.sh, or `environment:` with explicit names only; the blanking lines go away.
- Owner sees a difference: no
- Size: medium (touches config.sh write_env, backup keys, the container hardening test)

### S21-19 [tests]

- Where: ops/test/checkout-ref.test.sh (header "by hand"), ops/test/installer-test.sh:22-23; .github/workflows/ci.yml:106-107; ops/test/release-image.test.sh:143-145 and ops/test/website-cases.sh:160-162 (ALL_IDENTITY)
- Today: of the five shell tests only `kitops.test.sh` and `release-image.test.sh` run in CI; `checkout-ref.test.sh` (seconds, no Docker) and the installer cases (20-40 minutes) are by hand, which is how S21-2 could stay unseen. The ten identity header names are written out in two test files and again in stub-website.py MEMBER (intentionally "so a header the route leaves out turns this red", but three copies). `installer-test.sh` assumes the Git Bash `cygpath` path handling at several places.
- Simpler: add checkout-ref.test.sh to CI; run the installer test nightly or at least the `smg status` smoke from an installed copy; one shared file `ops/test/identity-headers.txt` read by both shell tests and the stub.
- Owner sees a difference: no
- Size: small

## Known items (confirm or correct)

- "ops 18 files next to the kit's ops": at the code, ops/ has 16 non-test, non-example files (4 compose, Caddyfile, .env.dev.example, install.sh, smg, dev-drill.sh, 7 lib files) plus 2 examples and 9 test files = 27 files in slice. Confirmed the overlap is in lib/common.sh (S21-4), lib/backup.sh (thin and rightly built on the kit's backup.sh), lib/website.sh (settings for the kit's website-route.sh, correct split) and the `smg` command (hooks into kit admin.sh, correct split). The real surplus is S21-4/S21-5/S21-1, not 18 files.
- Other known items (result layouts, round layouts, ranking components, docked.css, data-sk-own-pin, web.ts, account code, command-guard.mjs) did not occur in these files. games/seasonal-target/web/tiles.css writes no kit state.
