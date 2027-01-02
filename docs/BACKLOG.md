# Backlog

The one open list. Closed items, old night sheets and earlier versions of this list are in [archive/](archive/) (the last full lists: [BACKLOG-2026-12-22.md](archive/BACKLOG-2026-12-22.md), [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md)). Decisions: [DECISIONS.md](DECISIONS.md).

## Kit v0.67 adopted (DECISIONS O301, O308): what is left

- Mind Games' round log column is outside the fitted root (`round-column` is a sibling of the stage in `RoundBody.tsx`); moving it inside means the stage box and the column share one fitted parent. The half-cut row after "Joining this round has closed" is the kit's (v0.67.0 lists end in a half row under the sign by decision K213), so it is no longer a fault.
- Own measuring the kit does not cover (checked against DELIVERY "v0.67.0" and the kit's hooks): `packages/ui/src/scene/useBox.ts` (the cheering row's width; the kit's `useDrawingBox` needs a height the caller sets), `games/seasonal-target/web/measure.ts` (`useTileSize`; as high as its tiles), `apps/web/src/round/useComposition.ts` (reads the kit's scale, places a part over the picture's edge), `games/mind-games/web/FlightBand.tsx` (reads where elements stand), `e2e/review/measure.ts` (the kit has no per-picture measure). The `min-height: 0` lines and the kit-class selectors stay: removed in three batches on 2026-12-23 (the desktop rules of `apps/web/src/match/*.css`; the same without `docked.css` and `match.css`; the games' and `@smg/ui`'s), the pictures got worse each time (every result page lost its height chain and fitted at 1.5; the waiting room's "More below" sign took the whole room's width; Mind Games' pre-picks box lost its sign and cut "Round 4"), so all three were reverted. They are our own flex and grid chains, not something the kit covers.

## Kit wishes for v0.70.0 (owner, 2026-12-31): each place stays ours until the kit has it

