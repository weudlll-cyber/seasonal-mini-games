## LEDGER

e2e/mindGamesCards.spec.ts | read | S13-3
e2e/mindGamesDelay.spec.ts | read | S13-3, S13-7, S13-12
e2e/mindGamesFlights.spec.ts | read | S13-3, S13-6, S13-7
e2e/mindGamesLastMove.spec.ts | read | S13-7, S13-12
e2e/mindGamesPhone.spec.ts | read | S13-3
e2e/mindGamesPrePicks.spec.ts | read | S13-3, S13-4
e2e/mindGamesSeries.spec.ts | read | S13-3, S13-4
e2e/ownerWindows.ts | read | S13-7
e2e/play.config.ts | read | S13-7, S13-10
e2e/play.spec.ts | read | S13-2, S13-13
e2e/play.ts | read | S13-1, S13-6, S13-9, S13-10
e2e/play/driver.ts | read | S13-1, S13-2, S13-3
e2e/play/folder.ts | read | S13-10
e2e/play/pages.ts | read | no finding
e2e/play/push.ts | read | S13-11
e2e/play/script.ts | read | S13-2, S13-5
e2e/play/stage.ts | read | S13-1, S13-10
e2e/playerNames.spec.ts | read | no finding
e2e/players.spec.ts | read | no finding
e2e/playwright.config.ts | read | S13-8
e2e/range.spec.ts | read | no finding
e2e/results.spec.ts | read | S13-5
e2e/review.config.ts | read | S13-10
e2e/review.spec.ts | read | S13-3, S13-5, S13-10
e2e/review/measure.ts | read | S13-5
e2e/review/screens.ts | read | S13-2, S13-6, S13-7
e2e/review/teardown.ts | read | S13-10
e2e/rounds.spec.ts | read | S13-4
e2e/safecracker.spec.ts | read | no finding
e2e/seasons.spec.ts | read | S13-3
e2e/specials.spec.ts | read | no finding
e2e/sweep.spec.ts | read | S13-2
e2e/sweepAdmin.ts | read | S13-1
e2e/sweepLooks.ts | read | S13-5, S13-7
e2e/sweepMatches.ts | read | S13-7
e2e/sweepScreens.ts | read | S13-1, S13-4, S13-5, S13-6, S13-7, S13-9

## FINDINGS

### S13-1 [two-mechanisms]

- Where: e2e/play.ts:47-95 (`FROM_THE_PAGE`, `attempt`, `call`, `person` dev sign-in), e2e/play/stage.ts:20-45 (`signIn`, `call`), e2e/sweepScreens.ts:71-78 (`freshSession`), e2e/sweepAdmin.ts:33-38,48-51; e2e/play.ts:140-144 (`hostMenu`) vs e2e/play/driver.ts:66-71 (`hostClicks`).
- Today: two independent "call the API as a person with the CSRF token" helpers. play.ts uses Playwright's request context and `/dev/sign-in`; stage.ts re-implements the session + CSRF fetch inside `page.evaluate` for the website-mode preview (`/login?as=`). Returns also differ (throws vs `null`; GET vs POST-only, `call` in stage.ts has no method parameter). `freshSession` repeats the dev sign-in a third time (own `post` + same header). `hostMenu` and `hostClicks` both do "open the host console if not visible".
- Simpler: one `api(person-or-page, method, path, body)` core with two small transports (or a single one) and one `openHostConsole(page)`; `freshSession` and `person` share one `devSignIn(ctx, who)`.
- Owner sees a difference: no.
- Size: medium.

### S13-2 [duplication]

- Where: e2e/play.spec.ts:27-33 (`GAMES`), e2e/review/screens.ts:17-23 (`GAMES`), e2e/sweep.spec.ts:56 (`GAMES`), e2e/play/driver.ts:23-29 (`GUESSES` keys); member ids e2e/play/script.ts:22,74-76 (1001,1002,1003,1004 as literals) vs e2e/review/screens.ts:26 (`MEMBERS`).
- Today: the list of the five games is typed in three files plus the keys of `GUESSES`; the preview members 1001/1002/1004 are in `MEMBERS`, the same numbers are literals again in script.ts (plus 1003 only there). Adding a game means touching four places; the comment in play.spec.ts "links the five" also hard-codes the count.
- Simpler: one exported `GAMES` and one `MEMBERS` (screens.ts already has both); script.ts, play.spec.ts and sweep.spec.ts import them.
- Owner sees a difference: no.
- Size: small.

