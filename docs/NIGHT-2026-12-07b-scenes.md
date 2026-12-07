# Night sheet 2026-12-07b: Mind Games table round 5, game scenes

The night chain of 2026-12-07 in two parts: A, the Mind Games table scene round 5 (branch
`feat/mind-games-table`, draft PR #67, kit v0.55.0); B, the scenes of Guess The Number, Safecracker, Bomb
Defusal and Seasonal Target (branch `feat/game-scenes`, kit v0.56.0). Nothing merged. The owner's
decisions D1 to D6 of the night are DECISIONS O207 (D1, D2) and O208 (D3 to D6).

## Part A: Mind Games table, round 5

### What was done, per item

| Item | Done                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1   | The docked strip is 150 px under 760 px high (one rule in `apps/web/src/match/docked.css`, O207); the figures' formula uses the freed height (`packages/ui/src/scene/scene.css`, floor `--smg-fig-min`). Measured below.                                                                                                                                                                                                                                                                            |
| A2   | Up to 640 px high (1024 x 600 included) the names stand level beside their figures; the ring counts a seat's air as the widest name's width (`.smg-probe-air`, `useBox`, `ringMath.capacityOf`), so it seats as many as fit with names at 14 px and folds the rest into "+N more". No desktop size shows a figure without a name.                                                                                                                                                                   |
| A3   | The result fits at every desktop size: the standings and the pre-picks are the kit's scroll box (`sk-scroll-box`, `useScrollHint`, fade in the panel's ground); the standings' head sticks on an opaque ground and the viewer's row sticks at the foot above the fade; the first three are whole; the pre-picks list has room for its selects' margins, so its "More below" appears only where a round is hidden. The grid's rows now fit the page (`over` 0 below): see "Fixes from the pictures". |
| A4   | "+N more" takes three seat places at the top middle of the ring (`ringMath.ringOf`: `CHIP_PLACES`, `places`, `moreAngle`), so it lies over no figure, crown or name (measured: no cover at any size).                                                                                                                                                                                                                                                                                               |
| A5   | With the Players panel open, "Hide my switches" has a row of its own above the table (up to 640 px high, the scene's top left corner, free there); the felt's budget takes the row. Measured: no cover.                                                                                                                                                                                                                                                                                             |
| A6   | The list title ("9 choices") keeps one line at its whole width; "Log (N)" moves under it where the column is narrow (`apps/web/src/round/roundSplit.css`). Measured: one line, not cut, at every size.                                                                                                                                                                                                                                                                                              |
| A7   | Kit v0.55.0 parts compared with our own (see "Kit parts").                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### Measurements, 30 players (31 with the viewer), Chromium, light

Own figure (w x h in px), name size, seats with names; before = round 4 (`2210358`), after = this branch.

| Window                 | Before                      | After                                 |
| ---------------------- | --------------------------- | ------------------------------------- |
| 1920 x 1000            | 63 x 80, 14 px, 30 seats    | 58 x 74, 14 px, 30 seats              |
| 1366 x 768             | 32 x 41, 14 px, 30 seats    | 39 x 50, 14 px, 30 seats              |
| 1280 x 720             | 24 x 30, 14 px, 30 seats    | 36 x 46, 14 px, 30 seats              |
| 1024 x 600             | 17 x 21, no names, 30 seats | 21 x 26, 14 px, 8 seats + "+23 more"  |
| 1280 x 720, panel open | 21 x 26, 14 px, 30 seats    | 14 x 17, 14 px, 30 seats              |
| 1024 x 600, panel open | (not measured)              | 14 x 18, 14 px, 7 seats + "+24 more"  |
| 1280 x 720, 40 players | (not measured)              | 36 x 46, 14 px, 30 seats + "+11 more" |
| 1024 x 600, 20 players | (not measured)              | 21 x 26, 14 px, 8 seats + "+13 more"  |

In every row after: no cover ("+N more" and "Hide my switches" against every figure and name, a level
name against every other figure), no page scroll, the table inside the scene, the list title on one line.
At 1920 x 1000 the figures are 5 px narrower than before: the chip's three places and the names' air
take rim length. With the panel open at 1280 x 720 the figures are smaller than before (the row "Hide my
switches" now has takes height the figures had), the price of A5.

Result (15 players): page scroll none, grid overflow 0, the first three whole, at 1920 x 1000 (standings
220 px), 1366 x 768 (150), 1280 x 720 (142), 1024 x 600 (116).

### Fixes from the pictures and the measurements

- The panel at 1280 x 720 reached 1 px under the scene: the panel's figure floor is 0.85 rem
  (`games/mind-games/web/cardText.css`), the countdown a size smaller (`table.css`).
- The result's grid ran past its own foot (the standings and the next-round box into the chat strip):
  8 px at 1280 x 720, 23 px at 1024 x 600, 26 px at 1366 x 768 (the last one older than this round, with
  the 190 px strip). Up to 800 px high the winners' headline stands beside the figures
  (`winners.css`), the grid's row gap is 10 px at full scale, the standings' padding and floor 8 px less
  under 760 px (`apps/web/src/round/resultOwn.css`); at 640 px the cheering figures are 1.9 rem, the gaps
  and the felt slimmer (`resultScene.css`); on a desktop the headline keeps no room for "Round history",
  which has its own cell (`resultScene.css`).
- The pre-picks list showed "More below" over a list shown whole (the selects' margins at the 0.6 scale
  reached 4 px past it): 4 px padding inside the list (`prefs.css`).
- The list title wrapped and the wrapped head hid its number at 1024 x 600: one line, the button under it.
- The seat ring could alternate between two seat counts where names stand beside the figures (the widest
  seated name sets the air, the air the seats, the seats the widest name): within one box size the
  measured name width only grows (`useBox`); the air probe is measured again two frames after a new
  widest name instead of being observed.

### Kit parts (A7)

Reused: `sk-scroll-box` with `useScrollHint` and `@seasonal/kit/scroll-box.css` (the result's standings
replacing our own `useOwnInView`, the pre-picks list), the tokens `--sk-scroll-fade`,
`--sk-scroll-fade-height`, `--sk-scroll-gap`, `--sk-dock-low-height`. Not taken, the look would change:

- `.sk-plain-list` for the standings and the feed: it draws dividers and 36 px rows; ours are text on the
  room without lines (O203).
- `.sk-caption` for the list heads: it is upper case; ours are sentence case.
- The kit's ball for the cap colour: a glossy ball, not our flat cap on the figure.
- `.sk-panel--bare` for the info column: it drops the padding and, on a phone, the line's veil and radius;
  scoping it to the split layout only would need a platform change, not one of A's.

### Exemptions

None.

### Owner's questions, with a proposal

1. With the Players panel open at 1280 x 720 the figures are 14 px wide (the row for "Hide my switches"
   takes their height). Proposal: keep it; the panel is opened for a moment, and the names stay at 14 px.
2. In the pictures from headless Chromium, the digit of the list title ("9 choices") at 1024 x 600 looks
   lighter than the letters, as if partly hidden; nothing lies over it (checked element by element) and
   it is whole on one line. Proposal: the owner looks at it on a real screen; if it shows there too, the
   title's number gets the head's weight.
3. During the first seconds of a match the browser reports "ResizeObserver loop completed with
   undelivered notifications" (also before this round, fewer); in a running round there are none (checked
   at 1920 x 1000 and 1280 x 720 with every observer counted). Proposal: leave it; it is the browser's
   notice that an observer delivered a frame later.

### Kit findings

None new in part A.

### The sweep's findings (Sweep 47745000137 on `054f490`)

Red. Guess The Number and Safecracker: the known master findings (their result at 844 x 480, part B's
B6); master's nightly (47743419798) also has the lobby at 899 x 700. Mind Games, 24 findings, all
this branch's (master's nightly passes Mind Games), fixed together:

