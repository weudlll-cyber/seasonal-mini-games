## LEDGER

e2e/access.spec.ts | read | S12-11
e2e/account.spec.ts | read | S12-9
e2e/accountDeletion.spec.ts | read | S12-2
e2e/admin.spec.ts | read | no finding
e2e/boards.spec.ts | read | no finding
e2e/bombDefusal.spec.ts | read | S12-1
e2e/bombPicker.spec.ts | read | S12-1
e2e/buildBadge.spec.ts | read | no finding
e2e/builtAdmin.ts | read | S12-10
e2e/chat.spec.ts | read | no finding
e2e/ciJourneys.check.ts | read | S12-5
e2e/commandGuard.check.ts | read | no finding
e2e/compare.spec.ts | read | S12-1, S12-4
e2e/contrast.ts | read | S12-8
e2e/embed.spec.ts | read | S12-2, S12-10
e2e/fit.spec.ts | read | S12-1
e2e/flightChecks.ts | read | S12-6
e2e/flightLines.ts | read | S12-6
e2e/flightProbe.ts | read | S12-6, S12-11
e2e/focus.spec.ts | read | S12-1, S12-7
e2e/focusPanels.ts | read | S12-3, S12-7
e2e/gameChoice.spec.ts | read | no finding
e2e/globalTeardown.ts | read | no finding
e2e/guessGames.ts | read | S12-3
e2e/host-page/server.ts | read | S12-3
e2e/hostSite.ts | read | S12-2
e2e/inactivity.spec.ts | read | S12-7
e2e/integration.spec.ts | read | no finding
e2e/leafFall.spec.ts | read | S12-1
e2e/lobby.spec.ts | read | S12-1, S12-7
e2e/mindGames.spec.ts | read | S12-1, S12-3, S12-7, S12-12
e2e/mindGames.ts | read | S12-3, S12-7, S12-12

## FINDINGS

### S12-1 [duplication]

- Where: WIDE = 1280x720 redefined in e2e/leafFall.spec.ts:34, e2e/lobby.spec.ts:38, e2e/mindGames.spec.ts:53 (also mindGamesDelay.spec.ts:34, mindGamesPrePicks.spec.ts:23, mindGamesSeries.spec.ts:22, seasons.spec.ts:36, outside my slice), although e2e/guessGames.ts:19 exports it. The 8-wire palette `['red','blue',...,'purple']` exists in e2e/bombDefusal.spec.ts:27, e2e/bombPicker.spec.ts:22, e2e/focus.spec.ts:170 (and e2e/play/driver.ts:19). The game id list `['guess-the-number','safecracker','bomb-defusal','seasonal-target','mind-games']` is in e2e/compare.spec.ts:31 and e2e/fit.spec.ts:26. The `tap` wire helper is in bombDefusal.spec.ts:29 and bombPicker.spec.ts:25.
- Today: each spec carries its own copy of the same constants.
- Simpler: export WIDE, WIRES, GAMES and `tap` once (guessGames.ts or a small shared constants file next to sweepScreens) and import them; the game list could come from the sweep's own screen table.
- Owner sees a difference: no.
- Size: small.

### S12-2 [duplication]

- Where: e2e/embed.spec.ts:76-106 (beforeAll) and :117-118 (afterAll) versus e2e/hostSite.ts:22-58 (`registerHostSite` / `removeHostSite`), used only by e2e/accountDeletion.spec.ts:37,41.
- Today: the provider body, the "find or create then PUT" step, the embed-origin POST and both DELETEs are written twice. hostSite.ts:11-12 admits "the same steps as journey 8's setup". embed.spec.ts:89 also declares a local `listed` that shadows the module-level `listed: string[]` (line 45).
- Simpler: embed.spec.ts calls registerHostSite/removeHostSite and keeps only its own SQL cleanup of handoff accounts; rename the local variable.
- Owner sees a difference: no.
- Size: small.

### S12-3 [stale-comment]