### S13-3 [duplication]

- Where: `const WIDE = { width: 1280, height: 720 }` in e2e/mindGamesDelay.spec.ts:34, mindGamesPrePicks.spec.ts:23, mindGamesSeries.spec.ts:22, seasons.spec.ts:36 (also mindGames.spec.ts:53, leafFall.spec.ts:34, lobby.spec.ts:38 outside this slice) next to the exported `WIDE` in e2e/guessGames.ts:19; `prefs` helper e2e/mindGamesPrePicks.spec.ts:38 = e2e/mindGamesSeries.spec.ts:47; the "Shortened test settings (HANDBOOK ... T478)" comment pasted in mindGamesCards:52, Delay:118, Flights:46, Phone:80, PrePicks:25; "host starts the round, press Escape" in e2e/play/driver.ts:123-124, review.spec.ts:163-164 and 212-213; the cleanup pair (`close` call + close contexts) in review.spec.ts:198-200 and 222-224.
- Today: copies of small constants and helpers; the Flights comment sits above `watchRound`'s own doc comment (mindGamesFlights.spec.ts:46-48), so two comments stack on one function.
- Simpler: one `WIDE` (and `prefs`) exported from play.ts / mindGames.ts; the T478 note once in the shared quick-test helper; one `startAndDismiss`/`closeMatchAndViews` helper in review.spec.ts.
- Owner sees a difference: no.
- Size: small.

### S13-4 [ranking] (confirms known item "data-sk-own-pin copies", as seen from the tests)

- Where: e2e/mindGamesPrePicks.spec.ts:105, e2e/mindGamesSeries.spec.ts:53-55 (comment "the head holds a hidden copy of the viewer's row (O229)"), e2e/rounds.spec.ts:92, e2e/sweepScreens.ts:136.
- Today: four spots build the selector `tbody tr:not([data-sk-own-pin])` to skip the kit's pinned copy of the viewer's row; every placings/standings read must know the copy exists. Separately the scene ranking has its own pinned copy (`ranking-own`, e2e/rounds.spec.ts:123, e2e/play.ts:185-189 `ownRankRow` comment "unlike its pinned copy") that is not the kit's mechanism, so the repo has a kit pin (tables) and a home-made pin (scene ranking) for one job. The test-side spread is evidence of the six-ranking-components item; the component code itself is outside this slice.
- Simpler: one `naturalRows(table)` helper in play.ts; and have the scene ranking use the kit's pin (FOR THE KIT if the kit pin cannot serve a list: a pin for `li` lists).
- Owner sees a difference: no for the helper; the ranking unification would change nothing visible if done right.
- Size: small (helper) / medium (one pin mechanism).

### S13-5 [layouts] (confirms known items at the test side)

- Where: e2e/sweepLooks.ts:75-93 (`ON_SPLIT_STAGE` Mind Games, `ON_SCENE_STAGE` scene games, nothing for the third, `stageOverlapsOf`), e2e/sweepScreens.ts:126-127,201-217, e2e/play/script.ts:29 and e2e/review.spec.ts:56 and e2e/review/measure.ts:50 and e2e/sweepScreens.ts:273 (`[data-testid="mind-result"], [data-testid="result"]`), e2e/results.spec.ts:51-80,94-112 (`.room-result-next`, `.room-result-guesses`, `.match-after > .match-side`, `result-first`, `result-closest`), e2e/mindGamesPhone.spec.ts:104.
- Today: the sweep must declare, with owner decisions O97 and O208, that the round's info column lies over the stage (split layout) or the input row lies in the stage's middle row (scene layout): two of the three round layouts overlap by design and a test list knows which game gets which. Results: every spec that needs "the result" carries two root test ids (`result` and `mind-result`), Mind Games has no placings table (sweepScreens.ts:273), the list games have a docked room result with its own classes, and the scene games a `result-first` fit. This confirms the known three round layouts and four result layouts; the CSS files are outside this slice.
- Simpler: one round layout and one result root test id; then `stageOverlapsOf`, the two `declared` overlaps, the `mind-games` branch in `floors` and the double selectors disappear.
- Owner sees a difference: possibly (if layouts are unified the screens change); tests alone no.
- Size: large.

