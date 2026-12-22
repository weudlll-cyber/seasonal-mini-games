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

**One journey of a timing project** (focus.spec.ts and the other timing specs):
`pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium-timing --no-deps focus.spec.ts --grep "journey 27"`.
Without `--no-deps` the whole Chromium suite runs first. `pnpm e2e ... -g` loses the filter, so call playwright directly.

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

### Whose server answers (before every measurement and played run)

The ports and the folder are the game's own, in the root `package.json` (kit K178, HANDBOOK "Ports and
folders of a game"): `"seasonalKit": { "game": "mini-games", "port": 4410, "folder":
"SeasonalPlay/mini-games" }`. The preview site listens on 4410, its server on 3965. Another checkout or
project on the same machine can hold them, and a measurement then runs against a foreign build.

- Every built page carries `<meta name="sk-build">` with the game and the commit (`buildStamp` in
  `apps/web/vite.config.ts`). `pnpm play` and `sk-compare` read it and stop, measuring nothing, where
  it is not this game at this checkout's head.
- Before a measurement by hand, read the same tag from `http://127.0.0.1:4410/games/mini-games/`, or
  the badge in the page's corner: it must name this checkout's head.
- Where it does not: stop your own preview (below) and start a new one. A server you did not start is
  never stopped or measured: wait until its ports are free. A second session of this game works in a
  clone with its own entry.
- The kit's tag holds no sign of a changed tree (the corner badge does, a `*`): see section 8.
- Verified 2026-12-14.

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
move the own row down the list in the DOM (the pin follows the kit's `data-sk-own-seen`). Counting whole rows per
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

**Not part of an order** (owner rule of 2026-12-16, O263, replacing O262): neither the sweep nor the
Firefox/WebKit run is started for an order; both run nightly, and what they find goes into the next
order. An order's checks: after each change the unit tests of the touched files and the changed part
on one screen in one window; once, at its end, the touched screens at 1280x630 and 1279x663 (DPR 1.5)
and 390x844 in Chromium, every picture looked at full size. A fault named at another size or browser
is checked once there, at the end. The commands below are for a run the owner asks for.

```
gh workflow run sweep.yml --ref feat/game-scenes
```

```
gh workflow run sweep.yml --ref feat/game-scenes -f checks=probe,floors
```

- The sweep is the nightly net on master, not the proof of a task (O233, section 8).
- The first is the full run. The second re-checks only what a
  fix can change: `checks` is a comma list of `probe`, `floors`, `axe`, `contrast`. The input
  `-f dpr=1.5` runs every window at the owner's pixel ratio (Windows at 150 %), where a layout's
  rounding differs.
- The owner's two 150 % windows, `1280 x 630` and `1279 x 663` (`OWNER_WINDOWS`,
  `e2e/sweepLooks.ts`), run only in the nightly sweep and in the one full sweep at the end of a
  large rebuild (O223; a kit adoption is none since O296): since O233 no task ends with a sweep; one is started by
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

`gh workflow run browsers.yml --ref <branch>` tests that branch (until 2026-12-16 it checked out
master whatever the ref); the night's run tests master. Its failures go to OPEN's "Firefox/WebKit
findings". The checkout step's `git log -1` in the log names the commit tested.

### Every button of every screen (after a kit change to the buttons)

Only as an order's one final test, in Chromium (O263). A temporary spec under `e2e/`, never committed, that walks the sweep's screen openers (`e2e/sweepScreens.ts`,
`sweepAdmin.ts`, `sweepMatches.ts`) at the three windows with `SK_SWEEP_DPR=1.5`, in the project
`chromium`. In each page it measures every button (a word on two lines, text outside the
button, an icon against its text) and crops each button row at full size; the crops are packed onto
sheets to look at. One run takes about 70 minutes. Verified 2026-12-16.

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
- What GitHub's runners pull comes through `mirror.gcr.io`, not Docker Hub (O266): an image in a
  workflow, the development compose file, a Dockerfile or a test is named
  `mirror.gcr.io/library/<name>` (or `mirror.gcr.io/<owner>/<name>`), with its digest. The files the
  server uses (`ops/compose.yml`, `ops/lib/backup.sh`) name `${IMAGE_REGISTRY:-docker.io}/…`; a
  workflow that uses them sets `IMAGE_REGISTRY: mirror.gcr.io` (ci.yml does). A CI job that fails
  with "429 Too Many Requests" from `auth.docker.io` pulled from Docker Hub: find that name.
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

## 8. A played match proves it (kit K171, O231, O233)

A change that can alter a screen is proven by one played demo match, watched all the way through and
looked at; the layout sweep (section 4) is only the nightly net. A change that cannot alter a screen
needs no match; the report says why.