- Where:
  - e2e/guessGames.ts:12 "Used by: safecracker.spec, bombDefusal.spec, target.spec" and :4 "journeys of the guess games (20-22)": it is imported by bombPicker, buildBadge, focus, focusPanels, inactivity, playerNames, results, targetTags too.
  - e2e/mindGames.ts:12-13 "Used by" lists four specs; mindGamesCards, mindGamesFlights, mindGamesLastMove, mindGamesPhone and access.spec also import it; the header says journeys 38-41.
  - e2e/focusPanels.ts:84 "(./chatSheet)" points to a file that does not exist; `chatSheet` is a function in the same file.
  - e2e/host-page/server.ts:14 "Used by ../playwright.config, ../embed.spec": accountDeletion.spec.ts and hostSite.ts use it as well.
  - e2e/mindGames.spec.ts:19-20 says the result "lists the winners in a panel of their own", but :199 asserts that panel `toBeHidden()` ("an interim", O247 amended).
- Today: headers describe an earlier set of users and an earlier result screen.
- Simpler: shorten the "Used by" lines (or drop them: the imports say it) and fix the mind-games header to the current behaviour.
- Owner sees a difference: no.
- Size: small.

### S12-4 [patch-on-patch]

- Where: e2e/compare.spec.ts:28-30 and :9-10; node_modules kit `COMPARE_SIZES` (compareCapture.js:58-62).
- Today: SIZES = [...COMPARE_SIZES, ...OWNER_DESKTOP minus dpr]. The installed kit's COMPARE_SIZES already holds 1920x950, 390x844, 1280x630 (scale 1.5) and 1279x663 (scale 1.5); OWNER_DESKTOP (ownerWindows.ts:14-25) adds 1280x630 and 1279x663 again, with the dpr dropped by `.map(({width,height}))`. The comment at :28 still talks about "the kit's two sizes and the owner's page (1920 x 1200 at Windows 150 %)" while the header at :9-11 lists the four sizes. Whether sk-compare de-duplicates by name I could not verify; if not, two windows are captured twice per screen and the DPR comment (O221, SK_SWEEP_DPR) contradicts the code.
- Simpler: use COMPARE_SIZES alone (check the pinned kit tag has the four sizes) and delete the OWNER_DESKTOP import and the comment.
- Owner sees a difference: no (shorter before/after run).
- Size: small.

### S12-5 [two-mechanisms] [config/ops]

- Where: e2e/ciJourneys.check.ts:20-27 against e2e/playwright.config.ts:51+ (TIMING) and .github/workflows/ci.yml:227-243 (five matrix groups).
- Today: the list of timing specs is written twice (config and CI matrix); a vitest check reads both as text with regexes (`/const TIMING = \[...` over TypeScript source and a regex over ci.yml indentation) to keep them equal. A change in indentation or in how the array is written breaks the check without any real fault.
- Simpler: one list with the groups (a small JSON or a module the config and a CI step both read, the CI job passing the group name) so the check disappears.
- Owner sees a difference: no.
- Size: medium.

### S12-6 [two-mechanisms] [magic-number]

- Where: e2e/flightProbe.ts:212-248 (`probeScript`), e2e/flightChecks.ts:16 and :201, :95, :108, :122; e2e/flightLines.ts:15.
- Today: the probe is shipped to the page by calling `Function.toString()` on a hand-kept list of functions (`parts`, then a second list `[...parts, names, overstay, ...]` and `r1`, `keyOf` added as extra template lines). Every function must stay self-contained and a new helper is silently missing in the page until it throws. Browser-side constants are copies of CSS/game values: coin full size 36 / 26 px (flightChecks.ts:201), 0.82, 0.88 (mg-label-under) and 0.3 (mg-label-show) from flights.css, 0.95, 0.4; PHONE media query in flightProbe.ts:56 copies FlightBand's PHONE; the `Times` are passed in from FADE_MS/GONE_MS of games/mind-games/web/flights.ts.
- Simpler: bundle the in-page code as one module (page.addScriptTag / an esbuild-built init script) so imports work, and read the sizes and fractions from the game's exported constants or the computed styles instead of re-typing them.
- Owner sees a difference: no.
- Size: medium.

### S12-7 [ranking] [layouts]