- `ConfirmButton` takes a reason field and a second step (the label of the way back came with round 3, `keepLabel`, K333; `EndMatch` uses it with "Cancel"): until then the admin `ConfirmDialog` and its `useConfirm` (reason, typed name), the chat's `ModActions` and `DeleteAccount` stay ours.
- `data-testid`, `className` and `title` on the blocks (`ActionButton`, `ConfirmButton`, `ActionMessage`, `LoadState`): until then the tests choose by role and name, the series' buttons and the host menu's "Create round" stay plain `sk-btn`.
- `FieldMessage` without announcing: the web `Labelled` field line (`components/fields.tsx`) stays ours, it must not announce while a number is typed.
- Retry on `useApiGet`: the boards (`boards/*`) keep their `ActionMessage` with a button.
- `LoadState` with its own sentence: the old loading sentences return then ("Loading the match…", "Loading the round…", "Loading the chat…", "Loading the boards…", the admin's "Loading the history…" and the rest); until then "Loading…" (owner, 2026-12-31).

## Seen at the owner's windows, not closed

- Mind Games, 390 x 844: a season icon in flight lies over a count for a moment (`coveredParts`).
- Mind Games, 1280 x 630: the rotated seat names at the foot of the ring cross with 31 seats (the ring's design).
- Mind Games, feed note "All N players are in" and whether a switch's coin should leave its card.
- Load check beyond two games: `load/` plays Guess The Number (`guessStorm.mjs`) and Mind Games (`mindStorm.mjs`) only; Safecracker, Bomb Defusal and Seasonal Target have no storm driver, so the owner's "30 and more players, a guess confirmed within 5 s" (2026-11-20) is not measured for them. A GitHub run needs, per game, a driver beside `guessStorm.mjs` (the game's round settings in `load/scenarios.mjs`, its guess value in `load/stormWorker.mjs`) and a step in `.github/workflows/load.yml`. Also not recorded by any run: the delay from a round's end to the result on the pages (the played match measures it with five bots) and the server's database pool waits (`db/pool.ts` has no metric). The workflow takes the players of the plain and Mind Games runs as an input (`players`).
- Accepted, the kit's fallback (2026-12-30): at 1024 x 600 @1.5 four game screens scroll at the fit's floor, scale 0.6, and the kit's `fitScrolls` probe (K168) reports them: Bomb Defusal's round for the host (`div.round-stage`, 0.6); Bomb Defusal's room result with "Fairness proof" opened (`RoomResult.tsx:171`, 0.65 closed, 0.6 opened); Seasonal Target's room result with the proof opened (same line, 0.93 closed, 0.6 opened); Mind Games' own result (`ResultScreen.tsx:69`; 0.6 and scrolling in the picture run's match, 0.7 without scrolling in a second one, the night run's had two winning seasons). Opening the proof changes the `open` attribute, which the kit's fit does not observe (`dist/fit.js:62-64`: child list and text only), so the scale stays until another change asks for a fit; the screen scrolls either way, the proof does not fit at 0.6.
- Screen bench, what is left (HOW-TO-CHECK "The screen bench", `docs/notes/bench-open.md`): the bench draws a running round, the match page's waiting page, results, pause and match summary, the lobby, the start page and the account page (each in the shell's frame, without the chat and the host console); byte-equal against the live page at 1280x630@1.5 and 412x915@2.625 for the rounds of Safecracker and Seasonal Target, Guess The Number's waiting page, room result and match summary, the lobby, the start page and the account page. Left: Mind Games' pause (the live page draws the result in a larger type than the bench, cause open, `bench-open.md`); the proofs of the other games' results and waiting pages; the admin pages (another app, not started); four recordings of the match page's screens from a played match are checked in (Guess The Number's waiting page, room result and match summary, Mind Games' pause); the screens `result`, `result-own`, `lobby`, `start` and `account` have none from a played match yet (the demo script does not visit them), so the baseline pictures (`pictures.yml`) lack them; the shape check covers `RoundStateView`, the standings and the feed, not each game's own view (`state.game` is `unknown`); the `sweep` use of the bench is not built.
- Code-quality gates, the rest (kit K300, K344): the four gates knip, jscpd, depcruise and stylelint run as pull-request jobs (`ci.yml`, job `gate`). sonarjs stays out, a kit finding to report: with the v0.70.0 re-pin it ran out of the 4 GB heap twice (CI 53162657122 after 2 min 53 s, with our wider files pattern; CI 53190701625, job "gate sonarjs", 2027-01-01, after 2 min 9 s, with the kit's own default pattern `apps/**/src/**`, `packages/**/src/**`, `scripts/**/*.mjs`, `tools/**/*.mjs`, no `games/**` block): "FATAL ERROR: Ineffective mark-compacts near heap limit", heap 4036 MB at 100 s, Node 22.24.0 on the runner, limit 20 min not reached. The kit says K344 is fixed and its own run takes 1m37s; ours does not, so the pattern is not the cause. It comes back when the kit's run fits this repository's size. Left out: the nightly stock (`sk-gate stock` runs all five; the stock also needs the default branch to be started by hand). The nightly knip and jscpd reports the gates replaced are gone meanwhile.
- Seasonal Target, steps and "(you)" move to a second line in the own row of Match standings (O214 N4, O246): the own row is 53.9 px against 31.6 px at 390 x 844. By design; the demo gives every member 3 steps.
- Scene ranking, phone 412 x 915 at DPR 2.625, root font 16 px: at the held own row's bottom-left corner the ink of the row that scrolls under it shows outside the row's 14 px radius, because the kit's plate is the row's own shadow of 4 px (`scroll-box.css:234-238`) and the corner's cutout is 5.8 px deep; clean at 32 px. Kit finding, nothing worked around (picture `reports/kit-corners/font16-bottomleft-x8.png`).

## Expected, not owner questions

- The phone result scrolls with the held own row at the page edge (K261, kit rule).
- The grey band above a held own row (kit `scroll-box.css:261-275`) shows while a row is partly hidden under it; with the row at its own place at the list end it is 0. Kit design.
- Seasonal Target's phone hint fills the first screen at the 32 px root font (large text on a phone; the page scrolls).
- Mind Games' result at 1024 x 600 scrolls 5.6 px over at the 0.6 floor with the held own row (K261): the kit's designed fallback, the screen scrolls as a whole there. 1024 x 600 is not an owner window and the result is not the game screen. Nothing changed.
- Decided by the planner: `scrollbar-gutter: stable` (`shell.css:18-22`) stays, so a page does not jump when its scrollbar comes and goes.
- Decided by the planner: the Mind Games Log button stays where O97 declares it.

## Nightly findings

- Browsers #49 (run 51710525215, 2026-12-25), one failure, STAYED from #48: Firefox journey 38 (`e2e/mindGames.spec.ts:229`, step `firefox-timing`), `bandClear` at the phone size after the resize (line 277; the same check at 1280 x 720, line 269, passes): "the flight band covers nothing" got four `mg-choice`, the same four on both nights, so not a flake. The workflow kept no trace, so the cause is open between a test that reads before the scene has changed to `phone` in Firefox (c) and the kit's scene marks (b); the trace fix is branch ci/browsers-keep-traces (each step writes to its own folder under test-results); two manual runs on it, 51798032822 and 51803745991 (2026-12-25), were both green, so journey 38 passed and no trace exists yet: class still open, to decide read the trace of the next failing night (test-results/firefox-timing in the artifact). GONE: WebKit journey 22 (`e2e/target.spec.ts:177`, green in #48 and #49) and Firefox journey 9 (the axe crash). Noise, no failure: `scheduler tick failed: database "smg_test" does not exist` in the log.
- Sweep #130 (run 51717593593, 2026-12-25), red since 2026-12-18; the same five games fail as in #129 (51501105757), 129 vs 130 findings: Guess The Number 9/11, Safecracker 47/47, Bomb Defusal 38/39, Seasonal Target 9/9, Mind Games 25/23. Two findings are in the owner's phone window 390 x 844 (Guess The Number [cooldown] svg.round-ring-check under the sign, class d; Mind Games li.sk-phase over the info line, closed since the fix of the phone stage), and both must be closed before the owner's test. The owner's windows are 1280 x 630 and 1279 x 663 at DPR 1.5 and 390 x 844 (DECISIONS O248). By class:
  - d (list and fit behaviour the kit's rebuild replaces, O319; every one is a part "under the sign" of a `sk-scroll-box`, a fitted screen that scrolls, or "too few in sight"), STAYED: Guess The Number `[cooldown] svg.round-ring-check` under the sign at 1280 x 720, 390 x 844, 1280 x 759 (32 px); Safecracker `li.sc-ring-digit` under the sign (about 43 rows, 5 windows at 32 px) and `round-ring-check` at 900 x 901; Bomb Defusal `svg.bd-svg`, `span.bd-art-timer`, `span.bd-art-name`, `span.bd-colon` and `round-ring-check` under the sign; Seasonal Target `span.smg-mark-tag` under the sign (1024 x 600 to 1279 x 663), "fitted screen scrolls" and "too few in sight (O209)" at 1024 x 600 16 px; Mind Games `label.mg-hide` and its input under the sign (1920 x 950 and, new places, 1280 x 720 and 1024 x 600 at 16 px). NEW: Guess The Number result `svg.smg-fig-crown` (row 1 of `room-panel-body`) under the sign at 1920 x 950 32 px and 1024 x 600 16 px, the same mechanism, its row now is the first. GONE: Mind Games waiting room "the sign's words outside their strip" at 1280 x 720 16 px; Safecracker `sc-ring-digit` in the docked screen at 390 x 844. Check in the pictures of the kit 0.68.0 branch.
  - a or b, not decided (CSS; the report names both parts): Mind Games phone and 899 to 900 px: the phase strip over the info line is closed (the phone stage is the fitted root and the page grid's own item, so the kit gives its row its content; measured at the five Sweep windows, no overlap); waiting room at 320 x 568 32 px: the chat dock's Send over the `footer.build-badge`, STAYED. Check in the pictures of the kit 0.68.0 branch.
  - not decided: "the page scrolls sideways" at 1920 x 950 32 px in all four other games (one finding each, STAYED); the message names no element, so it is the shared page, not one game. Check in the pictures of the kit 0.68.0 branch.
  - No finding is class c, and none is sure to be a kit fault, so none is sent to the kit; the sideways scroll and the strip over the info line go to the kit once the element is named.

## Dependencies

- Renovate #47 (TypeScript 7) waits until typescript-eslint supports it.

## Tools not yet in the repository (nightly only)

Stryker, Semgrep, dependency-cruiser (run once on 2026-12-23 as containers, see the audit list below). knip, jscpd, dependency-cruiser and stylelint are the four PR gates (`ci.yml`, job `gate`, `pnpm exec sk-gate`); zizmor and actionlint run in `.github/workflows/static-analysis.yml` (report only); gitleaks and osv-scanner run, blocking, in `ci.yml` (job `security`, also every night).

## Audit of 2026-12-23: open findings

Fixed in the same night: `seal.ts` auth tag length, `semver` and `minimatch` overrides, the stale `handlebars` override, `persist-credentials: false` on ten checkouts, one dead path in spec 09. Open:

- Dependabot Updates: run 51359239092 (2026-12-23, before the overrides of #94) ended red with `dependency_file_not_resolvable`: it asked for minimatch 11.0.21 and pnpm resolved 11.0.22 (a transitive dependency, which pnpm updates to what a fresh install gives). Both alerts (#1 minimatch, #2 semver) are fixed by the overrides. Read the next scheduled run; if it is red only for this reason, leave it.
- Semgrep findings judged not defects: postMessage origin (`apps/embed-loader/src/index.ts:126`, checked by `gameMessage`), insecure request (`apps/server/tools/resetDevDatabase.ts:34`, localhost), non-literal RegExp (`packages/game-sdk/src/settings.ts:182`, `e2e/mindGames.spec.ts:56`, `e2e/mindGamesLastMove.spec.ts:146`; patterns come from our own settings), format strings in six console lines.
- Local full `pnpm lint` ends with a heap error (exit 134); CI lint is the proof. Proposal: find the project that needs the memory (`--max-old-space-size` or split by project).
- jscpd (8 lines / 60 tokens): small clones only in tests, tsconfigs, the two games' `text.ts` and `gtn.css` against `st.css`; nothing worth a change.

## Audit of 2026-12-25 (block plan): open rows

Report: docs/audit/SIMPLER-2026-12-25.md on branch audit/simpler-2026-12-25 (2e44198e). Every row not listed here is fixed, or no longer true (S22-4, S06-8, S10-6, S11-6 third line); git holds that history. Each row stands under the reason it waits. A row that is partly done says what is left. The rule of the block plan: a row needing a migration, stored data, the owner's word or a picture is not done by guessing.

### Owner's word

- S01-1, S01-2, S01-3: decisions collected by the kit planner (`.claude/hooks/command-guard.mjs`, `.claude/settings.json`; S01-1 left as an owner decision).
- S01-7, S07-21: duplication rows whose cure changes shared shapes or the look; the owner decides which copy is the one.
- S02-9: embed sandbox on a same-origin host is an unsupported setup, not a defect; a decision.
- S03-7: merging `BotPlan` and `BotDraws` changes every seeded Quick Test move.
- S03-9: `/metrics` fail-open changes the scraper setup; an operations decision.
- S03-11 (a): public rate limits are their own job. (c) is standalone only (`openRounds.ts:63`; website mode requires `SMG_PUBLIC_URL`, `env.ts:182`).
- S03-16: new HTTP and socket buckets change the exposed series and dashboards; ops decides.
- S04-7: `currentRound.players` (frozen roster) against `openMatches.players` (active players) is a public API meaning; only a field rename settles it.
- S05-7: the O71 compat branch (`inactivityLimitMs > 0 ? ... : 0`) cannot be checked against stored rounds; the split of `round/views.ts` has no defect.
- S05-8: defaults of `seasons`, `chatDock`, `chatBar` already exist once in `Rounds.add`; an SDK normaliser changes every game module.
- S05-12: delete the three migration tests or keep them.
- S11-3 (move about 25 superseded decisions to the archive), S11-5 (which document is the single source for the checks), S11-8 (which paragraphs of spec 02 §12 and 02b/02c are still live), S11-11 (the two list-game design files are still cited by spec 02 §12 and `resultClosest.css`).
- S12-6: one bundle for the in-page code needs esbuild as a direct dependency (lockfile change); only a Chromium run of journey 44 proves it.
- S14-8, S19-4: `Line` optional in the game web contract. S20-8 second half: `problem` optional in the game SDK (about 12 files of stubs). S22-11 second half: `inactivityLimitMs === 0` needs to know no round frozen before O71 remains.
- S18-12, S19-13: a shared game step or an exported `barTime` is a new SDK surface. S23-1: `endsAt` against `PhasedTiming.endsAt`, `GameText.found` against `GameModule.found`, `GameMeta`, Runner and `Rounds` shapes are SDK contract changes.
- S21-15 (a): where the load stack's database URL default and the other projects' port list live.
- S23-17: naming the kit as a peer dependency of @smg/ui makes `pnpm deploy --prod` resolve it from git, and the image has no git.
- S22-7 second half: whether development needs http embed origins.
- S11-10 and S21-18: the age key in the drill and the whole env file in both containers; installer step 7 of the block plan.
- S14-14: proxy secret in a test container's environment; test only, loopback only, left on purpose.
- S06-3 rest: the hand-built DELETEs with a body (`Client.del` takes none); S04-10: the two listener lists carry different payloads, no gain, reviewed.

### Migration or stored data

- S02-13: a migration drops `ip_prefix`. The same migration may cut the whole addresses of rows written before `storedAddress` (audit log `ip`, abuse signal `detail`) to their /24 or /48.
- S03-8: a comment in the immutable migration 0015.
- S04-23: the view `smg.counted_round_results` needs a migration.
- S05-1 rest: the `special` value stays in the CHECK of `scheduled_actions.kind`.
- S05-9: seal without AAD changes the stored format (candidate for a kit sealed-box helper).
- S18-10: old Mind Games snapshots.
- S22-9: needs a migration or read adapter.
- S23-13: changes stored event shapes.
- S04-2: Frost writes a `HeldDelivered` event, the phased room none; one core changes stored events and the order of frames.

### Pictures (a CSS, list or visible change only pictures can check)

- S01-10: the table still copies each heading into `data-label` from the DOM; handing labels to the cells changes every page's cells.
- S01-11: three integration forms repeat safeParse, issueText, the api call and failureText; the provider body is built twice; RoomsPanel's word-list textarea lacks `admin-textarea` (visible).
- S01-12: the `.admin-diff` class name. S08-18: e2e reads `data-cooldown-ms`.
- S09-3, S18-5, S24-2: CSS copies. S08-13, S09-2, S09-12, S14-6, S17-10, S19-11, S20-13, S24-1: CSS numbers (S20-13 and S24-1 are the `--art-*` tokens named by value).
- S09-10, S10-4, S19-7, S19-9, S20-7, S23-7, S24-4: CSS or motion patch-on-patch.
- S17-9: moving `stage.css` to `index.ts` changes the cascade and one beam.
- S18-4: the coin pixels mirrored in CSS and `LABEL_ROOM`. S19-8: JSX and CSS, waits for S19-4.
- S09-11: the kit removes `data-sk-view` when nothing reads it.

### Kit

- With the B1 block round (kit v0.68.0 `useAction`, `Confirm`, `ActionMessage`, `LoadState`; no interim code): S01-9 (the Abuse page's Suspend asks for the Accounts page's confirmation, its effect sentence and required reason, `apps/admin/src/abuse/AbusePage.tsx`).
- With the account module (step 5), owner decision 9: S02-10 (a real list of common passwords in place of the ten entries of `apps/server/src/auth/password.ts`; the set of refused passwords changes).
- S07-3: (a) the sandbox string is kit decision K17; (b) and (c) are not reachable (`packages/contracts/src/settings/platform.ts:201` allows only `^https://`).
- S02-8 rest: moving the linked-account code into the kit. S24-6: the kit has no width hook for `useBox`. S07-18: the leaderboard neighbourhood keeps its own effect, because the kit's `useApiGet` clears its answer on each request (kit `dist/react/useApiGet.js:41-43`); `useMatch`, `games.ts` and `ExportData` are not loads of that kind.
- S04-17, S14-4, S20-12: webhook sealing, room and bomb-art colours the kit or a shared package already offers.
- Layouts, with the kit rebuild (O319, no layout work before): S08-1, S09-1, S10-1, S11-12, S13-5, S18-6, S19-1; and S08-8, S17-11, S23-9 (patch-on-patch that waits for the kit).
- Ranking components, seven copies (the list change waits for the rebuild): S08-4, S09-7, S12-7, S13-4, S19-19, S23-2.
- Jobs the kit should do, never a workaround here (40): S01-17, S03-20, S04-4, S05-4, S06-4, S07-1, S07-2, S07-9, S07-10, S07-13, S07-15, S07-22, S08-6, S08-7 (`dockedResult.test.ts` stays until its selectors are simplified), S08-14, S08-16, S09-8, S09-9, S09-15, S10-2, S10-12, S12-8, S14-1, S14-2, S14-5, S14-10, S17-7, S18-7, S19-10, S19-16, S20-5, S20-6, S21-4, S21-5, S23-3, S23-4, S23-11, S23-12, S24-5, S24-7.

### Only CI, a load run or a played match proves it

- S04-13: no settings change notification exists, and the kit limiter cannot express the once-a-minute abuse signal.
- S01-13 rest: the other admin field lengths (origin 300, label 80, address 500, display name 24, token 40, room codes 4 and 6) have different or no contract limits.
- S05-3 and S06-1 rest: `cookieOf`, `login`, `account` copies of admin and auth; the `until` pollers of phased, specials, prefs, series, phasedPoints and standingsTies; the watch loops of prefs, secrets, resultWon, phasedPoints, series, accountPrefs and handoff; Docker-only suites, each interval chosen for a rate limit or a timer.
- S06-5 rest: the tool ports and the two vite-build copies (separate toolchains).
- S12-11 rest: 899 px in `flightProbe.ts` runs inside the page. S13-7 rest: ports 3965 and 4410, `sweepMatches.ts` pacing, flight times of `mindGamesFlights.spec.ts`.
- S13-1 rest: `play/stage.ts call` and `play.ts call` are two transports with different refusals; `account.spec.ts` and `accountDeletion.spec.ts` repeat the session and CSRF fetch.
- S13-12: still open. The 300 ms pause before the click in `mindGamesCards.spec.ts` (`clickIn`) cannot become a state wait: a "card holds still" poll failed in CI (journey 45, the first counts arrive after the poll agrees), so the pause stays. Journey 45 at 390 × 844 (clicks on a card) and journey 38's band check at 390 × 844 (`bandClear`, "the flight band covers nothing", received `round-row`) fail on the kit 0.68.0 branch (CI runs 52131155209, 52152292812, 52156578092, 52171804003, 52184232636, 52189287429, 52190425500 of PR 120, 52236058384 (job 161534661495) and 52239737696 (job 161546387251, both journeys); green on 6382ff94, 99e45660, f6125357 and the earlier pin 03d0805; master green). Cause proven (kit finding KF-14, no game fix): the kit's `scroll-box.css:149-158` (`html[data-sk-view='phone'] .sk-docked-main .sk-scroll-box:not([data-sk-fit-scale] *)`, `!important`, `contain: none`) makes the round log (`.round-log-box.sk-list-rest`, outside any fitted screen) show every row and undoes the size containment of `.sk-list-area > .sk-list-rest` (`scroll-box.css:282-287`), so the log asks for all its rows and the grid row `minmax(0, max-content)` of the stage (`roundSplit.css:235`) gives way: at 390 × 844 `.mg-main` (fit `scroll`, scale 0.6) shrinks from 217 to 20 px as the delayed rows arrive while its table stays 254 px (card frame 206 to 401 px), so a card's lower part lies under the log's head (a click there opens the Log panel) and in the reveal the band's rect lies over a round row. Reproduced on a local stack (journey 45 fails at "spring clicked at its middle" after the same shrinking, journey 38 passes by 13 px). `fitDone` (waiting for `data-sk-fit-pending`) was not causal and is removed. Also: `mindGamesDelay.spec.ts` 19.5 s wait (a probing choice would itself be accepted while the time is open), `mindGamesLastMove.spec.ts` first-switch wait (the clock is what the journey tests), the 1 s absence wait of `mindGamesCards.spec.ts`, the 1.5 s pause of `mindGames.spec.ts:140`, the 3 s waits of `embed.spec.ts:151` and `targetTags.spec.ts:44`, the poll intervals of `play.ts` and `play/driver.ts`.
- S21-1: one digest for the three PostgreSQL pins changes the production image (O267) and needs a registry lookup nothing here can do.
- S21-8: the L5 load driver reusing `storm.mjs` (runs its main on import; a load run is the only proof). S21-9: `SPECTATORS` and `WORKERS` differ per script; not run.
- S21-14 rest: the port in `compose.yml`, `Caddyfile`, `compose.website-nginx.yml` and the examples is text of those files.
- S24-8: the rewrite of the tracked workspace file for `--kit` cannot be checked without a pnpm install against a kit build.
- S03-12 rest: the four colour literals of `serverPageStyles.ts` (the server does not import @smg/ui tokens; a dev placeholder).
- S07-7 rest: a frame that carries what changed, and one load for match and round so `useSteadyRound` goes: a large rebuild of the round and match shapes.
- S07-20: the `rule` prop object (a prop-shape change, no defect left). S04-14: the narrowing-only `key !== null && isPlayer`, the module-level limiter map, the `isActivePlayer` query (one-line style choices, no defect).

### Reason not yet written (read the finding before the next piece)

- Two mechanisms: S08-10 (a chat mode `panel` no game sets), S09-4, S10-13 (three ways to set the height of `#root`), S18-9, S23-10.
- Other: S18-8.

## Needed from the website repository

- The login does not come back to the game: `LoginPage.jsx` `finish` navigates inside the app to `/games/mini-games/auth/website?next=...` and shows "Page not found"; a full page load of `next` for paths under `/games/` is needed (also `RegisterPage.jsx`, `DiscordSignupPage.jsx`). Found in the dress rehearsal of 2026-11-06.
- The In Season feed (halving days, spec/07 §5) and the run on the website itself.

## Waits for Mini Games' own server

- The load gate at 1 000 players on the reference VPS (L1, L4; the laptop and runner numbers are in the archive, [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md) question (r)); the production rehearsal ([PROD-READINESS.md](PROD-READINESS.md), [GO-LIVE.md](GO-LIVE.md)).
- The installer's `smg status` step in the website cases.

## Open after the fixes of 2026-12-25

- Settings: since fix/settings-defaults-validation, a settings document whose stored defaults already fail the game's own rule refuses every further save until that field is fixed (the refusal names the field). Nobody has checked whether any stored document is in that state.

## Open after step B (2027-01-02)

- Step A cannot be merged into step B yet, a kit finding (2027-01-02): step A's recorder work (`standIn` for the seed and the commitment, the verification page recorded and mounted, `apps/web/src/bench/redaction` no longer replacing `commitment`) needs the kit's v0.70.2 (`a88c058`). Step B's pin (`28e1457`, the kit's `proto/step-b`, which has merged master only up to v0.70.1) has `DockedScreen otherPage` and `StartCard signature` but no `ScreenRecorder.standIn`; the kit's `next/v0.71.0` (`3b77a0b`) has v0.70.2 and `otherPage` but no `StartCard signature` (tsc on a run here: `src/round/RoundIntro.tsx(74,7)`), and v0.70.2 is no ancestor of `proto/step-b` (`510c9b5`). No single kit commit has all three. Needed from the kit: master (v0.70.2) merged into `proto/step-b`. Then merge `chore/kit-0.70.0` here: the conflicts are the eleven `package.json` files and `pnpm-lock.yaml` (take the kit's pin), `benchMounts.tsx` (import `verifyScreen` from `./benchVerify.js`, keep the `sign-in`, `register` and `account-deleted` mounts), `recordings.test.ts` (keep both lists), `VerifyPage.tsx` (both imports) and `guess-the-number-verify.json` (take the recorded file); `benchPages.tsx` loses its own `verifyScreen` and `withPair`.
- "+1 each" for the winners of a round: the Mind Games winners table shows the "+N more" pill; the wording and whether every winner gets its own "+1" line is not decided (the pill itself no longer breaks at a 32 px root font, `winners.css`).
- The shell `<h1>` ("Leaderboard") breaks mid-word at a 32 px root font on a 390 px phone; it has no smaller size in the kit.
- The room-result tables keep the small bust beside the name; the waiting room shows the player as a figure with one line below. Whether the tables should too is the owner's call.
- Kit finding, Sweep axe `target-size` (run 53220365066; measured 2027-01-02 in a real page): on an other page the kit's chat strip (`.sk-chat-dock`, `position: sticky; bottom: 0`, 54 px high on a phone, 110 px at 1280) lies over the page's last 54 px at scroll 0. It covers `.round-log-all` (Safecracker result, 390x844, strip 790-844, button 779.7-823.7, its centre under the strip), `.round-all-placings` (Bomb Defusal result, 320x568, strip 514-568, button 536.2-580.2) and `.mg-prefs-round select` (Mind Games waiting, 1280x759 at 32 px, strip 649-759, two selects at 648.3-692.3). Every one is 44 px high and scrolls clear of the strip; axe at the foot of the page finds nothing. Nothing of ours is built; the kit reserves the strip's height at an other page's foot in v0.71.0.
- Browsers journeys 12 and 19 in WebKit (run 53223542471): after the window goes from 1280 to 390 px the summary's scroll width is 421/428 px. Locally in WebKit the summary opened at 390 px is exactly 390 wide (no element reaches past it), and a plain page (the lobby) stays at the wide layout width after the same resize, so the cause is not proven to be an element; `e2e/pageScroll.ts` now names the elements that reach past the window when the check fails. Run 53299292818 (head `def7c3d`, WebKit on the Linux runner, journeys 12 and 19 again, everything else green; journey 19 passes on Windows WebKit here) names them: `span.result-bar-actions` and `a.sk-btn.result-bar-link`, the last "Play" link of our `ResultBar`, right edge at 431 px (journey 12) and 433 px (journey 19) in a 390 px window. At the phone view `match.css` wraps that span (`html[data-sk-view='phone'] .result-bar-actions`), so the bar can only reach that far if the page is not in the phone view at that moment (the desktop rule keeps the actions on one line, `flex: none`); whether WebKit keeps the view mark or the layout width of the wide window after the resize is the open question, not proven. The check now also prints the view mark, `innerWidth`, the layout width and the visual viewport when it fails, so the next run settles it; nothing is built around it.

## Later games (roadmap only, DECISIONS O2)

[GAME-IDEAS.md](GAME-IDEAS.md).