### S13-6 [stale-comment]

- Where: e2e/review/screens.ts:9 ("29 of the 30 names can be made"), e2e/sweepScreens.ts:129-134 ("No size list" while PLACINGS_FLOORS lists 9 sizes, lines 142-163), e2e/mindGamesFlights.spec.ts:30 (names `flights.ts FADE_MS, GONE_MS`; they live in games/mind-games/web/flightTimes.ts:21-22), e2e/play.ts:22-23 (`Used by:` lists 8 files, misses mindGames*, results, seasons, safecracker, specials, review.spec, sweep*), e2e/sweepScreens.ts:106 (comment "from one that says whether it loaded the page" for a wrapper that does not), e2e/play/push.ts:87-89 (sizes in the commit text).
- Today: screens.ts builds 6 screens x 5 games + 2 idle = 32, 31 makeable, not "29 of 30". The sweepScreens comment says the sweep needs no size list, then gives a hard-coded one. File name in the Flights header is wrong.
- Simpler: correct or delete the sentences; drop hand-kept "Used by" lists (the import graph says it).
- Owner sees a difference: no.
- Size: small.

### S13-7 [magic-number]

- Where: e2e/sweepScreens.ts:141-163 (nine sizes typed again: 1920x950, 1280x759, 1280x720, 899x700, 900x901, 1280x630, 1279x663, 390x844, 320x568), e2e/sweepLooks.ts:129 (`WHOLE.sizes`), e2e/ownerWindows.ts:13-17, e2e/mindGamesFlights.spec.ts:32-33, e2e/mindGamesLastMove.spec.ts:154 (`1_600`) and :175 (`21_000`, "choices close at 23 s"), e2e/mindGamesDelay.spec.ts:35 (`DELAY = 10_000` = a quarter of 40 s, O96, set elsewhere in the same file), e2e/mindGamesFlights.spec.ts:32 (`TIMES = {300,150}` = flightTimes.ts), e2e/sweepMatches.ts:22,26 (15 s/90 s tied to a 30 s countdown and the bots' 120 s), e2e/play.config.ts:26 (`3965`) with e2e/play/stage.ts:15 (`4410`) and package.json (`4410`, seasonalKit.port), e2e/review/screens.ts:50 (IDLE_GAMES), e2e/review.spec.ts:231 (`1280 x 630` again).
- Today: window sizes, flight times and ports are typed in several files; each copy must be changed with the game constant it mirrors, nothing fails if one drifts except a flaky run.
- Simpler: build the placings sizes from the kit's windows + `EDGES` + `OWNER_SIZES`; derive the preview ports from package.json (as folder.ts already does for the folder); import `FLIGHT_MS/FADE_MS/GONE_MS` where the test bundler may read them, or read them off the page CSS (Flights already reads the probe from CSS).
- Owner sees a difference: no.
- Size: small to medium.

### S13-8 [patch-on-patch]

- Where: e2e/playwright.config.ts:51-98 (`TIMING` 24 hand-kept entries with 14 interleaved comments; `CHROMIUM_ONLY`, `LEFT_OUT`, `SWEEP_SPEC`), :92-97 (comment about "Specs that run in Chromium only" followed by a different comment, both stand above `SWEEP_SPEC`).
- Today: three exclusion lists grown one spec at a time; a new spec is in none of them by default and runs in all three browsers; the reasons are scattered as comments (chat changes platform settings, admin rolls back settings, embed changes the allowlist). The header (lines 14-21) re-describes them again.
- Simpler: a tag in the spec file (`test.describe.configure`/annotation or a name suffix like `.timing.spec.ts`) so the config globs instead of listing; or one table `{ spec, why, timing?, chromiumOnly? }`.
- Owner sees a difference: no.
- Size: medium.

### S13-9 [dead-code]

- Where: e2e/sweepScreens.ts:105-110 (`opening`), e2e/play.ts:164-167 (`roundStarted`).
- Today: `opening(open)` returns a function that awaits `open` and drops the result; it is used three times (lines 262, 265, 279) where `open: (page) => match(...)` would do (the same unwrapped form is already used in `pageScreen`, line 56). `roundStarted` is a one-line wrapper called once from `hostRound`.
- Simpler: delete `opening` (make `match` return void) and inline `roundStarted`.
- Owner sees a difference: no.
- Size: small.

### S13-10 [config/ops]

- Where: e2e/play/folder.ts:18 (`ROOT`) vs e2e/testStack.js `REPO_ROOT` used in e2e/play.config.ts:14 and e2e/review.config.ts:18; ports/env names: `SMG_REVIEW_PORT` (review.config.ts:20, review/teardown.ts:19), `SMG_PREVIEW_PORT` (review.config.ts:33, play/stage.ts:15, review.spec.ts:48), `SMG_PREVIEW_SERVER_PORT` (review.config.ts:50), `SMG_PREVIEW_DB`; e2e/review.spec.ts:46-50 guard vs stage.ts:15 default `4410`; e2e/review.spec.ts:51 `SMG_REVIEW_OUT ?? ''`.
- Today: two ways to find the repo root (folder.ts uses `new URL(...).pathname` with a regexp for the drive letter: the pathname is percent-encoded, so a checkout path with a space or non-ASCII letter yields a wrong folder; `fileURLToPath` is the right call); one port travels under three names, and stage.ts falls back to the owner's 4410 only so review.spec can refuse to start without the variable (a guard against its own default); an unset `SMG_REVIEW_OUT` becomes `''` and fails later in `mkdirSync('')`.
- Simpler: one root constant (`fileURLToPath`), one env name for the site port, stage.ts without default for the review run (or the guard in stage.ts), fail early on a missing `SMG_REVIEW_OUT`.
- Owner sees a difference: no (a real fix for clones at paths with spaces).
- Size: small.

### S13-11 [config/ops]

- Where: e2e/play/push.ts:84-93.
- Today: the orphan commit message is built in code and ends with a hard-coded `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and a hard-coded list of windows (1280 x 630, 1279 x 663, 390 x 844) that copies `OWNER_SIZES`. The attribution line will be wrong as soon as another model runs the script, and the script cannot know who worked.
- Simpler: take the trailer from the environment/argument (or leave it out of the generated commit) and print the windows from `OWNER_WINDOWS`.
- Owner sees a difference: no.
- Size: small.

### S13-12 [tests]

- Where: e2e/mindGamesDelay.spec.ts:198 (`waitForTimeout(19_500)` "join time 15 s after the opening, 3 s after the start"), e2e/mindGamesLastMove.spec.ts:175 (`waitForTimeout(21_000 - ...)`), e2e/mindGamesCards.spec.ts:32 (`waitForTimeout(300)`), e2e/mindGamesSeries.spec.ts:27-33 (a CI run id in a comment).
- Today: several journeys are clock-driven by fixed sleeps that mirror server settings (join time, choice close at 23 s); they are in the TIMING list so they run one at a time, but still fail on slow runners (Series header notes a red run).
- Simpler: wait for a page signal (status line / `data-status`) instead of computing a sleep from settings; keep the settings in one object shared by the test and its arithmetic.
- Owner sees a difference: no.
- Size: medium.

### S13-13 [security] low

- Where: e2e/play.spec.ts:54-62 (`writeIndex`).
- Today: the error text of a failed game (`said`) and game names are written into `index.html` without escaping. The file is a local report in the home folder, produced from our own tool output, so the risk is nil in practice; an error message containing `<` would break the page.
- Simpler: escape `<>&"` once, or write the list as text.
- Owner sees a difference: no.
- Size: small.

No secrets, keys, or `.env` values in any file of this slice. The `sec-fetch-site: same-origin` header in e2e/play.ts:47 is test-only and the CSRF token is still sent; no finding.