- Where: e2e/lobby.spec.ts:102,192 and e2e/inactivity.spec.ts:101 (`tbody tr:not([data-sk-own-pin])`); e2e/mindGames.ts:94-95 (`[data-testid="match-standings"] li` with children cells); e2e/focus.spec.ts:61-66 (`.smg-scene-rank-box li`); e2e/bombDefusal.spec.ts:71 (`.bd-rank-score`); e2e/focusPanels.ts:39-41 (round parts `.round-stage, .round-column, .round-main, .round-line, .round-input`, "which ones there are depends on the game and the layout"); e2e/mindGames.spec.ts:192 (`placings` absent, `winners` hidden).
- Today: confirms from the test side that the same `match-standings` test id is a table in the guess games and a list in Mind Games, that the pinned own row (data-sk-own-pin) is a copy of a row that every test must filter out (three places), that the scene games rank in a fourth structure (`.smg-scene-rank-box`, row score classes of their own), and that the round view has several layouts (five container classes the tests probe one by one). This supports the known items "six ranking components" and "three round layouts"; the result tests also touch `result`, `result-closest`, `placings`, `winners`, `mind-result`, i.e. several result layouts. I did not read the components themselves (other slices).
- Simpler: one ranking component with one DOM shape (rows with the own row marked, not copied) and one round-part vocabulary; then these selectors collapse to one helper in play.ts.
- Owner sees a difference: no for tests; yes (small, consistency) if the layouts are unified.
- Size: large.

### S12-8 [kit-overlap] [FOR THE KIT]

- Where: e2e/contrast.ts:1-187 (187 lines).
- Today: a pixel-based contrast measure (collect text boxes, make text transparent, screenshot, median background pixel, WCAG ratio) used by inactivity, range and specials specs. The kit's testing exports only a static token check (`findLowContrast`) and axe (`axeFinder`); there is nothing for rendered text over gradients, which axe leaves "incomplete". Other games with translucent cards need the same.
- Simpler: if the kit offers a `measureContrast(page)` finder next to `axeFinder`, this file reduces to a call with the two motions (`MEANT`). Not verified that no other game has its own copy.
- Owner sees a difference: no.
- Size: medium.

### S12-9 [docs] [config/ops]

- Where: e2e/account.spec.ts:88,126,132 (`@example.com`).
- Today: generated addresses use example.com; the repo rule (CLAUDE.md Safety) names example.org. Both are reserved, so there is no real address, but the rule and the tests disagree.
- Simpler: use example.org, or say "example.org / example.com" in the rule.
- Owner sees a difference: no.
- Size: small.

### S12-10 [security] (low, test-only)

- Where: e2e/builtAdmin.ts:82-84; e2e/embed.spec.ts:113-116.
- Today: (a) the static file check `file.startsWith(dir)` is a prefix test on a string: a sibling folder whose name starts with the temp folder's name would pass; the file is served only on 127.0.0.1 during a test, so not exploitable in practice. (b) embed.spec builds a SQL statement by interpolating `host.issuer` into a string given to psql; the value comes from the test's own host page on loopback, not from outside. No secrets are printed in either file.
- Simpler: `path.relative(dir, file)` not starting with `..`; pass the issuer with `psql -v` or a quoted literal helper.
- Owner sees a difference: no.
- Size: small.

### S12-11 [magic-number]

- Where: e2e/access.spec.ts:101 (`size.width < 640`), :168 (`size.width < 900`); e2e/flightProbe.ts:56 (`max-width: 899px`).
- Today: the phone/desktop breakpoints (640 for the folded header menu, 900 for the chat sheet) are typed into tests; kit PHONE is 390 wide and the real switch points live in the kit/CSS.
- Simpler: ask the page (is `menu-button` visible / is `chat-bar` visible) instead of comparing widths, or import the breakpoint constants.
- Owner sees a difference: no.
- Size: small.

### S12-12 [patch-on-patch]

- Where: e2e/mindGames.ts:83-92 (`resultPoints` reads `[data-testid="winners"] .mg-winners-all li`, "in the page while closed: read by its text, not its rendering") and e2e/mindGames.spec.ts:197-203.
- Today: the winners' table was hidden in the desktop view as an interim (O247 amended), so the helper reads the hidden DOM while the spec asserts that same element is hidden; the test depends on a node nobody can see.
- Simpler: when the interim is settled, read the points from the standings only (the helper already reads the "This round" column) or restore the visible panel; then drop the winners branch and the `who` pairing.
- Owner sees a difference: no.
- Size: small.
