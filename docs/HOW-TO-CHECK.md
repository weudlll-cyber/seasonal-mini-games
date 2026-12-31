# How to check

Commands only. When a check is needed, and the rules around it, are in CLAUDE.md and the kit HANDBOOK. One command per line (the command guard refuses `&&`, `;`, `|` and several command lines, except for read-only commands). Long output goes to the git-ignored `logs/` folder; read only the failing part. A run that had to search, guess or retry writes the working way in here, in the same commit. The earlier, longer sheet: [archive/HOW-TO-CHECK-2026-12-22.md](archive/HOW-TO-CHECK-2026-12-22.md).

| What                       | Ports                                                | Database                                                |
| -------------------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| `pnpm dev` (the owner's)   | server 3910, client 5410, admin 5411                 | `smg` (development PostgreSQL on 5510): never for tests |
| Browser tests (Playwright) | server 3740, client 5740, admin 5741, host page 5420 | `smg_test`, fresh, dropped at the run's end             |
| Website journey (36)       | its own                                              | `smg_e2e_website`, dropped at the end                   |
| Website-mode preview       | server 3965, preview site 4410                       | `smg_preview`, recreated at each start                  |
| Review pictures            | `SMG_PREVIEW_PORT` (below)                           | `smg_review_<port>`, dropped at the end                 |
| Server integration tests   | none                                                 | one Testcontainers PostgreSQL per test file             |

## Locally, after a change

Unit tests of one project or file (project names are the package names: `@smg/web`, `@smg/ui`, `@smg/admin`, `@smg/game-sdk`, `@smg/guess-engine`, `@smg/domain`, `@smg/application`, `@smg/contracts`, `@smg-game/<game>`, `@smg/server`):

```
pnpm exec vitest run --reporter=dot --project @smg-game/seasonal-target
```

```
pnpm exec vitest run --reporter=dot apps/web/src/round/closest.test.tsx
```

Typecheck (the filter is the touched package; the e2e folder: `pnpm exec tsc --noEmit -p e2e/tsconfig.json`):

```
pnpm --filter @smg/web typecheck
```

Lint and format of the touched files (the pre-commit hook formats staged files and runs gitleaks):

```
pnpm exec eslint apps/web/src/round/ResultStage.tsx
```

```
pnpm exec prettier --check apps/web/src/round/roomResult.css
```

Dependency audit, before a task's first push and after a red `security` job:

```
pnpm audit --audit-level high
```

One browser spec in one browser (starts its own stack on `smg_test`; a taken port stops the run; traces: `pnpm exec playwright show-trace test-results/<folder>/trace.zip`):

```
pnpm e2e --reporter=dot --project=chromium results.spec.ts
```

One journey to reproduce a CI failure (`-g` takes part of the title; a timing spec runs through playwright directly, with `--no-deps`):

```
pnpm e2e --reporter=line --project=chromium results.spec.ts -g "closest to winning"
```

```
pnpm exec playwright test -c e2e/playwright.config.ts --project=chromium-timing --no-deps focus.spec.ts --grep "journey 27"
```

Server integration tests (Testcontainers, Docker needed): `pnpm exec vitest run --reporter=dot --project @smg/server test/<file>.integration.test.ts`.

## The local website-mode preview

```
pnpm preview:website > logs/preview.log 2>&1
```

Run it in the background. It recreates `smg_preview`, builds the player client and the admin app, starts the server on 127.0.0.1:3965 and the kit's stand-in website on 127.0.0.1:4410, and answers when `http://127.0.0.1:4410/games/mini-games/api/v1/session` does (about a minute). Poll that address, not the log. After every start sign in once before the first Quick Test call. It serves a build: after a code change stop it and start it again. The build badge shows `Mini Games · <commit> · <date>`, with `*` after the commit when the tree was not clean; restart from a clean tree when the badge must show the tip. Stop it only by the task or process id you started. Before a measurement, check that your server answers on the port you expect (a second preview of another clone answers on the same ports).

## On GitHub

The draft PR's CI, waited for once (output to a file):

```
gh run watch <run id> --exit-status --interval 60 > logs/ci.log 2>&1
```

```
gh pr checks <number>
```

The nightly workflows of master, one command each (`ci.yml`, `sweep.yml`, `browsers.yml`, `quality-stock.yml`, `static-analysis.yml`, `play.yml`, `codeql.yml`):

```
gh run list --workflow sweep.yml --branch master --limit 3
```

The sweep on a branch, by hand (never in full on this machine): `gh workflow run sweep.yml --ref <branch>`, then `gh run watch`. Firefox and WebKit: `browsers.yml`, nightly, nobody waits for them.

## A played match

Where the change can have altered what a match shows (O304): `pnpm play` (every game, lobby to result, as host, player, player out and spectator, at the owner's three windows). Its details and the comparison with the previous run: archive sheet §8. `SMG_PLAY_GAMES=bomb-defusal,mind-games` plays only those, `SK_PLAY_OUT=<folder>` writes the report there. `SMG_PLAY_MODE=standalone` plays without the website: the browser tests' own server (3740, `smg_test`, dropped at the end) behind the player client on the game's fixed port 4410 (the only one sk-play measures), the members signed in as the development accounts host, player-1, player-2 (the one who leaves) and player-3 (the spectator); without it the run starts the preview on 3965/4410.

## The screen bench

A round screen drawn from a recording, without a server, a database or bots (kit K308, K319). The played match records: `e2e/play/screens.ts` hands the kit's recorder the page's own reading of its round screen (`window.__game.read('round')` and `names()`, `apps/web/src/bench/benchProbe.ts`; development builds and the preview's build only), and every run leaves `recordings/round@<window>-<hash>.json` in its folder beside the pictures, the players as "Player N". A recording worth keeping is copied to `apps/web/src/bench/recordings/`; `#/bench/<name>` draws it (`BenchPage.tsx`: the page's own frame, `DockedMatch` around `RoundScreen`, without the chat and without the host's console, which are the page's and not the screen's; a running round only, the result lies inside the match page). `e2e/bench.spec.ts` is the proof: Safecracker and Seasonal Target at 1280 x 630 at 1.5 and 412 x 915 at 2.625, the live page's frame and the bench's frame of the same reading are the same bytes (a picture that differs is kept in `reports/bench/`). `recordings.test.ts` fails when a recording is no longer one of the server's views (`RoundStateView`, `MatchStandingView`, the feed): add its line there with each new recording. Locally: `pnpm exec playwright test -c e2e/playwright.config.ts bench.spec.ts --project=chromium`.

## Review pictures for the kit

From kit v0.66.5 on, the kit checks every release in its users: it clones this repository on the working
branch named below into its own scratch folder, puts the new kit build in, and produces the pictures of
the screens that use a changed kit part at the owner's three windows. It never writes to this repository.
The kit's DELIVERY section then reports `checked in mini-games at <branch> <commit>: screens ..., no fault`
or gives a note.

**Current working branch: `master`**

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
- A round that a bot ended before it was seen open, or that ended before its pictures, stops the run (a round
  picture is never a copy of the result). Bomb Defusal, whose first success ends a round, has a seed of its own
  (`SEEDS` in `e2e/review.spec.ts`): with "look" and the long names a bot's first cut is the code. The player's
  first guess goes out from a page already open, so the round is pictured seconds after it opens, long before
  the bots guess again (120 s, `botDelayS`).

What it does, in order: `pnpm install` (frozen lockfile; with `--kit` not frozen, scripts off), Chromium,
then `e2e/review.config.ts` (a Playwright run of `e2e/review.spec.ts`): `pnpm preview:website` builds both
clients and starts the game in website mode (the docked chat strip is the preview's stand-in) with the kit's
preview of the website on the port, on the throwaway database `smg_review_<port>` (one per port, recreated fresh, dropped at the
end, like `smg_e2e_website`; so two runs back to back or on two ports never meet). For each game with a screen asked for, the Quick Test makes one match with 29
bots on seed "look" (Bomb Defusal its own; the sweep's quiet bots, `quickBody` in `e2e/sweepMatches.ts`) and the host's own buttons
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

and, for `safecracker` and `seasonal-target`, `<game>-round-idle` (the running round once the player's "N s left
for your next guess" shows). That is 32 names, `guess-the-number-waiting` to `mind-games-match-over`, and `all`
makes every one. The windows and the 29 bots are the fixed hardest states agreed on 2026-12-17 (O277).

**Not producible (left out):** the second round running after "start next round", Mind Games' pause between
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
