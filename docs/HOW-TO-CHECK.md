# How to check

Read this before a task's first check (CLAUDE.md, "How we check"). This sheet does not say when a
check is needed: CLAUDE.md's check tiers decide that. It says how to run each check. One command
per line: the command guard (`.claude/hooks/command-guard.mjs`) refuses `&&`, `;`, `|` and more
than one command line. Long output goes to the git-ignored `logs/` folder, and you read only the
failing part. A run that had to search, guess or retry writes the working way in here, in the same
commit as its work.

Marks: **verified** (ran as written, with the date), **not yet verified** (put together from the
files named, never run in this form).

Ports and databases in use (docs/spec/10-repository-structure.md §4; 09 §1.1):

| What                       | Ports                                                | Database                                                |
| -------------------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| `pnpm dev` (the owner's)   | server 3910, client 5410, admin 5411                 | `smg` (development PostgreSQL on 5510): never for tests |
| Browser tests (Playwright) | server 3740, client 5740, admin 5741, host page 5420 | `smg_test`, fresh, dropped at the run's end             |
| Website journey (36)       | its own                                              | `smg_e2e_website`, dropped at the end                   |
| Website-mode preview       | server 3965, preview site 4410                       | `smg_preview`, recreated at each start                  |
| Server integration tests   | none                                                 | one Testcontainers PostgreSQL per test file             |

## 1. Every change, locally (tier 1)

### Fast unit tests of one package or game

```
pnpm exec vitest run --reporter=dot --project @smg-game/seasonal-target
```

- When: after a change in that package. Project names are the package names: `@smg/web`,
  `@smg/ui`, `@smg/admin`, `@smg/game-sdk`, `@smg/guess-engine`, `@smg/domain`,
  `@smg/application`, `@smg/contracts`, `@smg-game/<game>`, `@smg/server`. For one file, name it
  instead: `pnpm exec vitest run --reporter=dot apps/web/src/round/closest.test.tsx`.
- Touches: nothing outside the process (no database, no port), except `@smg/server`'s
  `test/*.integration.test.ts` (section 6).
- Time: 10–60 s for a game (Seasonal Target: 116 tests, 27 s).
- Output: dots; a failure prints its test name, expected and received. Never read a passing run.
- Verified 2026-12-09.

### Typecheck

```
pnpm --filter @smg/web typecheck
```

- When: after any TypeScript change; the filter is the touched package (`@smg/server` includes
  `tools/`). The e2e folder: `pnpm exec tsc --noEmit -p e2e/tsconfig.json`.
- Touches: nothing. Time: 10–60 s. Output: `file(line,col): error TS…`; no output means green.
- Verified 2026-12-09 (`@smg/server`, e2e).

### Lint and format of the touched files

```
pnpm exec eslint apps/web/src/round/ResultStage.tsx
```

```
pnpm exec prettier --check apps/web/src/round/roomResult.css
```

- When: after every change; several files in one command are fine. The pre-commit hook
  (lefthook) formats the staged files and runs gitleaks anyway.
- Touches: nothing. Time: seconds. A lint failure names the rule; `max-lines-per-function` is
  60, `max-lines` 300, `complexity` 12.
- Verified 2026-12-09.

### The dependency audit

```
pnpm audit --audit-level high
```

- When: before a task's first push and after a red `security` job (tier 1). Green means no
  high or critical finding; low and moderate ones are printed and allowed.
- Verified 2026-12-09.

### One browser spec in one browser

```
pnpm e2e --reporter=dot --project=chromium results.spec.ts
```

- When: only when the change touches what that spec checks (a UI text, a test id, a route, an
  event's wording). Never the whole suite locally.
- Touches: starts its own stack (server 3740 on `smg_test`, client 5740, admin 5741); a port
  already taken stops the run; `pnpm dev` is never reused. Drops `smg_test` at the end.
- Time: one to three minutes, mostly the stack's start.
- Output: dots; a failure prints the step and writes `test-results/<test>/` (trace, screenshot).
  Open the trace with `pnpm exec playwright show-trace test-results/<folder>/trace.zip`.
- Not yet verified in this form (e2e/playwright.config.ts).
- A timing journey (46, 44, 45 …, the list `TIMING` in the config) is in the project `chromium-timing`, which depends on every other project: run it as `pnpm e2e --reporter=line --project=chromium-timing --no-deps e2e/mindGamesLastMove.spec.ts` (the path with `e2e/`; without `--no-deps` the whole suite runs, without the folder "No tests found"). Verified 2026-12-09, 1.1 min.

### What a round of the preview did, from its event log

`smg.round_events` of `smg_preview` (type, `payload`; a player's choice is `game.ChoiceMade`, `payload.event` with `playerKey`, `choice`, `from`, `hidden`, `receivedAt`; who entered is `PlayerEntered` with `playerId`; the roster is `CountdownStarted` `payload.roster`), `smg.rounds` (`round_index`), `smg.match_player_prefs` (a bot's pre-picks); read with a throw-away script that uses `pg` from `apps/server` and `DATABASE_URL` from `dev.env` (`pnpm --filter @smg/server exec node --env-file=dev.env --import=tsx <script>`), counts only, never a dump. Round 16 searched for these names and found them only by reading the migrations.

### One journey to reproduce a CI failure

```
pnpm e2e --reporter=line --project=chromium results.spec.ts -g "closest to winning"
```

- When: a red CI journey whose log does not explain it. `-g` takes part of the test's title, as
  CI's log prints it. Run it once; a test that fails on a lucky outcome is a test defect.
- Same stack, time and output as above. Not yet verified in this form.

## 2. The local website-mode preview

### Start

```
pnpm preview:website > logs/preview.log 2>&1
```

- Run it in the background (it runs until stopped). It recreates `smg_preview`, builds the
  player client **and the admin app** as the image does, starts the server on 127.0.0.1:3965
  and the kit's stand-in website on 127.0.0.1:4410. The build takes about a minute; the page
  answers when `http://127.0.0.1:4410/games/mini-games/api/v1/session` does.
- Wait for it with one blocking command, for example a small script that polls that address
  for up to six minutes (rounds have kept one as `logs/waitReady.mjs`). Poll the address, not
  the log: a script that waited for a line in an old log file returned at once and the next
  command met "connection refused" (round 11). After every start, sign in once (the host's
  address above, in a browser script) before the first Quick Test call: before it the session
  answers with a text that is not JSON ("the game do…"). Verified 2026-12-09.
- It serves a **build**: after a code change, stop it and start it again. The build badge shows
  `Mini Games · <commit> · <date>`, with `*` after the commit when the tree had uncommitted
  changes at the build. Restart from a clean tree when the badge must show the tip.
- Verified 2026-12-09.

### Sign in

Open the address and the members, as `logs/preview.log` prints them:

- `http://127.0.0.1:4410/preview/` (the stand-in website, a switch above the game);
- host ("Preview_Host", may host): `http://127.0.0.1:4410/login?next=%2Fgames%2Fmini-games%2Fauth%2Fwebsite&as=1001`;
- player ("Preview_Player"): the same with `as=1002`;
- tester: `as=1003`. A second member at the same time needs a second or private window.

Verified 2026-12-09.

### The host's admin rights (the preview's throwaway database only)

The preview's members are not admins. To open the admin app, make the host super admin in
`smg_preview` with the operator command `promote-super`, run against that database. A script is
needed, because the command reads the environment and dev.env's database is the owner's `smg`.
The script reads `DATABASE_URL` from `apps/server/dev.env` **without printing it**, sets its
path to `/smg_preview`, adds the website settings (`SMG_AUTH_MODE=website`, the base path, the
public URL `http://127.0.0.1:4410/games/mini-games/`, the trusted proxy 127.0.0.1, the local
website URL, and a fresh random `SMG_WEBSITE_SYNC_TOKEN` and `SMG_WEBSITE_PROXY_SECRET`), and runs
from `apps/server`:

```
node --env-file=dev.env --import=tsx src/cli.ts promote-super --name Preview_Host
```

- It answers "Preview_Host (website user id 1001) is now super admin". Sign in again (the
  host's address) and open `http://127.0.0.1:4410/games/mini-games/admin/#/live`.
- After every preview restart (the database is new), again. Rounds kept the script as
  `logs/r10-promote.mjs`.
- Verified 2026-12-09.

### Stop

Stop the background task. The kit's preview and the server are child processes that can
outlive it. Find what still holds 3965 and 4410 (`Get-NetTCPConnection -State Listen
-LocalPort 3965,4410`, then each `OwningProcess`'s command line through `Get-CimInstance
Win32_Process`, in a script file because a pipe is refused; rounds kept it as
`logs/portPidsOf.ps1`, which takes the ports as arguments: `& logs\portPidsOf.ps1 3965 4410`, and
prints nothing without them, so a restart met "address already in use", round 14). Stop only the two
whose command lines are `tools/previewWebsite.ts` and `src/main.ts`:

```
Stop-Process -Id <id1>,<id2> -Confirm:$false
```

**Where the preview's log is.** The task that started `pnpm preview:website` sends its output to the file
the command names (`logs/preview-*.log`); the server prints only its start lines there, no request lines. A
page error of the client (a crash, a script error, a rejected promise) is one `page error of the client` line
with the stack, address and build, written by `POST /dev/client-error` (O219); search the log for
`clientError`. The same record is in the browser console as `[page error] <kind>/<page|extension>`. Round 15
searched for this and found nothing, because nothing wrote it before O219.

A preview stopped with Ctrl+C drops `smg_preview` itself. One killed this way leaves it, and
the next start recreates it. Verified 2026-12-09.

Whole rows of a list on the preview (round 20): the kit's DELIVERY is not in the installed package; fetch it with
`gh api -H "Accept: application/vnd.github.raw" "repos/weudlll-cyber/seasonal-kit/contents/docs/DELIVERY.md?ref=<tag>" > logs/<file>.md`.
Quick-test result matches end with every player on 0 points, so the host is first and a pinned own row never shows; to see it,
move the own row down the list in the DOM (the pin follows `data-own-seen`, set by `useOwnPin`). Counting whole rows per
`.room-panel-body` and the "before" values with runtime CSS (`RULES`) both work through `logs/k60-look.mjs` (git-ignored).

## 3. Matches and the admin app on the preview

### Create a match (Quick Test)

`POST /games/mini-games/api/v1/dev/quicktest`, signed in (the host), with the session's CSRF
token. From a page of the preview, in the browser (Playwright `page.evaluate`):

```
const s = await (await fetch('/games/mini-games/api/v1/session')).json();
```

```
await fetch('/games/mini-games/api/v1/dev/quicktest', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': s.csrfToken }, body: JSON.stringify({ gameId: 'guess-the-number', bots: 30, seedText: 'look', lobby: true }) });
```

- `gameId`: `mind-games`, `guess-the-number`, `safecracker`, `bomb-defusal`, `seasonal-target`.
  `lobby: true` leaves the match open in "Before the round"; `lobby: false` starts a round.
  `botDelayS` slows the bots (seconds between tries). The answer's `matchCode` opens
  `http://127.0.0.1:4410/games/mini-games/#/match/<code>`.
- To end a round: the host menu (`host-menu`), then `end-round` in `host-console`. To end the
  match: `end-match`, then `end-match-yes`; the match summary shows.
- A started round runs until its end, also when nobody looks at it. Past
  `match.maxConcurrentRounds` running rounds the answer is 422 `SERVER_BUSY`: restart the preview
  (section 2; its database is replaced), or end the rounds first. About 45 pictures with rounds
  fit in one preview run.
- Touches: `smg_preview` only. Verified 2026-12-09.

### The admin app

`pnpm dev` serves it on 5411 (the owner's, not for checks). The preview serves it under
`/games/mini-games/admin/`, after the host's admin rights (above). The browser tests have their
own on 5741 (`e2e/admin.spec.ts`). Verified 2026-12-09 (preview).

## 4. On GitHub (tier 2 and the end checks)

### The draft PR's CI, waited for once

```
gh run list --branch feat/game-scenes --limit 3
```

```
gh run watch <run id> --exit-status --interval 60 > logs/ci.log 2>&1
```

- Run the watch in the background; you are told when it ends. The run is the pull request's
  (`CI`, `.github/workflows/ci.yml`). Exit code 0 means green.
- A red run: read only the failing part.

```
gh run view <run id> --log-failed > logs/ci-failed.log 2>&1
```

Then search `logs/ci-failed.log` for `Error`, `✘` or `failed`. Verified (rounds 9 and 10).

### The full sweep and a narrowed re-check

```
gh workflow run sweep.yml --ref feat/game-scenes
```

```
gh workflow run sweep.yml --ref feat/game-scenes -f checks=probe,floors
```

- The sweep is the nightly net on master, not the proof of a task (O230, section 8).
- The first is the full run. The second re-checks only what a
  fix can change: `checks` is a comma list of `probe`, `floors`, `axe`, `contrast`. The input
  `-f dpr=1.5` runs every window at the owner's pixel ratio (Windows at 150 %), where a layout's
  rounding differs.
- The owner's two 150 % windows, `1280 x 630` and `1279 x 663` (`OWNER_WINDOWS`,
  `e2e/sweepLooks.ts`), run only in the nightly sweep and in the one full sweep at the end of a
  large rebuild or a kit adoption (O223): since O230 no task ends with a sweep; one is started by
  hand only when the owner asks, with
  `gh workflow run sweep.yml --ref <branch> -f owner_windows=true -f dpr=1.5`. Without
  `owner_windows` (every other run by hand, every re-check) they are left out; no push or pull
  request runs the sweep at all. sk-compare keeps its four sizes (below).
  Verified 2026-12-10.
- Find the run with `gh run list --workflow sweep.yml --limit 3` and wait for it with
  `gh run watch` (as above). It takes 30–50 minutes.
- Findings: a red run's failing log lists each finding with its screen, size and check
  (`gh run view <id> --log-failed > logs/sweep.log 2>&1`, then search for the screen's name).
  The HTML report is the artifact `sweep-report`:
  `gh run download <id> -n sweep-report -D logs/sweep-<id>`.
- Never in full on the owner's machine. Verified (rounds 9 and 10).
- Reading many findings: each finding line has the form
  `<screen> <W>x<H> <font>px <theme>: <kind>: <what>`. Count by kind and size first; a kind with
  hundreds of lines is usually one cause. Search `logs/sweep.log` for one kind at a time (for
  example `: overlapping control:`), never read the whole log. Verified 2026-12-09.

### One sweep finding by hand on the preview

Reproduce a finding at its size against the running preview (section 2) with a throwaway
Playwright script under `logs/`: open the screen at the finding's window size, measure the
element's `getBoundingClientRect()` and its parents', and print them.

- The 32 px font is set the way the sweep sets it, by script:
  `document.documentElement.style.fontSize = '32px'` in `page.evaluate`. `page.addStyleTag` is
  refused by the page's Content Security Policy (`style-src 'self'`).
- The preview is website mode: its chat is the website's stand-in, with no `chat-input`. A finding
  in the game's own chat panel can only be reproduced by the sweep (standalone mode).
- There is no page zoom since O221: rects, `clientWidth` and CSS values are in the same px (the rule
  of rounds 11 to 14, to divide by `rect.width / el.offsetWidth`, is gone).
- Touches: the preview's database only (`smg_preview`). Time: 10–30 s a run. Verified 2026-12-09.
- To try a CSS change before a rebuild (a build is two minutes): in the page, find a same-origin
  sheet (`[...document.styleSheets].find(s => s.cssRules.length > 50)`) and call
  `sheet.insertRule('<rule> !important', sheet.cssRules.length)`; the CSP allows it where
  `addStyleTag` is refused. Measure a panel by `scrollHeight` against `clientHeight` (page px,
  both): a panel that shows its content whole has them equal. Verified 2026-12-09 (round 11).
- A grid row taller than its item (a stretched panel with empty space): hide a neighbour by a runtime
  rule (`display: none`) and read the row's size again; a spanning item's least height is shared equally
  over the auto rows it covers. Round 13 kept the script as `logs/r13-head.mjs` (rows, children, text
  sizes, `RULES` the runtime rules). Verified 2026-12-09.
- A result at a size, per game: fit and the docked lower panel's own row against the "More below" fade
  (the fade's height is the pseudo-element's `height`; since the page zoom is gone, O221, rects and
  `offsetHeight` are in the same px). Round 14 kept it
  as `logs/r14-look.mjs` (`result|mind|lobby`, games, sizes; `SHOT=1`, `RULES=`; `DPR=1.5` for the owner's screen; round 15 reads no zoom). The standings can be
  empty for a second after the result opens: wait 3 s. A rule that makes the lower panel's least height
  larger drops the fit to its floor and the grid overflows the window (tried, round 14). Verified 2026-12-09.
- Why a fitted screen scrolls (`data-sk-fit="scroll"`): the kit counts a fixed part's bottom plus the most
  any clipping or scrolling box inside it hides (`fitMeasure.js` `hidden`), so a growing list inside a
  fixed part never fits. Keep lists outside the marked parts and mark a hidden box the height of their
  least row as a part instead (`.room-result-floor`, O221). A grid whose rows are 'auto' shrinks a
  head whose 'min-height: 0' is explicit when a neighbouring row is fixed: give it 'min-height: auto'.
  `DPR=1.5 node logs/k60-look.mjs result <games> 1279x663,1280x630` prints `fit@s` or `scroll@s` per
  game; `logs/k60-struct.mjs <game> <size>` prints the grid's rows and children. Verified 2026-12-10.
- Seat names: a probe over `.smg-seat-name` (the rotated boxes' corners from `offsetWidth`,
  `offsetHeight`, the box's centre and the lean, then a separating-axis test between every two)
  finds names that overlap, leave the picture's frame (`.mg-scene`) or break inside a word
  (`Range.getClientRects()` lines). Rounds keep it as `logs/r11-seats.mjs`. Verified 2026-12-09.
- Looking at all the pictures of a shots branch: extract them with `git show
origin/shots/<night>:<file>` (in a node script) and lay four on a contact sheet by a page of
  `<img src="file:///…">` shot with Playwright (`logs/r11-sheets.mjs`); one sheet is one look.
  Verified 2026-12-09.

### Firefox and WebKit

`gh workflow run browsers.yml --ref <branch>`: nightly on master. Nobody waits for it, and its
failures go to OPEN's "Firefox/WebKit findings". Not yet verified by hand.

## 5. The before/after images (sk-compare, K140)

```
pnpm exec sk-compare --game mini-games --run "pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium compare.spec.ts" --capture e2e/compare.spec.ts,e2e/sweepScreens.ts,e2e/sweepLooks.ts,e2e/playwright.config.ts,e2e/play.ts
```

- When: once at the end of a big move and before a release (tier 4). It clones `origin/master`
  as the base, captures every sweep screen there and in the working tree (1920 × 950 and
  390 × 844, light), and writes the comparison to
  `C:\Users\weudl\SeasonalCompare\mini-games\<kit version>\index.md`, with the images.
- Touches: the browser tests' stack and `smg_test` (twice), a temporary clone. It takes
  30–60 minutes. Do not change the tree while it runs: its "new" capture reads the working tree.
- Since 2026-12-10 the capture also takes 1280 x 630 and 1279 x 663 (the owner's page); set the pixel
  ratio for both sides with `SK_SWEEP_DPR=1.5` in the environment (`e2e/play.ts` must then be in
  `--capture`, as above, or the base clone captures at 1).
- Its summary line says how many screens changed, stayed the same, or could not be compared.
- Keep the images until the merge; after it, run:

```
pnpm exec sk-compare --clean mini-games
```

- `--capture` copies the named files into master's clone: every file the capture imports that
  differs from master must be in the list (without `e2e/sweepLooks.ts` the old capture stops at
  "does not provide an export named 'ROWS'" and finds no tests).
- Verified 2026-12-09: 7 minutes a capture, about 20 minutes in all; summary "Changed screens: 74
  (not comparable: 14, unchanged: 0)".

## 6. Server integration tests and the website integration

```
pnpm exec vitest run --reporter=dot --project @smg/server test/websiteSignIn.integration.test.ts
```

- `apps/server/test/*.integration.test.ts`: each file starts its own PostgreSQL 17 in Docker
  (Testcontainers, `apps/server/test/harness.ts`) and removes it at its end. Docker Desktop must
  be running. The website integration: `websiteSignIn`, `websiteSessions`, `websiteFeed`,
  `websiteHealth`, `websiteIdle`, `websiteSecurity`, `handoff` and `superPromotion`. Run only
  the files the change touches; CI runs them all in `verify`.
- Time: 20–60 s a file (the container's start). Not yet verified in this form.

## 7. Ops and the installer

```
bash ops/test/kitops.test.sh
```

```
bash ops/test/release-image.test.sh
```

- Seconds each, nothing leaves the machine; CI runs both (job `ops`).
- The installer from a fresh Ubuntu, in privileged containers (Docker), by hand only:

```
bash ops/test/installer-test.sh website > logs/installer.log 2>&1
```

- The case is `standalone` (20–40 minutes), `nginx` or `caddy` (about 5 each), `website` (both)
  or `all`. A second argument names the git ref (the default is the current branch). Every
  container and work image is removed at its end. Read `logs/installer.log` from its first
  `FAIL` or `error`. A change that matters only on a server is rehearsed there with a fresh
  install (CLAUDE.md, "Where a check may look and write").
- The development drill: `bash ops/dev-drill.sh`, with the dev stack up (the owner's, by hand).
- Not yet verified in this round.

## 8. The played-through pictures: the proof of a screen (O230, O231)

After every change that can alter a screen, each game is played once through as host against 29
bots, at the owner's screen (1279x663, DPR 1.5) and at a phone (390x844). The pictures are the
proof; the layout sweep (section 4) is only the nightly net.

1. Start the preview on the tip to be proved (section 2); it serves a built bundle, so a changed
   file needs a stop and a new start. Wait until it answers.
2. Play through and take the pictures (about 5 minutes a game, Mind Games 6):

```
pnpm --filter @smg/server exec node --import=tsx ../../e2e/pictures/run.ts
```

Name games to redo only theirs: `… ../../e2e/pictures/run.ts mind-games seasonal-target`
(`guess-the-number`, `safecracker`, `bomb-defusal`, `seasonal-target`, `mind-games`). Send the
output to a file in `logs/` and run it in the background. 3. The pictures are in `reports/pictures/` (git-ignored), `<game>-<moment>-<desk|phone>.png`:
`1-lobby`, `2-round` (after 60 s of play, lists filled, the host's row pinned), `3-reveal`
(Mind Games), `4-result`, `5-next-round`. `reports/pictures/probe.txt` holds the kit probe at
each moment (cut, outside, overlaps, signOverlaps, signJumps, signWords). 4. Look at every picture and read probe.txt. Fix what they show (a cut text, an overlap, a part
outside its box), take only the affected games again (step 2), repeat until none is left. 5. Push them and delete the earlier ones (O231), from the final tip:

```
pnpm --filter @smg/server exec node --import=tsx ../../e2e/pictures/push.ts 2026-12-12-c
```

It builds an orphan commit of `reports/pictures/` (no checkout, no worktree), pushes it to
`shots/<night>`, deletes every other `shots/*` branch on origin and locally, the older images
under `reports/` and every sk-compare folder of Mini Games but the newest. The latest run's
pictures stay until the next run, so that Plan-Claude can read them. Verified 2026-12-12.

## 9. Where things are written down

- Rules: `CLAUDE.md`. Decisions: `docs/DECISIONS.md`. Open items: `docs/OPEN.md`, backlog
  `docs/BACKLOG.md`. Behaviour: `docs/spec/` (09 testing, 10 repository and ports). Operating a
  server: `docs/operator-guide.md`, `docs/GO-LIVE.md`, `docs/PROD-READINESS.md`. Each night's
  report: `docs/NIGHT-<date>-<name>.md`.
- The kit's handbook and its operations guide (the website-mode preview) are in the kit's
  repository, not here: read-only, never changed from this repository.

## 10. Taking a new kit version (K156)

The steps of a kit adoption, in the order they were run for v0.58.0 (2026-12-09). Read the kit's
CHANGELOG "Migration, per game" and `docs/ADOPTION.md` first; both are in the kit's repository, so read
them read-only through the API (a tag's file, saved under the git-ignored `logs/`):

```
gh api -H "Accept: application/vnd.github.raw" "repos/weudlll-cyber/seasonal-kit/contents/CHANGELOG.md?ref=v0.58.0" > logs/kit-changelog.md
```

```
gh api -H "Accept: application/vnd.github.raw" "repos/weudlll-cyber/seasonal-kit/contents/docs/ADOPTION.md?ref=v0.58.0" > logs/kit-adoption.md
```

- The tag's commit (for the pinned workflows in `.github/workflows/ci.yml` and `release.yml`): the tag
  is annotated, so read the tag object, then its commit:
  `gh api repos/weudlll-cyber/seasonal-kit/git/ref/tags/v0.58.0 --jq .object.sha`, then
  `gh api repos/weudlll-cyber/seasonal-kit/git/tags/<that sha> --jq .object.sha`. Pin the **commit** the
  second call gives: the tag object's sha from the first call is refused as a workflow ref (the run
  fails in 0 s with "workflow file issue"; v0.60.1, 2026-12-10).
- Replace the version in every `package.json` that names the kit (`grep -rn "seasonal-kit#" --include=package.json .`),
  and the tag and commit in the two workflow files, with one `sed -i` per group of files. Then:

```
pnpm install --no-frozen-lockfile > logs/install.log 2>&1
```

- It rewrites `pnpm-lock.yaml`; check the installed version in `node_modules/@seasonal/kit/package.json`.
  If the tag cannot be installed, keep the old version and report the exact error as a kit finding.
- Then the migration list: the CSS that multiplies `--fit` (`grep -rn "var(--fit" --include=*.css .`; a
  font size takes `--sk-fit-font-size-*`), the strip property (`--sk-dock-strip-height`), the local
  changes the kit now covers, and the probe's exemptions in `e2e/sweepLooks.ts`. Verified 2026-12-09.
- Two things the new kit's probe turned up (2026-12-09): a game's own `visually-hidden` rule that sizes the
  box in window px under a page zoom reads as cut text (the kit judges 1 page px: remove the rule), and the
  chat strip's least height is measured, not copied: the preview's chat is a stand-in without an input, so
  use a throw-away spec on the e2e stack (`pnpm e2e --reporter=line --project=chromium e2e/<spec>.ts`),
  which sets the root font to 32 px and steps `--sk-dock-strip-height` on `document.documentElement`,
  looking for the input and Send inside the strip and clear of the build badge. Delete the spec after.
- A sweep job that prints nothing for one game is a hang, not a finding: cut the spec's
  `test.setTimeout` to 7 minutes in a local copy (`SMG_SWEEP=1 pnpm e2e --reporter=line --project=chromium
e2e/sweep.spec.ts -g <game>`), read `test-results/<test>/error-context.md` for the page snapshot, and
  put the old timeout back. Free the ports of a stopped run first (`logs/portPidsOf.ps1 3740 5740 5741 5420`).
- One timing spec alone, as CI runs it (round 16): `pnpm e2e --project=chromium-timing --no-deps --reporter=line -g "journey 43" mindGamesPhone.spec.ts`; without `--no-deps` the project first runs every other browser project (the whole suite). A red CI job that is not the change: run the same job again on the older, green commit (`gh run rerun <run> --job <job id>`); the same failure there is the runner, not the code (journey 43, 2026-12-10). A job that failed in the browser install ("Installation process exited with code: 100") is re-run once with `gh run rerun <run> --failed`.
- Round 18 (2026-12-12): the kit's sign numbers (`signOverlaps`, `signJumps`, `signWords`) and the ResizeObserver loop notices of a screen come from `SIGN=1 node logs/k60-look.mjs <round|result|lobby> <games> <size>` (the kit's `probe` after the screen; `FRESH=1` opens the match at that size so the notices of the load count, `CLICK=focus-players` or `CLICK=chat-bar` opens a sheet; the notices are counted by an init script on `window` `error` events, checked with a deliberate loop). The kit's per-game list for a release is its `docs/DELIVERY.md`, the last section ("What a game changes"); read it with `gh api -H "Accept: application/vnd.github.raw" "repos/<kit>/contents/docs/DELIVERY.md?ref=<tag>" > logs/x.md`. A tag above the last one is awaited with `logs/waitKitNext.mjs` (every 10 minutes, 48 hours) and a blocking `logs/waitTagLog.mjs` on its log.
- Round 17 (2026-12-11): the kit's tag is awaited with a throw-away `logs/waitKitTag.mjs` (`git ls-remote --tags <kit url> <tag>` every 10 minutes, run in the background and waited for by its notification; it ends with the session, so start it again after a restart). The kit's release body is one line; its list for a game is the CHANGELOG's "Migration, per game" (the kit's `docs/` has no per-game list). `logs/k60-look.mjs` takes `EVAL=<path of a script>`, not source. A sweep's failed log is read with `gh run view <id> --log-failed > logs/x.log` and the Read tool (a pipe is blocked by the command guard); the lines that say "the sweep found N:" start each game's findings. The sweep's "(not visible)" suffix only says the element lies outside the window; the finding before it ("cut text") is the real one: measure the element's `scrollWidth` against its `clientWidth`.