- The round with the Players panel open at 1920 x 950, 1600 x 949 and 1599 x 950 (the table up to
  15 px taller than its scene, a name cut, "Hide my switches" over the table): the panel's felt
  budget above 860 px high is 32 px larger (`games/mind-games/web/cardText.css`).
- The result at 1920 x 950 with a 32 px root font (the grid cut its standings, a pre-pick select over
  the chat): the standings' floors are in px again (a floor in rem doubles at 32 px), and where even
  the 0.6 scale does not fit the grid scrolls instead of cutting (`apps/web/src/round/resultOwn.css`).
- The result's own line at 320 x 568 with 32 px ("You · place 1" cut): it wraps on a phone.
- The match's closing page at 32 px (names cut at nine sizes, and at 390 x 844 the table's box 0 px
  high under the card's scroll): where the text is large for the width the table takes the width its
  columns need and scrolls sideways in its box, and at the narrowest the box keeps its whole height
  (`apps/web/src/round/largeTextResult.css`). Round 4 had listed the last two as master findings;
  master's nightly does not show them, so they are this branch's.

Reproduced and checked locally with a throw-away spec (the same sizes and fonts) before the narrowed
re-check below.

### Checks

- Local between items: typecheck, lint and unit tests of `packages/ui`, `apps/web` (round) and
  `games/mind-games`; the throw-away measurement spec (not committed) for the tables above.