1. Stop a running preview (section 2): the run starts its own, on a fresh `smg_preview`, and stops
   when ports 4410 and 3965 are taken. Docker Desktop must be running.

- **A played run counts only from a clean, committed and pushed tree.** Check it twice: `git status
--short` prints nothing before the run starts, and the build badge in the pictures' corner shows the
  tip with no `*`. A run whose pictures show a `*` is thrown away.

2. Play, in the background (about 20 minutes, Mind Games the longest):

```
pnpm play > logs/play.log 2>&1
```

One game or a few: set `SMG_PLAY_GAMES` (comma separated: `guess-the-number`, `safecracker`,
`bomb-defusal`, `seasonal-target`, `mind-games`) in the environment first. `SK_PLAY_SET=night` takes
the night's 13 windows.

- It stops before the first game with "the preview's server did not answer on 3965": start it again.
  Seen once (2026-12-14); the preview then started alone on the same tree. Cause not found.
- Until the push writes them out, the pictures are inside each game's `index.html` as data. To look
  at one finding's picture earlier, take that `<article>`'s image out with a short script; the file is
  about 90 MB, so do not open it as text.

3. The pages are in this checkout's own folder, named by the checkout and the branch
   (`e2e/play/folder.ts`): the folder of package.json's `"seasonalKit"` entry,
   `C:\Users\<you>\SeasonalPlay\mini-games\` here (kit K178);
   `SK_PLAY_OUT` names another. `index.html` links one page a game,
   `summary.md` holds the findings, `<game>/findings.json` the same for a script. A game's page shows
   the findings, then every phase's pictures by role and window.
4. Look at every picture at full size and read the summary. Fix what they show at its cause, play
   the affected games again, repeat.
5. The comparison with the previous run (O237) is sk-play's own (kit v0.63.0): each game keeps its
   last run of each branch in `<game>/history/<branch>.json`, writes `<game>/compare.md` (the counts
   by kind, then NEW, GONE and STAYED with phase, role, window and match time) and, once all its
   reports are written, fails on a NEW finding; `pnpm play` then ends red and says which games.

- A new play folder has no history, so its first run compares nothing. The history of a pushed run
  is on its shots branch (`<game>/history/`): copy it into the play folder before the run.
- A branch with no history of its own compares against nothing. Seed it before the run: copy a game's
  newest `history/*.json` to `history/<branch, "/" as "_">.json` (`fix/kit-0665` is `fix_kit-0665.json`).
  The compare then reads against that older run (2026-12-15 on 2026-12-22): its NEW and GONE pairs are
  mostly a renamed selector (`div.room-panel-body.sk-scroll-box` became `div.sk-scroll-box.room-panel-body`)
  and other capture moments, so read the kinds (cut, overlap, sign, fitScrolls, coveredParts), not the count.
- Looking at a run's pictures before the push: they are inside each game's `index.html` as base64
  (`<h2>phase</h2><h3>role</h3>` then `<figure><figcaption>window · change|end · time</figcaption><img src>`);
  a throwaway script that matches that markup and writes the JPEGs out is enough (about 130 pictures a
  game for host and player). The finding pictures are already files in `<game>/compare/`.
- A fix in a shared part (`apps/web`, `packages/ui`, a part more than one game draws) replays every
  game that draws it: for the result or the waiting area that is all five. Say in the report which
  games were replayed and why.
- A game replayed alone is compared with its own last run; say in the report which commit each game
  played. A run replaces the history at once, so keep the `compare.md` of the run you report.
- Every NEW finding: name the commit and the line that caused it (`git log -p <earlier>..<sha> --
<file>`), and rework that change so that the old and the new fault are both fixed. No second patch
  on top. Then play the affected games again.
- Faults seen only in the pictures are listed in the night sheet (game, window, role, match time,
  what) and compared with the earlier list by eye.

6. Push the pictures and delete the earlier ones (O231), from the final tip:

```
pnpm --filter @smg/server exec node --import=tsx ../../e2e/play/push.ts 2026-12-13
```

It writes each picture of the pages to a file, builds an orphan commit of them with the summaries,
the findings, the comparisons, the histories and `play-through.txt` (no checkout, no worktree), pushes it to `shots/<night>`, deletes every other `shots/*` branch on
origin and locally, the older images under `reports/` and every sk-compare folder of Mini Games but
the newest.

By hand, the same match: in the preview (section 2) sign in as the host (`as=1001`), "Quick Test",
choose a game, "Start the demo match", then "Start round" in the host menu.

The nightly run on GitHub: `.github/workflows/play.yml` (01:07 UTC, four parts, artifacts for one
day); by hand `gh workflow run play.yml --ref <branch>`. It reports and never fails for a finding.

A nightly run (`SK_PLAY_SET=night`) plays the day's case: the demo match's hard data with the seed `night-<date>`, printed in the log (O277). `SMG_PLAY_SEED=<seed> pnpm play` replays it; a case that finds a fault goes into the fixed data.

## 9. The nightly runs and the start of every order (owner rule of 2026-12-15, O257)

The nightly workflows, all on master, all with the kit version master uses: `play.yml` (Played match,
01:07 UTC), `browsers.yml` (Firefox and WebKit, 02:30), `sweep.yml` (03:30), `knip.yml` (03:47),
`ci.yml` (whole: verify, audit, gitleaks, the Chromium suite, the kit's scan, the image; 04:17) and
`codeql.yml` (04:23). A change of kit version moves every workflow that names one
(`weudlll-cyber/seasonal-kit/.github/workflows/<file>@<commit> # <tag>`) in the same change; Renovate
keeps them and the package in one group.

Every order starts with the last night's results, one command per workflow, before any other work:

`gh run list --workflow <file> --branch master --limit 3`

Anything red, or a finding a run lists (`gh run view <id> --log-failed > logs/<name>.log`, read the
failing part only), goes on the order's fault list and is fixed under the working routine. A run that
could not run at all (install, timeout, runner) is an obstacle and is removed. A workflow with no run at
all is looked at too (`gh run list --workflow <file>`; by hand `gh workflow run <file> --ref <branch>`).

## 10. Review pictures for the kit (owner rule of 2026-12-18, O296)

From kit v0.66.5 on, the kit checks every release in its users: it clones this repository on the working
branch named below into its own scratch folder, puts the new kit build in, and produces the pictures of
the screens that use a changed kit part at the owner's three windows. It never writes to this repository.
The kit's DELIVERY section then reports `checked in mini-games at <branch> <commit>: screens ..., no fault`
or gives a note.

**Current working branch: `fix/kit-0665`**

Whenever a task opens a working branch, the same task changes this line to the branch's name in its
first commit, and changes it back to `master` in its last commit, the one that is merged (CLAUDE.md,
"How we check").

### The command

In a fresh clone of that branch, with Docker running (the development PostgreSQL) and a free port:

```
pnpm review:pictures --out <folder> --port <free port> [--kit <tarball or folder>] [--screens <names|all>] [--windows <WxH[@dpr],...>] [--names long|short]
```

- `--kit`: a packed kit (`.tgz`, `file:`) or a built kit folder (`link:`) instead of the version in
  package.json. The clone's `pnpm-workspace.yaml` gets one `overrides` line for it (the way pnpm replaces a
  dependency; this repository has no local-kit link of its own, and the kit's `play.yml` calls this
  repository's `pnpm play` with the version in package.json). Without it the lockfile's kit is used.
- `--port`: the preview's site port; the next one is the game's server. The owner's preview (4410, 3965) is
  never used.
- `--screens`: names from the list below, comma separated; default `all`. An unknown name stops the run and
  prints the names.
- `--windows`: default `1280x630@1.5,1279x663@1.5,390x844` (the owner's three; a width and height, and
  a pixel ratio, 1 where none is given).
- `--names`: `long` (default) gives the 29 bots the demo button's long names; `short` the Quick Test's `bot-01` to
  `bot-29`.
- Output: `<screen>-<window>.png` in `--out`, for example `seasonal-target-result-1279x663@1.5.png`, and
  `measures.json` beside them: per picture the screen's fit scale (`scale`:
  `data-sk-fit-scale` on `[data-testid="result"]`, or on the first fitted root where a screen has no result, the
  round) and every fitted root of the page in `fits` (`null` and an empty list where nothing is fitted: the
  waiting area, the closed match); a phone's result is not fitted and the attribute is of no use there), the docked
  chat dock's height (`[data-testid="chat-dock"]`, `getBoundingClientRect().height`, CSS px), the kit's tokens
  `--sk-dock-strip-height` and `--sk-dock-need` and the height of each stand-in frame (`e2e/review/measure.ts`).
  Read the numbers from this file, not off a picture (a picture at 1.5 shows 1.5 times the CSS px).
- The run prints the preview's log, and the preview's scheduler complains once the run's teardown has dropped
  its database; that is the end of the run, not a fault. Send the output to a file in `logs/`. The command ends
  only when the run's two ports are quiet again, so a second run may follow at once. The run's pages go to its own
  `--port` (never to the owner's 4410): the build badge in a picture names the commit the clone is on, which is
  how a picture is told from one of another preview. Before its first sign-in or picture the spec reads the
  page's `<meta name="sk-build">` on that port with the kit's `checkServerBuild` (the check `pnpm play` and
  `sk-compare` use, "Whose server answers", §2) and stops, printing what the port serves and what was expected
  (`mini-games` at the clone's HEAD), where it is another game or commit: another server on the port, or an
  older build. The spec also refuses to start without `SMG_PREVIEW_PORT`, so it never falls back to 4410
  (`e2e/play/stage.ts` keeps that fallback for `pnpm play`). `checkServerBuild` and `headCommit` come from
  `@seasonal/kit/testing` (exported since kit v0.66.8).
- A round that a bot ended before it was seen open (Bomb Defusal, whose first success ends it) stops a run that
  asks for that game's `round` screen; for its other screens the run goes on, says so, and the player has no
  row of their own in the result.

What it does, in order: `pnpm install` (frozen lockfile; with `--kit` not frozen, scripts off), Chromium,
then `e2e/review.config.ts` (a Playwright run of `e2e/review.spec.ts`): `pnpm preview:website` builds both
clients and starts the game in website mode (the docked chat strip is the preview's stand-in) with the kit's
preview of the website on the port, on the throwaway database `smg_review` (recreated fresh, dropped at the
end, like `smg_e2e_website`). For each game with a screen asked for, the Quick Test makes one match with 29
bots on seed "look" (the sweep's quiet bots, `quickBody` in `e2e/sweepMatches.ts`) and the host's own buttons
move it: the waiting area, then start-round, the player's first guess, end-round and the match's close. No match
is played; a game takes under a minute. It reads and writes no `.env` file (the preview reads the tracked
`apps/server/dev.env`), never touches the development database `smg` or the owner's `smg_preview`, and
stops what it started (the preview, and the database dropped again by the run's teardown).

### The screens

Per game `<game>` in `guess-the-number`, `safecracker`, `bomb-defusal`, `seasonal-target`, `mind-games`
(the sweep's own names, `e2e/sweepScreens.ts`, where they exist):

| Name                      | State                                                                       | Role      |
| ------------------------- | --------------------------------------------------------------------------- | --------- |
| `<game>-waiting`          | the waiting area (the sweep's "waiting")                                    | host      |
| `<game>-round`            | the running round, the player's first guess made (the sweep's round)        | player    |
| `<game>-result`           | the result, with its "Next round" panel (waiting for the host)              | player    |
| `<game>-result-spectator` | the same result, no row of one's own                                        | spectator |
| `<game>-next-round`       | the same result as the host sees it: the "Next round" panel with its button | host      |
| `<game>-match-over`       | the closed match's summary (the sweep's "match over")                       | player    |

That is 30 names, `guess-the-number-waiting` to `mind-games-match-over`; 29 of them are made (`all` leaves out
`bomb-defusal-round`, and asking for it by name stops the run with its reason). The windows and the 29 bots are
the fixed hardest states agreed on 2026-12-17 (O277).

**Not producible (left out):** `bomb-defusal-round` (with 29 bots a first success ends the round within 1.5 s of
its opening, `apps/server/src/dev/bots.ts:30-31`, before any page is on it; its result screens are made, without
the player's own row), the second round running after "start next round", Mind Games' pause between
rounds (a series' clock) and the start card's countdown: each needs the clock or a second round to run, and
no fast fixed setup reaches them (the sweep's `card` waits up to 30 s). A kit change that touches only those
is looked at by the sweep or the played match, not by this command.

**Reading the kit's own measure for a screen held at its floor** (found 2026-12-22, Mind Games' result): a fit
scale at 0.6 says nothing about what holds it. Bundle the kit's reading with `node
node_modules/.pnpm/esbuild@<version>/node_modules/esbuild/bin/esbuild node_modules/@seasonal/kit/dist/fitMeasure.js
--bundle --format=iife --global-name=KitFit --outfile=logs/kitfit.js`, open the review pages with
`bypassCSP: true` (the page's CSP blocks an injected script otherwise), `addScriptTag({ path })` it, and call
`KitFit.measure(root, box)` after setting `--fit` on the root: it returns `used` and `room`, the numbers the
search compares. Read it with the floor mark on and off (`removeAttribute('data-sk-fit-floor')`): the search
reads every scale without the mark. Both edits (CSP, injected script) are throwaway and never committed.

The bots carry the demo button's long names by default (`--names long`: the Quick Test body's `demo: true`,
the server's `DEMO_NAMES`, up to 24 characters, the hardest case for K177); `--names short` keeps the Quick Test's
`bot-01` names.

Verified 2026-12-18 (O296), from a fresh clone with the installed kit v0.66.4 packed as a tarball:
`seasonal-target-result` and `guess-the-number-round` at `1279x663@1.5`, port 4520, both with the docked
chat strip; the run stopped everything it started and left its ports free.