- Mind Games browser specs once (`chromium-timing`): 8 passed, 1 failed locally, journey 44 at
  1440 x 900 with 40 bots ("a flight still in the band after its 2400 ms", a timing check); the same
  spec passed in CI on the same commit (CI 47744996697, job e2e-timing mind-games-b), so the failure is
  this machine's load, not the change.
- Sweep: one full run, 47745000137 (findings above). Narrowed re-check (probe and floors)
  47749590061 on `9739c15`: every Mind Games finding gone but one the fix made, "Back to Play" over
  the closing page's standings at 390 x 844 and 480 x 844 with 32 px (the standings kept their height
  in a row that still shrank). Second narrowed re-check 47751100081 on `35b1e40`: the same finding
  (the grid's middle row stayed 0 px high under the card's scroll, so the side began on the
  standings); the card is now one flex column there. Third narrowed re-check 47752807773 on
  `c0b57f5`: Mind Games passes; only Guess The Number and Safecracker keep their known 844 x 480
  result (part B, B6).
- sk-compare once against `origin/master`: 63 screens changed, 19 unchanged, 6 not comparable;
  `C:\Users\weudl\SeasonalCompare\mini-games\0.55.0\index.md`. The changes are this branch's Mind Games
  scene (rounds 1 to 5) and the kit's newer looks since master's v0.52.1. Kept until after the merge.
- CI (draft PR #67): 47744996697 on `054f490` green; 47752806569 on `c0b57f5` (the last code push) green.
- Pictures: `shots/2026-12-07-a` (9, light, with `play-through.txt`).

### Lines (branch feat/mind-games-table against master)

Every file the branch changed against its merge base with master ("-": new). Over 300 lines: only
`.claude/hooks/command-guard.mjs` (368), from an earlier round of this branch (the guard's own rules,
DECISIONS O180), not touched tonight; left alone and listed.

| File                                            | Before | After |
| ----------------------------------------------- | -----: | ----: |
| .claude/hooks/command-guard.mjs                 |    300 |   368 |
| .github/workflows/ci.yml                        |    249 |   249 |
| .github/workflows/release.yml                   |     88 |    88 |
| apps/admin/package.json                         |     29 |    29 |
| apps/server/package.json                        |     46 |    46 |
| apps/server/src/http/routes/matches.ts          |    300 |   300 |
| apps/server/src/league/boards.ts                |    212 |   253 |
| apps/server/src/league/openingStandings.test.ts |      - |    36 |
| apps/server/src/league/standingsTies.test.ts    |      - |    50 |
| apps/web/package.json                           |     32 |    32 |
| apps/web/src/match/NextRound.tsx                |     53 |    55 |
| apps/web/src/match/docked.css                   |    285 |   217 |
| apps/web/src/match/nextRound.css                |      - |    83 |
| apps/web/src/round/InfoParts.tsx                |    137 |   140 |
| apps/web/src/round/InputRow.tsx                 |    164 |   168 |
| apps/web/src/round/ResultScreen.tsx             |    232 |   233 |
| apps/web/src/round/RoundBody.tsx                |    205 |   217 |
| apps/web/src/round/RoundScreen.tsx              |    127 |   128 |
| apps/web/src/round/RoundStandings.tsx           |    118 |   108 |
| apps/web/src/round/dock.test.tsx                |    107 |   114 |
| apps/web/src/round/largeText.css                |    200 |   196 |
| apps/web/src/round/largeTextResult.css          |    223 |   251 |
| apps/web/src/round/ownResult.test.tsx           |    150 |   145 |
| apps/web/src/round/resultLines.css              |      - |    71 |
| apps/web/src/round/resultOwn.css                |    293 |   300 |
| apps/web/src/round/roundSplit.css               |     64 |   250 |
| apps/web/src/shell/BuildBadge.tsx               |     42 |    57 |
| apps/web/src/shell/buildBadge.css               |     31 |    33 |
| apps/web/src/shell/buildBadge.test.tsx          |     36 |    44 |
| docs/BACKLOG.md                                 |    301 |   302 |
| docs/DECISIONS.md                               |    729 |   739 |
| docs/NIGHT-2026-12-06-mind-games-table.md       |      - |   117 |
| docs/NIGHT-2026-12-07-mind-games-scene.md       |      - |   382 |
| docs/NIGHT-2026-12-07b-scenes.md                |      - |   138 |
| docs/OPEN.md                                    |     46 |    49 |
| docs/spec/02e-game-mind-games.md                |    223 |   239 |
| docs/spec/10-repository-structure.md            |    175 |   175 |
| e2e/commandGuard.check.ts                       |    136 |   146 |
| e2e/focus.spec.ts                               |    303 |   303 |
| e2e/mindGames.spec.ts                           |    284 |   284 |
| eslint.config.js                                |    158 |   164 |
| games/guess-the-number/package.json             |     30 |    30 |
| games/mind-games/package.json                   |     30 |    31 |
| games/mind-games/src/choices.ts                 |     57 |    61 |
| games/mind-games/src/views.test.ts              |     99 |   135 |
| games/mind-games/src/views.ts                   |    164 |   191 |
| games/mind-games/web/ChoiceButtons.tsx          |    164 |   197 |
| games/mind-games/web/FeedPanels.tsx             |     87 |    83 |
| games/mind-games/web/FlightBand.test.tsx        |    167 |   168 |
| games/mind-games/web/FlightBand.tsx             |    268 |   282 |
| games/mind-games/web/MindInput.tsx              |    133 |   135 |
| games/mind-games/web/PrefsPanel.tsx             |    134 |   140 |
| games/mind-games/web/Scene.tsx                  |      - |    89 |
| games/mind-games/web/Standings.tsx              |      - |    52 |
| games/mind-games/web/Table.tsx                  |      - |    70 |
| games/mind-games/web/WinnersPanel.tsx           |    199 |    94 |
| games/mind-games/web/bandLayout.ts              |      - |    77 |
| games/mind-games/web/cardText.css               |      - |   241 |
| games/mind-games/web/chipOrigins.test.ts        |      - |    96 |
| games/mind-games/web/chipOrigins.ts             |      - |    58 |
| games/mind-games/web/flights.css                |    226 |   239 |
| games/mind-games/web/flights.test.ts            |    238 |   242 |
| games/mind-games/web/flights.ts                 |    264 |   286 |
| games/mind-games/web/index.ts                   |     55 |    60 |
| games/mind-games/web/input.test.tsx             |    115 |   118 |
| games/mind-games/web/look.css                   |      - |    47 |
| games/mind-games/web/mind.css                   |    300 |   224 |
| games/mind-games/web/panels.test.tsx            |    132 |   132 |
| games/mind-games/web/phases.ts                  |     87 |    94 |
| games/mind-games/web/phoneScene.css             |      - |    71 |
| games/mind-games/web/prefs.css                  |    100 |   107 |
| games/mind-games/web/resultScene.css            |      - |   161 |
| games/mind-games/web/seats.test.ts              |      - |    99 |
| games/mind-games/web/seats.ts                   |      - |    69 |
| games/mind-games/web/standings.test.tsx         |      - |    42 |
| games/mind-games/web/table.css                  |      - |   259 |
| games/mind-games/web/useScene.ts                |      - |    54 |
| games/mind-games/web/winners.css                |    123 |   117 |
| games/mind-games/web/winners.test.tsx           |    128 |    73 |
| games/seasonal-target/package.json              |     32 |    32 |
| load/package.json                               |     15 |    15 |
| ops/lib/kitops.sh                               |     57 |    57 |
| package.json                                    |     45 |    45 |
| packages/game-sdk/src/index.ts                  |    108 |   109 |
| packages/game-sdk/src/web.ts                    |    247 |   259 |
| packages/ui/src/index.ts                        |     24 |    31 |
| packages/ui/src/scene/CheerRow.tsx              |      - |    91 |
| packages/ui/src/scene/Figure.tsx                |      - |    74 |
| packages/ui/src/scene/SceneTable.tsx            |      - |    34 |
| packages/ui/src/scene/SeatRing.tsx              |      - |   226 |
| packages/ui/src/scene/figure.css                |      - |   119 |
| packages/ui/src/scene/ringMath.test.ts          |      - |   135 |
| packages/ui/src/scene/ringMath.ts               |      - |   157 |
| packages/ui/src/scene/scene.css                 |      - |   142 |
| packages/ui/src/scene/seats.css                 |      - |   208 |
| packages/ui/src/scene/useBox.ts                 |      - |    94 |
| pnpm-lock.yaml                                  |   6036 |  5753 |

## Part B: game scenes (branch `feat/game-scenes`, draft PR #69)

Created from part A's final tip `51adcf1`. Owner decisions D3 to D6 are DECISIONS O208.

### B-pre and the kit's v0.56.0

1. **Renovate #68 by hand** (`17e80bf`): vite 8.4.1, @vitejs/plugin-react 6.3.1, @playwright/test
   1.65.2, prettier 3.10.2, pnpm 12.26.0 (`packageManager`), actions/setup-node v7.2.0
   (`8fccf151…`, in `.github/actions/setup/action.yml` and `sweep.yml`), mailpit v1.34.1 by digest
   (`ops/compose.dev.yml`); the lockfile regenerated with pnpm 12.26.0. No other Renovate or
   security PR was open besides #12, #60 and #47 (left as told).
2. **Kit pin v0.56.0** (`4e858b0`): every package's `@seasonal/kit`, the reusable workflows by commit
   (`b8eff0f…`, `ci.yml`'s `scan`, `release.yml`), the ops bundle's tag (`ops/lib/kitops.sh`; its
   checksum is unchanged since v0.55.0, the release's `.sha256` asset says the same 64 digits).
   Migration per item (CHANGELOG 0.56.0 "Migration, per game", ADOPTION):
   - _Sweep in parts:_ the sweep stays one part (ADOPTION: a game whose sweep runs in minutes
     keeps its old workflow), so no `PLAYWRIGHT_BLOB_OUTPUT_NAME` is needed; the three-part
     template was not adopted.
   - _Check tiers:_ item 3 below.
   - _knip:_ item 4 below.
   - _Lists in prose:_ Mini Games does not import `@seasonal/kit/plain.css` before part B; the
     scenes that do give their bare lists a class or `role="list"`.
   - Nothing of 0.54/0.55 was left untaken that a game must do: the strip height (O206, O207), the
     frameless result (not wanted), the parts of 0.55.0 (used by the scenes, below).
3. **Check tiers (K150)** (`1f3c5a1`): CLAUDE.md "Check tiers" takes the HANDBOOK's four tiers (the
   repository's own: the browser suite without the sweep stays on every pull request, O160; the
   databases and `pnpm preview:website` stay in "Where a check may look and write"); "A small
   task" points to tiers 1 and 2, the audit line of "Working cheaply" to tier 1. `ci.yml`:
   - the job `changes` (the kit's `changes.yml@v0.56.0` by commit, `not-docs` for
     `docs/PRIVACY-DATA.md`, which `apps/server/src/privacyData.test.ts` reads);
   - `verify`, `ops`, `e2e`, `e2e-timing` and `scan` run unless the change is docs only;
   - `docs` runs always and, on a docs-only change, checks the changed files' format;
   - `security` (gitleaks among it) runs on every change;
   - `image` (the size budget) only when `image` is not false.
     Deviation, named: the kit's `scan` (Trivy and ZAP) is not gated on `image`, because Mini Games
     has no nightly CI that would build and scan the image instead; it stays on every change that
     is not docs only, as before.
4. **knip, nightly report** (`8d075ab`): devDependency `knip` 6.49.0 pinned; `knip.json` from the
   kit's template with the repository's entry points taught (`apps/*`: `src/cli.ts`, `devStub.mjs`,
   `tools/*.ts`; the `load` workspace's scripts; `games/*` as workspaces), the template's root
   patterns without matches dropped; `.github/workflows/knip.yml` (minute 47 of 3 o'clock, its own;
   setup-node at the repository's v7.2.0; no push or pull request trigger). One run by hand, what was
   real fixed: six exports used only in their own file (`DELIVERY_RETENTION_DAYS`,
   `matchStandings`, `BRANCH_MAX`, mind games' `SEATS`, `CHEER_PX`, `MAX_SEATS`) and the root's unused
   devDependency `@smg/contracts`. Left, listed: `ROLES|ALL` in `apps/server/test/authzRoles.ts`, a
   deliberate alias the authorization table reads as "every role".
5. The three-part sweep: not adopted (item 2); part B's end sweep is the single-part workflow.
6. sk-compare for part B keeps its images (path below), deleted only after the merge.

Checks for B-pre: typecheck and the unit tests (all but the server's) green; the full `pnpm lint`
ran out of memory on this machine (no lintable file was touched by items 1 and 2; the touched
TypeScript files of item 4 were linted one by one), CI runs it; `pnpm audit --audit-level high`: no
high finding (1 low, 4 moderate).

### B0: the ranking from the server

`packages/guess-engine/src/board.ts` (`boardOf(state, ctx, viewer, rank)`, `boardSchema`, unit
tests `board.test.ts`); each of the four games' views carries `ranking` (`{ rows, own }`) in the
player and the spectator view, with its own `rank` (GTN and Target: the tier of the hottest guess;
Safecracker: in place, then elsewhere; Bomb: the longest right start). Spec 02 §12.1, 02b §10.1,
02c §11.1, 02d §11.1, 04 §4.7. Where the spec was silent: Guess The Number without closeness
comments has no tier, so its list is ordered as where answers are hidden (owner question).
"Explosions last" (Bomb) follows from the order by k, an explosion being k = 0.

### B5: the end sweep's findings (Sweep 47774060260)

The one full sweep failed for the four scene games (1,474 findings in GTN alone; Mind Games, the
lobby, the admin areas and the player pages passed). Grouped by kind, each reproduced locally
with a throw-away probe of the round screens at a few sizes (deleted), and fixed:

1. **Ranking rows "cut".** Rows below the kit ScrollBox's edge are not findings (the probe meets
   a text with its scroll box first); they were reported because the box itself reached past the
   scene, which clips (`overflow: hidden`): its floor of rows (`min-height`) was taller than the
   ranking's part at 200 % text and at 1024 × 600. Fixed by the layout (items 2 and 5); on a short
   desktop window (≤ 640 px high) the floor yields as on a short phone (`roundScene.css`).
   Nothing was allowed or declared for them.
2. **The object cut at 200 % text and in low windows** (GTN's range, hint, LED, "Just in"; the
   vault's facts and door; the bunker's facts; the room's plaque). Cause: the kit fit measured the
   game's part, which filled the object and shrank (`flex: 1; min-height: 0`), so the fit never
   saw the overflow and stayed at 1. The game's part now never shrinks below its parts
   (`flex: 1 0 auto`; the vault centres them `safe`), so the fit shrinks to its floor; GTN's fit key
   follows the LED and "Just in" (a longer line refits). At 200 % text the round view scrolls as a
   whole (largeText.css: a desktop as the split layout already did; a phone wider than 16 rem as
   narrower phones already did), the object and the ranking at their own size. What the floors
   still leave over at 100 % text (1024 × 600, 320 × 568, 844 × 480) scrolls in the object's own
   box, a Tab stop while it does (owner question below).
3. **Spotlights and the beacon's light "outside the window" / "clipped fitted root"**: decoration
   without a box of its own now (`.smg-scene.gtn-studio::before/::after`, `.bd-beacon::before`),
   clipped by the scene and the drawing, never a fitted root's part (as the room's lamp already was).
4. **Per-game symbols as cut text** (Bomb's ✓ and ✂, the pegs): text of the ranking rows of
   item 1, cut with their rows; gone with it. Bomb's wire names on a phone (visually hidden, 1 px)
   were counted as shown because the wire's sway rotated their box past 1 px: the drawn wire sways
   now, its name stays level.
5. **Start card** (899 × 700, 640 × 844, 844 × 480): new on this branch (master's nightly
   47743419798 has none): the card spanned the phone scene's five rows. During the countdown the
   phone scene has the list games' two rows (`:has(> .sk-start-card)`); at 200 % text item 2.
6. **Overlapping control on phones**: the input row lies in the stage's middle row by design (the
   subgrid, nothing of the scene there); declared as an intended overlap with O208
   (`e2e/sweepLooks.ts`, beside Mind Games' and the sheet's, moved there from sweepScreens).
7. **Players sheet on a phone** pushed the object and the bar off the screen: the sheet took its
   long list's height as the ranking row's; it is size-contained now and scrolls its body.
8. **A phone too low for the input and the own row** (Bomb at 844 × 480 and 320 × 568): the phone
   scene's view scrolls instead of cutting the own row at the chat's bar.

Owner's question, with a proposal: past the fit's floor at 100 % text (GTN at 1024 × 600 with a
guess on the LED; any game at 320 × 568 and 844 × 480) the object scrolls in its own box. 02 §12.1
names only the ranking as a scroll area; O111 lets the screen's scroll area take what the floors
leave. Proposal: accept it (the object is the scene's fitted root, it scrolls only past the floor
and is a named Tab stop then); otherwise GTN's "Just in" could keep fewer rows there.

Master findings (nightly 47743419798): the result at 844 × 480 runs 28 px (GTN) and 20 px
(Safecracker) past the screen (K138, B6): the first part takes its content's height in a page that
scrolls (`.sk-docked-main`), so nothing makes the reveal (78 px: the secret 49, the range line 21)
give way to its 4 rem floor; not fixed here (a bound on the first part's height in a low phone
window is the likely fix). The lobby as a host at 899 × 700: 0 of the first 1 match whole (O183).

Re-check 1 (probe and floors, 47781828934 on `2a2603a`): the lobby, the player pages, the admin
areas, Mind Games and the Target room pass; GTN and Safecracker report only the master finding
above (result 844 × 480, B6); Bomb reports one: with the Players panel at 1024 × 600, eight slots
beside the actions left a slot too narrow for "yellow" (`.bd-slot` clips). The rule of a phone
(the name only to a screen reader, its wire button shows it, T193) now follows the slot's own
width (`@container bd-slot (max-width: 6rem)`, bd.css) instead of the window's. PR CI
47781820474 on `2a2603a`: green.

Re-check 2 (probe and floors, 47783441632 on `f5a170f`): everything passes but the master finding
(GTN and Safecracker, result 844 × 480, B6). PR CI 47783446293 on `f5a170f`: green.
