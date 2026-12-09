# Night sheet 2026-12-07b: Mind Games table round 5, game scenes

The night chain of 2026-12-07 in two parts: A, the Mind Games table scene round 5 (branch
`feat/mind-games-table`, draft PR #67, kit v0.55.0); B, the scenes of Guess The Number, Safecracker, Bomb
Defusal and Seasonal Target (branch `feat/game-scenes`, kit v0.56.0). Nothing merged. The owner's
decisions D1 to D6 of the night are DECISIONS O207 (D1, D2) and O208 (D3 to D6). Later rounds on
both branches follow: the fix round (O209), rounds 6 (O210), 7 (O211) and 8 (O212, kit v0.57.0).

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

### B1 to B4: the scenes

- **The shared frame** (`011051c`, `packages/ui/src/scene`): `SceneFrame` (standings on the left
  with K138's first three and the viewer, the object in the centre, the ranking on the right),
  `SceneRanking` (one row per player, best first, the own row pinned gold at the top and again at
  its place, an optional legend; `.sk-plain-list`, `.sk-caption`, `.sk-panel--bare`), `useFlash`
  (a new best flashes once; nothing moves under reduced motion). The platform layout `scene`
  (`RoundBody.tsx`, `SceneHead.tsx`, `roundScene.css`): the input bar at the bottom above the chat;
  `GameWeb.layout: 'scene'`, `resultLayout?: 'board'` (Target keeps its board on the result).
- **GTN studio** (`7243886`, split `bc52e2d`): the range, the hint and the LED with the latest
  guess, "Just in"; the ranking by the hottest guess, no range computed (D5).
- **Safecracker vault** (`161b0cc`): the door with its dial; the ring stands upright, only the inner
  dial turns (D6).
- **Bomb bunker** (`eb20067`): the wires and the slots; the viewer sees only their own right cuts (D4).
- **Target room** (`c8c250a`): the plaque and the board under the lamp.
- **Shared platform and browser specs** (`68ba6a3`): the sweep's floors for the three new rankings
  (`{least: 4, phone: 3}`, O208), `focus.spec` with `e2e/focusPanels.ts`, `results.spec`, the list
  room's helper in `play.ts` removed.
- Server test race (`fe572bc`): Leaf Fall's specials tests take a wide range, so the bot cannot
  end the round before the test reads it (CI 47774010075, flaky once, fixed at its cause).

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

### B7: the pictures and what they showed

Ten shots of real 30-bot rounds (seed "look", light, Chromium) on the orphan branch
`shots/2026-12-07-b` (`f7efd6f`, with `play-through.txt`). Four showed what the sweep had passed,
fixed in `309f54d`:

1. **Bomb at 1280 × 720:** the ranking ran past the scene (no "More below" in view). The frame's
   floor of rows pushed the list out of a scene whose height the window fixes; the floor now yields
   on every desktop (`roundScene.css`) and stays at 200 % text (`largeText.css`); a bomb row is two
   lines (`bunkerRank.css`). The sweep missed it because its floor counted Bomb's chip `li`s as
   rows: the selector is `[data-testid="ranking-rows"] > li` now (`e2e/sweepScreens.ts`).
2. **Bomb on a phone (390 × 844):** the wires were dots and the help line lay on the dark wall: the
   dynamite stands beside the wires on a phone (`bombArt.css`, its motion moved unchanged to
   `bombMotion.css`), the help line and the empty slots have the card's ground (`bd.css`).
3. **Target at 1024 × 600:** the hint card stuck out of its panel; the heat legend widened the
   plaque's flex line; the plaque is one column now (`room.css`).
4. **Safecracker at 1024 × 600:** the vault scrolls in its box (B5), not a clip; left.

Re-check 3 (probe and floors, 47792394687 on `309f54d`): everything passes but the master finding
(GTN and Safecracker, result 844 × 480, B6). PR CI 47792340088 on `309f54d`: green.

Seen and kept: the own row twice (pinned and at its place, D3); Safecracker's dial shows the hint,
not the own code (question 6 below); Bomb draws only the right cuts (D4); the result's "Next
round" list is cut at its box's edge with no "more" mark (platform, as on master; question 12).

### Owner's questions (part B), with a proposal

1. GTN without closeness comments has no tier, so its ranking orders by solves and first guesses
   (B0). Proposal: keep it; the comments are the game's only measure of "hot".
2. At 1280 × 720 the ranking shows 4 rows besides the own row (the floor). Proposal: keep it; it
   scrolls in its box.
3. In individual mode "Just in" names another player's guess as "bot-01 a guess" without the
   value. Proposal: keep it; the value is that player's secret path.
4. A solved player's own rows can leave "Just in" (O25: newest first). Proposal: keep it.
5. Bomb's timer shows "--:--" in a round without a time limit. Proposal: keep it.
6. Safecracker's dial rests at 0 for a spectator, who has no guess, and the vault's display shows
   the hint ("4 ? ? ?"), the own last code only in the ranking. Proposal: keep it.
7. Target at 375 × 367: the board is cut under the log. Proposal: on a phone "Log (N)" moves into
   the bar as a button.
8. 375 × 667: the ranking keeps its phone floor of 3 rows. Proposal: keep it.
9. The `list` layout is now unused platform code (all four games use `scene`). Proposal: a cleanup
   task removes it.
10. The admin pages show list bullets under the kit's `plain.css` 0.56. Proposal: give them
    `.sk-plain-list` in a small follow-up.
11. The object scrolls in its own box past the fit's floor (B5, above). Proposal: accept it.
12. The result's "Next round" players list ends at its box without a "more" mark (B7). Proposal:
    the kit ScrollBox there, in the result's cleanup task.

### Noticed, left alone

- `e2e/website.spec.ts` has 326 lines (over 300; not touched here).
- Journey 34 checks the round less closely since the list room's helper went (`play.ts`); the scenes'
  own specs cover it.
- Master finding B6 (result at 844 × 480), above.

### Kit findings

- The sweep's probe reports rows below a ScrollBox's edge as cut when the box itself reaches past a
  clipping parent; the finding names the rows, not the box (B5 item 1). Proposal for the kit: name
  the overflowing box.
- `useFitScale` measures the element it is given; a fitted part that shrinks (`flex: 1;
min-height: 0`) never shows its overflow, so the fit stays at 1 (B5 item 2). Proposal: a line in
  the fit's README.

### Checks (part B)

- Locally: typecheck, lint of the touched files, the unit tests of the touched packages, the four
  games' browser specs in Chromium; `pnpm audit --audit-level high`: no high finding.
- Full sweeps: one (47774060260, red, B5); then three narrowed re-checks (probe and floors,
  47781828934 red with one Bomb finding, 47783441632 and 47792394687 red only with master's B6).
- PR CI: 47792340088 on `309f54d` green (the last code push).
- sk-compare (kit 0.56.0): 66 changed, 16 unchanged, 6 not comparable; images kept under
  `SeasonalCompare/mini-games/0.56.0/` on the owner's machine, deleted after the merge
  (`sk-compare --clean mini-games`).

### Lines (branch feat/game-scenes against master)

Counted once at the hand-over on 309f54d against the merge base with master (0628d58); the branch sits on part A, so part A's files are in it too; '-' is a file that does not exist on that side.

| File                                            | Before | After |
| ----------------------------------------------- | -----: | ----: |
| .claude/hooks/command-guard.mjs                 |    300 |   368 |
| .github/actions/setup/action.yml                |     21 |    21 |
| .github/workflows/ci.yml                        |    249 |   290 |
| .github/workflows/knip.yml                      |      - |    46 |
| .github/workflows/release.yml                   |     88 |    88 |
| .github/workflows/sweep.yml                     |     91 |    91 |
| CLAUDE.md                                       |    127 |   157 |
| apps/admin/package.json                         |     29 |    29 |
| apps/server/package.json                        |     46 |    46 |
| apps/server/src/http/routes/matches.ts          |    300 |   300 |
| apps/server/src/integration/webhookDelivery.ts  |    150 |   150 |
| apps/server/src/league/boards.ts                |    212 |   253 |
| apps/server/src/league/openingStandings.test.ts |      - |    36 |
| apps/server/src/league/standingsTies.test.ts    |      - |    50 |
| apps/server/test/specials.integration.test.ts   |    280 |   284 |
| apps/web/package.json                           |     32 |    32 |
| apps/web/src/match/NextRound.tsx                |     53 |    55 |
| apps/web/src/match/docked.css                   |    285 |   217 |
| apps/web/src/match/nextRound.css                |      - |    83 |
| apps/web/src/round/InfoParts.tsx                |    137 |   140 |
| apps/web/src/round/InputRow.tsx                 |    164 |   168 |
| apps/web/src/round/ResultScreen.tsx             |    232 |   234 |
| apps/web/src/round/RoundBody.tsx                |    205 |   247 |
| apps/web/src/round/RoundLog.tsx                 |    207 |   217 |
| apps/web/src/round/RoundScreen.tsx              |    127 |   130 |
| apps/web/src/round/RoundStandings.tsx           |    118 |   108 |
| apps/web/src/round/SceneHead.tsx                |      - |    45 |
| apps/web/src/round/columns.test.tsx             |    153 |   141 |
| apps/web/src/round/dock.test.tsx                |    107 |   114 |
| apps/web/src/round/fakes.ts                     |     94 |   156 |
| apps/web/src/round/largeText.css                |    200 |   222 |
| apps/web/src/round/largeTextResult.css          |    223 |   251 |
| apps/web/src/round/layout.test.tsx              |    173 |   196 |
| apps/web/src/round/ownResult.test.tsx           |    150 |   145 |
| apps/web/src/round/resultLines.css              |      - |    71 |
| apps/web/src/round/resultOwn.css                |    293 |   300 |
| apps/web/src/round/round.test.tsx               |    230 |   224 |
| apps/web/src/round/roundScene.css               |      - |   148 |
| apps/web/src/round/roundSplit.css               |     64 |   250 |
| apps/web/src/shell/BuildBadge.tsx               |     42 |    57 |
| apps/web/src/shell/buildBadge.css               |     31 |    33 |
| apps/web/src/shell/buildBadge.test.tsx          |     36 |    44 |
| docs/BACKLOG.md                                 |    301 |   303 |
| docs/DECISIONS.md                               |    729 |   740 |
| docs/NIGHT-2026-12-06-mind-games-table.md       |      - |   117 |
| docs/NIGHT-2026-12-07-mind-games-scene.md       |      - |   382 |
| docs/NIGHT-2026-12-07b-scenes.md                |      - |   374 |
| docs/OPEN.md                                    |     46 |    50 |
| docs/spec/02-game-guess-the-number.md           |    307 |   323 |
| docs/spec/02b-game-safecracker.md               |    151 |   159 |
| docs/spec/02c-game-bomb-defusal.md              |    146 |   154 |
| docs/spec/02d-game-seasonal-target.md           |    210 |   214 |
| docs/spec/02e-game-mind-games.md                |    223 |   239 |
| docs/spec/04-software-architecture.md           |    359 |   360 |
| docs/spec/10-repository-structure.md            |    175 |   175 |
| e2e/bombDefusal.spec.ts                         |    107 |   142 |
| e2e/bombPicker.spec.ts                          |    109 |   111 |
| e2e/commandGuard.check.ts                       |    136 |   146 |
| e2e/contrast.ts                                 |    178 |   186 |
| e2e/focus.spec.ts                               |    303 |   230 |
| e2e/focusPanels.ts                              |      - |   112 |
| e2e/leafFall.spec.ts                            |    182 |   191 |
| e2e/mindGames.spec.ts                           |    284 |   284 |
| e2e/play.ts                                     |    263 |   272 |
| e2e/players.spec.ts                             |    135 |   142 |
| e2e/range.spec.ts                               |    142 |   146 |
| e2e/results.spec.ts                             |    153 |   157 |
| e2e/rounds.spec.ts                              |    153 |   161 |
| e2e/safecracker.spec.ts                         |     88 |    92 |
| e2e/seasons.spec.ts                             |    218 |   218 |
| e2e/specials.spec.ts                            |    144 |   146 |
| e2e/sweepLooks.ts                               |     56 |    84 |
| e2e/sweepScreens.ts                             |    294 |   289 |
| e2e/target.spec.ts                              |    187 |   227 |
| e2e/targetTags.spec.ts                          |     97 |   105 |
| eslint.config.js                                |    158 |   164 |
| games/bomb-defusal/package.json                 |     28 |    29 |
| games/bomb-defusal/src/views.ts                 |    114 |   128 |
| games/bomb-defusal/web/BombArt.tsx              |      - |   106 |
| games/bomb-defusal/web/BombFacts.tsx            |      - |    62 |
| games/bomb-defusal/web/Bunker.tsx               |      - |    74 |
| games/bomb-defusal/web/RankLine.tsx             |      - |   110 |
| games/bomb-defusal/web/WireChip.tsx             |     80 |    80 |
| games/bomb-defusal/web/WireInput.tsx            |    186 |   190 |
| games/bomb-defusal/web/bd.css                   |    274 |   292 |
| games/bomb-defusal/web/bombArt.css              |      - |   240 |
| games/bomb-defusal/web/bombMotion.css           |      - |    82 |
| games/bomb-defusal/web/bunker.css               |      - |    92 |
| games/bomb-defusal/web/bunker.test.tsx          |      - |   168 |
| games/bomb-defusal/web/bunkerRank.css           |      - |   107 |
| games/bomb-defusal/web/index.ts                 |     31 |    41 |
| games/bomb-defusal/web/input.test.tsx           |    192 |   194 |
| games/bomb-defusal/web/panels.test.tsx          |    234 |   239 |
| games/bomb-defusal/web/panels.tsx               |     91 |    66 |
| games/bomb-defusal/web/text.ts                  |    207 |   207 |
| games/guess-the-number/package.json             |     30 |    30 |
| games/guess-the-number/src/golden.recorded.txt  |  13731 | 14622 |
| games/guess-the-number/src/index.ts             |     21 |    25 |
| games/guess-the-number/src/views.test.ts        |    243 |   250 |
| games/guess-the-number/src/views.ts             |    117 |   141 |
| games/guess-the-number/web/FallenNumbers.tsx    |     82 |    82 |
| games/guess-the-number/web/JustIn.tsx           |      - |    65 |
| games/guess-the-number/web/LedPanel.tsx         |      - |    71 |
| games/guess-the-number/web/PlayerPanel.tsx      |    141 |   143 |
| games/guess-the-number/web/RangeBar.tsx         |     43 |    43 |
| games/guess-the-number/web/RankLine.tsx         |      - |    61 |
| games/guess-the-number/web/SpectatorPanel.tsx   |     39 |    40 |
| games/guess-the-number/web/Studio.tsx           |      - |   128 |
| games/guess-the-number/web/fallen.test.tsx      |    129 |   130 |
| games/guess-the-number/web/fixtures.ts          |     28 |    50 |
| games/guess-the-number/web/gtn.css              |    224 |   215 |
| games/guess-the-number/web/index.ts             |     25 |    29 |
| games/guess-the-number/web/panels.test.tsx      |    194 |   200 |
| games/guess-the-number/web/studio.css           |      - |   286 |
| games/guess-the-number/web/studio.test.tsx      |      - |   142 |
| games/guess-the-number/web/studioLists.css      |      - |   120 |
| games/guess-the-number/web/studioParts.tsx      |      - |    72 |
| games/guess-the-number/web/text.ts              |    161 |   161 |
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
| games/registry/package.json                     |     30 |    30 |
| games/registry/web/index.ts                     |    113 |   124 |
| games/safecracker/package.json                  |     28 |    29 |
| games/safecracker/src/devBot.test.ts            |    120 |   120 |
| games/safecracker/src/views.ts                  |     98 |   114 |
| games/safecracker/web/Board.tsx                 |    106 |    85 |
| games/safecracker/web/CodeInput.tsx             |    209 |   225 |
| games/safecracker/web/Dial.tsx                  |      - |    71 |
| games/safecracker/web/RankLine.tsx              |      - |   105 |
| games/safecracker/web/Vault.tsx                 |      - |   146 |
| games/safecracker/web/index.ts                  |     32 |    38 |
| games/safecracker/web/panels.test.tsx           |    223 |   234 |
| games/safecracker/web/sc.css                    |    259 |   212 |
| games/safecracker/web/text.ts                   |    172 |   172 |
| games/safecracker/web/typedDigit.ts             |      - |    40 |
| games/safecracker/web/vault.css                 |      - |   265 |
| games/safecracker/web/vault.test.tsx            |      - |   175 |
| games/safecracker/web/vaultParts.css            |      - |   194 |
| games/seasonal-target/package.json              |     32 |    32 |
| games/seasonal-target/src/devBot.test.ts        |     79 |    80 |
| games/seasonal-target/src/views.ts              |    187 |   203 |
| games/seasonal-target/web/BoardFx.tsx           |      - |    96 |
| games/seasonal-target/web/FallenCells.tsx       |     80 |    80 |
| games/seasonal-target/web/GridLines.tsx         |      - |    72 |
| games/seasonal-target/web/HeatLegend.tsx        |     32 |    32 |
| games/seasonal-target/web/PlayerPanel.tsx       |     85 |    56 |
| games/seasonal-target/web/RankLine.tsx          |      - |    65 |
| games/seasonal-target/web/Room.tsx              |      - |    95 |
| games/seasonal-target/web/SpectatorPanel.tsx    |     63 |    55 |
| games/seasonal-target/web/TargetInput.tsx       |    248 |   236 |
| games/seasonal-target/web/TileGrid.tsx          |    285 |   285 |
| games/seasonal-target/web/boardFx.css           |      - |   100 |
| games/seasonal-target/web/fixtures.tsx          |    114 |   115 |
| games/seasonal-target/web/heat.css              |    184 |   190 |
| games/seasonal-target/web/heat.ts               |    170 |   171 |
| games/seasonal-target/web/index.ts              |     39 |    43 |
| games/seasonal-target/web/input.test.tsx        |    238 |   250 |
| games/seasonal-target/web/line.test.tsx         |     43 |    43 |
| games/seasonal-target/web/measure.ts            |     78 |    89 |
| games/seasonal-target/web/owner.test.tsx        |    111 |   113 |
| games/seasonal-target/web/panels.test.tsx       |    278 |   280 |
| games/seasonal-target/web/players.ts            |     25 |    25 |
| games/seasonal-target/web/room.css              |      - |   227 |
| games/seasonal-target/web/room.test.tsx         |      - |   141 |
| games/seasonal-target/web/slot.ts               |      - |    62 |
| games/seasonal-target/web/st.css                |    191 |   214 |
| games/seasonal-target/web/tiles.css             |    248 |   243 |
| games/seasonal-target/web/words.ts              |    125 |   131 |
| knip.json                                       |      - |    28 |
| load/package.json                               |     15 |    15 |
| ops/compose.dev.yml                             |     45 |    45 |
| ops/lib/kitops.sh                               |     57 |    57 |
| package.json                                    |     45 |    45 |
| packages/game-sdk/src/index.ts                  |    108 |   109 |
| packages/game-sdk/src/web.ts                    |    247 |   259 |
| packages/guess-engine/src/board.test.ts         |      - |   100 |
| packages/guess-engine/src/board.ts              |      - |   162 |
| packages/guess-engine/src/index.ts              |     42 |    44 |
| packages/guess-engine/src/tiers.ts              |     53 |    66 |
| packages/ui/package.json                        |     21 |    26 |
| packages/ui/src/index.ts                        |     24 |    35 |
| packages/ui/src/scene/CheerRow.tsx              |      - |    91 |
| packages/ui/src/scene/Figure.tsx                |      - |    74 |
| packages/ui/src/scene/SceneFrame.tsx            |      - |   106 |
| packages/ui/src/scene/SceneRanking.tsx          |      - |    97 |
| packages/ui/src/scene/SceneTable.tsx            |      - |    34 |
| packages/ui/src/scene/SeatRing.tsx              |      - |   226 |
| packages/ui/src/scene/figure.css                |      - |   119 |
| packages/ui/src/scene/ringMath.test.ts          |      - |   135 |
| packages/ui/src/scene/ringMath.ts               |      - |   157 |
| packages/ui/src/scene/scene.css                 |      - |   142 |
| packages/ui/src/scene/sceneFrame.css            |      - |   215 |
| packages/ui/src/scene/sceneFrame.test.tsx       |      - |   131 |
| packages/ui/src/scene/seats.css                 |      - |   208 |
| packages/ui/src/scene/useBox.ts                 |      - |    94 |
| packages/ui/src/scene/useFlash.ts               |      - |    47 |
| pnpm-lock.yaml                                  |   6036 |  6308 |

## Fix round (2026-12-07, owner decisions E1 to E3, DECISIONS O209)

The owner reviewed the pictures on `shots/2026-12-07-a` and `-b`. The decisions E1 (no object
scroll at desktop sizes down to 1024 × 600; only 844 × 480 and 320 × 568 may scroll it), E2
(Guess The Number without closeness comments keeps O208's order) and E3 (Seasonal Target's
"Log (N)" in the input bar on a small phone), and the pinned row shown only when the own row is
not already first, are DECISIONS O209. Renovate: #68 brings nothing beyond part B's hand
update; #12, #60 and #47 left as told.

### Per item

1. **Mind Games, "N choices" clipped at 1024 × 600** (feat/mind-games-table, `da27f8c`): the
   digit's ink reached about 1 px left of its text box, and the title (`overflow: hidden`) and the
   split column's `.round-main` clipped it there. Both get an inline padding offset by a negative
   margin (`roundLog.css`, `roundSplit.css`); the four scene games shared the same title and had
   the same clip. The new check (journey 48, `e2e/fit.spec.ts`) widens each title's text box by
   the font's ink (measured on a canvas, the title's words and every digit) and compares it with
   the padding box of every clipping ancestor; it was red before the fix (five games, 1 px) and
   green after. **Build badge** (`ec72c02`): the commit was read once when Vite loaded its config,
   so the part A pictures, taken before their work was committed, named the previous commit. A
   Vite plugin (`apps/web/buildBadge.ts`) writes the values as a meta tag, asking git per build
   and in `vite dev` per page load; a tree with uncommitted changes to tracked files shows `*`
   (DECISIONS T346 amended). `9267af1` brings `roundLog.css` back to 300 lines. Merged into
   feat/game-scenes as `f6751b6` (no conflicts).
2. **The bomb as an SVG** (`1392865`, then `064fea0`): a bundle of shaded sticks with darker caps,
   brass contacts and two tape bands; a timer box with the round's remaining time as m:ss in red
   digits with a blinking colon and a blinking LED (the round's end time reaches the game panels
   through `PlayerPanelProps.endsAt` / `SpectatorPanelProps.endsAt` and `now`, `102bbb6`; the
   format is the kit's `clockText`); one cable per wire, two Béziers meeting at an outermost point
   on its own height, so cables cross and loop and every tag stands beside its own cable; a cut
   cable split at that point with copper ends, sparks and a green badge with its position; the
   beacon and the stripe kept; the phone draws the same picture smaller with the facts in one line
   above it. Geometry is a pure function of the wire count (`bombGeometry.ts`, unit-tested).
3. **Safecracker at 1024 × 600:** the safe is whole with and without the Players panel (E1: the
   facts compact, the fit at 0.69; `62fc804` lets the peg legend flow as text so the own row and
   one more list row stay whole).
4. **E1 in every scene** (`32ff5c3`, `f5ec395`, `f4c1bdd`, `d41d2c0`): up to 680 px high the
   scene's head sits beside the input; Guess The Number's studio compacts (`studioFit.css`) and
   "Just in" scrolls in the kit's ScrollBox with a floor of two whole rows (lead's choice, spec 02
   §12.1), so it gives way before the object would scroll; Bomb's facts use short words on a
   phone and in a low, narrow scene (the full words stay for screen readers). Measured object
   overflow (px) before → after: GTN 1024 × 600 91 → 0, with Players 170 → 0, 390 × 844 98 → 0;
   Safecracker 1 → 0, with Players 6 → 0; Bomb 390 × 844 26 → 0; Target 0. The sweep's
   `OBJECT_WHOLE` floor checks it. **E3** (`32ff5c3`): `GameWeb.logInBar` (Target) puts
   "Log (N)" at the input bar's end on a phone; declared as the input row's intended overlap
   (O209, `e2e/sweepLooks.ts`).
5. **B6** (`754ad00`): the result's first part is bounded in low phone windows; at 844 × 480 it is
   307 px in a 395 px box for both games (28 and 20 px over before). OPEN's sweep finding closed.
6. **Cleanups:** the platform's `list` round layout removed (`7e368dc`: `roundColumns.css`,
   `columns.test.tsx`, RoundLog's `own` and `columns`, GuessLine's `bare`, the list rules in five
   style sheets, the sweep's two-column allowances; `GameWeb.layout` is required); the admin
   pages' lists `.sk-plain-list` (`bae468e`); the result's "Next round" list in the kit's
   ScrollBox with "More below" (`7e368dc`).
7. **Pinned row** (`9d710da`): `SceneRanking` leaves the pinned copy out when the own row is the
   list's first; unit-tested; spec 02, 02b, 02c, 02d.

Also: Target's "Hint" tag at the 14 px floor (`7b40be5`); the build badge's parts never break
inside (`89bc71b`); Mind Games at 1024 × 600: "+N more" inside the table's top padding and
"✓ Your choice" on the card's foot, so no name is cut (`1aba71b`).

### Checks

- Locally (tier 1): prettier and eslint of the touched files, typecheck and unit tests of the
  touched packages; journeys 22, 33, 42 and 48 once each in Chromium while fixing; throw-away
  measurement specs (deleted); `pnpm audit --audit-level high`: no high finding.
- The five games' browser specs: in the draft PR's e2e job (Chromium), green on the last code push.
- Sweep (full): 47839362011 on `3f2f722` red (Bomb 232: the timer's display size and the phone's
  names; Safecracker 4: with Players at 1024 × 600; Target 12: "Log (N)" in the bar), fixed in
  `064fea0`, `62fc804`, `6548df2`; then 47851515465 on `6548df2` **green**. Two full runs: the
  second because the fix changed the build badge, a part of every screen.
- PR CI: feat/mind-games-table 47814537360 on `9267af1` green; feat/game-scenes 47849533800 on
  `6548df2` green, then 47857189312 on `7d3d251` green (the last code push; the sheet's push is docs only).
- sk-compare (kit 0.56.0, base origin/master): 66 changed, 16 unchanged, 6 not comparable; images
  in `SeasonalCompare/mini-games/0.56.0/` on the owner's machine, kept until the merge.
- Pictures: `shots/2026-12-07-c`, first taken on `3f2f722` (`80baf5b`), they showed the bomb too
  small on a phone with its badges overlapping, names far from the cables at 1920 × 1000, and Mind
  Games' "+23 more" and own name cut at 1024 × 600 (all fixed above); retaken on `6548df2`
  (`f985e6d`, a second commit on the same branch): no page scroll and no object scroll anywhere;
  the bomb whole at 1280 × 720 and 1920 × 1000 with its tags beside their cables; one new defect,
  Mind Games' "✓ Your choice" pill over Spring's "1 pt" at 1024 × 600 (the previous fix had
  centred it on the button's foot), fixed in `7d3d251` (the pill hangs in the flights' band;
  measured at 1024 × 600 ± Players, 1280 × 720, 1366 × 768, 1920 × 1000: over neither "1 pt" nor
  the count, the table inside the scene) and re-checked with the sweep's probe and floors,
  47857178703 on `7d3d251`: green.
- Left in the pictures, as detail for the owner: Bomb on a 390 × 844 phone draws the bomb about
  75 px high (the cut marks beside badges 1 and 2 are small); Target's ranking rows wrap "1 try"
  in some rows, and its hint breaks "rows 11-" / "20"; Guess The Number's "Just in" puts one
  row's comment beside the name and the others' under it; Mind Games' feed head wraps to two
  lines at 1024 × 600; the result at 844 × 480 shows the first three (K138) without the own row.

### Owner's questions (fix round), with a proposal

1. Seasonal Target at 375 × 367 (a phone with its keyboard open): the hint plaque alone is taller
   than the object's row, so the board has no room; the input must stay on screen (O111, T394).
   Proposal: under 400 px high the hint becomes a one-line "Hint" button with a sheet, like
   "Fallen (N)".
2. Guess The Number at 1024 × 600 with the Players panel: if both newest "Just in" rows are two
   lines, the floor of two rows needs about 14 px more than the box. Proposal: accept (the measured
   rounds fit); otherwise a floor of one row at that size only.
3. The build badge marks a tree with uncommitted changes with `*`. Proposal: keep it (T346).
4. Bomb at 1024 × 600 with the Players panel shows no whole ranking row under the own row (no
   floor is declared at that size). Proposal: accept; the own row is whole and the list scrolls.
5. Bomb on a phone (390 × 844): the drawing is about 75 px high beside the slots, the colour
   buttons and the ranking's floor of 3 rows. Proposal: on a phone the ranking's floor is 2 rows
   while the bomb has a cut to show, so the drawing can grow to about 120 px.
6. The result at 844 × 480 shows the first three (K138) and not the own row. Proposal: the own
   row stuck to the standings box's foot, as Mind Games' result does (O207).

### Kit findings (fix round)

- The sweep's cut-text check compares a text's advance box (Range rectangles) with its clipping
  box's border box (`dist/testing/probeBase.js:18-48`, `probeRules.js:6-22`), so ink overhanging
  by 1 to 2 px and a clip at the padding box are never reported (the "N choices" clip). Proposal:
  widen the text box by the font's ink and compare with the padding box, as journey 48 now does.

### Noticed, left alone

- `e2e/sweepScreens.ts` keeps exemptions for `[guess-list]` comments; Mind Games still has that
  list, so they may be live; to be checked with the next sweep's report.
- No game uses the `board` round layout as its round layout any more (Target is a scene; its
  result keeps `resultLayout: 'board'`).
- Vite 8's lock file can be taken for live when Windows reuses its PID (a local test run waited).

### Lines (fix round; before is master's merge base, after the branch's tip)

feat/mind-games-table at `9267af1`, the files the fix round touched:

| File                                   | Before | After |
| -------------------------------------- | -----: | ----: |
| apps/web/buildBadge.ts                 |      - |    61 |
| apps/web/src/round/roundLog.css        |    300 |   300 |
| apps/web/src/round/roundSplit.css      |     64 |   254 |
| apps/web/src/shell/BuildBadge.tsx      |     42 |    71 |
| apps/web/src/shell/buildBadge.test.tsx |     36 |    56 |
| apps/web/tsconfig.json                 |     18 |    18 |
| apps/web/vite.config.ts                |    128 |   104 |
| docs/spec/09-testing-strategy.md       |    288 |   288 |
| docs/spec/10-repository-structure.md   |    175 |   175 |
| e2e/buildBadge.spec.ts                 |     97 |    98 |
| e2e/fit.spec.ts                        |    117 |   164 |

feat/game-scenes at `7d3d251`, the files changed since part B's sheet (`398755a`; with the merge
of part A's fix round); `-` is a file that does not exist on that side:

| File                                        | Before | After |
| ------------------------------------------- | -----: | ----: |
| apps/admin/src/abuse/AbusePage.tsx          |    123 |   123 |
| apps/admin/src/seasons/SeasonsPage.tsx      |    137 |   140 |
| apps/web/buildBadge.ts                      |      - |    61 |
| apps/web/src/match/DockedMatch.tsx          |     94 |    94 |
| apps/web/src/match/WaitingArea.tsx          |    176 |   179 |
| apps/web/src/match/docked.css               |    285 |   221 |
| apps/web/src/match/dockedResult.test.ts     |     69 |    55 |
| apps/web/src/match/waiting.css              |     90 |    97 |
| apps/web/src/round/FocusShell.tsx           |    159 |   163 |
| apps/web/src/round/GuessLine.tsx            |    255 |   253 |
| apps/web/src/round/InfoParts.tsx            |    137 |   143 |
| apps/web/src/round/InputRow.tsx             |    164 |   168 |
| apps/web/src/round/PlayerName.tsx           |     56 |    56 |
| apps/web/src/round/ResultScreen.tsx         |    232 |   234 |
| apps/web/src/round/RoundBody.tsx            |    205 |   215 |
| apps/web/src/round/RoundLog.tsx             |    207 |   204 |
| apps/web/src/round/RoundScreen.tsx          |    127 |   132 |
| apps/web/src/round/closest.css              |    106 |   105 |
| apps/web/src/round/columns.test.tsx         |    153 |     - |
| apps/web/src/round/fakes.ts                 |     94 |   155 |
| apps/web/src/round/largeText.css            |    200 |   200 |
| apps/web/src/round/largeTextResult.css      |    223 |   244 |
| apps/web/src/round/layout.test.tsx          |    173 |   198 |
| apps/web/src/round/log.test.tsx             |    228 |   218 |
| apps/web/src/round/result.css               |    221 |   244 |
| apps/web/src/round/round.css                |    209 |   188 |
| apps/web/src/round/round.test.tsx           |    230 |   225 |
| apps/web/src/round/roundColumns.css         |     41 |     - |
| apps/web/src/round/roundLog.css             |    300 |   293 |
| apps/web/src/round/roundScene.css           |      - |   206 |
| apps/web/src/round/roundSplit.css           |     64 |   254 |
| apps/web/src/round/rows.test.tsx            |    155 |   143 |
| apps/web/src/shell/BuildBadge.tsx           |     42 |    80 |
| apps/web/src/shell/buildBadge.css           |     31 |    38 |
| apps/web/src/shell/buildBadge.test.tsx      |     36 |    56 |
| apps/web/tsconfig.json                      |     18 |    18 |
| apps/web/vite.config.ts                     |    128 |   104 |
| docs/BACKLOG.md                             |    301 |   303 |
| docs/DECISIONS.md                           |    729 |   741 |
| docs/OPEN.md                                |     46 |    50 |
| docs/spec/02-game-guess-the-number.md       |    307 |   323 |
| docs/spec/02b-game-safecracker.md           |    151 |   159 |
| docs/spec/02c-game-bomb-defusal.md          |    146 |   155 |
| docs/spec/02d-game-seasonal-target.md       |    210 |   214 |
| docs/spec/04-software-architecture.md       |    359 |   362 |
| docs/spec/09-testing-strategy.md            |    288 |   288 |
| docs/spec/10-repository-structure.md        |    175 |   175 |
| e2e/bombDefusal.spec.ts                     |    107 |   142 |
| e2e/bombPicker.spec.ts                      |    109 |   111 |
| e2e/buildBadge.spec.ts                      |     97 |    98 |
| e2e/fit.spec.ts                             |    117 |   168 |
| e2e/focus.spec.ts                           |    303 |   230 |
| e2e/play.ts                                 |    263 |   279 |
| e2e/rounds.spec.ts                          |    153 |   169 |
| e2e/safecracker.spec.ts                     |     88 |    92 |
| e2e/sweepLooks.ts                           |     56 |   153 |
| e2e/sweepScreens.ts                         |    294 |   256 |
| e2e/target.spec.ts                          |    187 |   227 |
| games/bomb-defusal/package.json             |     28 |    30 |
| games/bomb-defusal/web/BombArt.tsx          |      - |   133 |
| games/bomb-defusal/web/BombFacts.tsx        |      - |    69 |
| games/bomb-defusal/web/BombSvg.tsx          |      - |   232 |
| games/bomb-defusal/web/Bunker.tsx           |      - |    79 |
| games/bomb-defusal/web/bombArt.css          |      - |   220 |
| games/bomb-defusal/web/bombClock.ts         |      - |    51 |
| games/bomb-defusal/web/bombGeometry.test.ts |      - |   118 |
| games/bomb-defusal/web/bombGeometry.ts      |      - |   170 |
| games/bomb-defusal/web/bombMotion.css       |      - |    85 |
| games/bomb-defusal/web/bombSvg.css          |      - |   100 |
| games/bomb-defusal/web/bunker.css           |      - |   153 |
| games/bomb-defusal/web/bunker.test.tsx      |      - |   188 |
| games/bomb-defusal/web/index.ts             |     31 |    42 |
| games/bomb-defusal/web/panels.tsx           |     91 |    78 |
| games/bomb-defusal/web/text.ts              |    207 |   207 |
| games/guess-the-number/web/JustIn.tsx       |      - |    76 |
| games/guess-the-number/web/index.ts         |     25 |    30 |
| games/guess-the-number/web/studio.css       |      - |   295 |
| games/guess-the-number/web/studioFit.css    |      - |   126 |
| games/guess-the-number/web/studioLists.css  |      - |   133 |
| games/guess-the-number/web/useRowsFloor.ts  |      - |    62 |
| games/mind-games/web/cardText.css           |      - |   254 |
| games/mind-games/web/table.css              |      - |   265 |
| games/registry/web/index.ts                 |    113 |   128 |
| games/safecracker/web/RankLine.tsx          |      - |   112 |
| games/safecracker/web/vault.css             |      - |   281 |
| games/safecracker/web/vaultParts.css        |      - |   196 |
| games/seasonal-target/web/index.ts          |     39 |    45 |
| games/seasonal-target/web/tiles.css         |    248 |   245 |
| packages/game-sdk/src/web.ts                |    247 |   267 |
| packages/ui/src/scene/SceneFrame.tsx        |      - |   107 |
| packages/ui/src/scene/SceneRanking.tsx      |      - |   100 |
| packages/ui/src/scene/sceneFrame.css        |      - |   258 |
| packages/ui/src/scene/sceneFrame.test.tsx   |      - |   140 |
| packages/ui/src/tokens.css                  |     58 |    58 |
| pnpm-lock.yaml                              |   6036 |  6311 |

## Round 6 (2026-12-07, owner decisions F1 to F4, DECISIONS O210)

F1 on `feat/mind-games-table` (draft PR #67), then merged into `feat/game-scenes` (draft PR #69);
F2 to F4 on `feat/game-scenes`. Nothing merged into master.

### Per item

1. **F1, Mind Games' cards in the draft's proportions** (`33ed752`): the table is a 2:1 oval
   (`--smg-table-ratio: 2`) sized by container queries, as wide as the scene allows and never
   taller than its box (`table.css`); the felt is a grid with the clock above and the cards in
   its middle row, the cards sized in the oval's width (`cqw`, a floor of 5.5 rem so a name line
   never wraps; `cardText.css`), so they never grow to fill the felt. Flights run an L-path
   along the open felt: up or down from the seat to the row above or below the cards, across,
   then into the card (`flights.ts` `viaY`, `bandLayout.ts` `rowsOf`, `flights.css`
   `mg-fly-via`; unit-tested in `chipOrigins.test.ts`). `--mg-keep` and the slant follow
   (`look.css`, `scene.css`). Journey 44 (`f8ff36b`): with cards about 86 px wide one name fits
   a card, two side by side do not, so in the hidden round no card got a lone first choice and
   the test's last check ("some first choice flies with a name") depended on chance; it now asks
   that first choices carry their names on the desktop (shown, or dropped only for room, the
   probe's `names` check failing a lone flight whose name fits).
2. **F2, the 100 px strip** (`e5667a4`): `--sk-dock-low-height: 100px` at the root, and at a
   desktop width the match's dock takes it also where the kit keeps 190 px (760 px high and
   more; `apps/web/src/match/docked.css`); the old global 150 px rule is gone; the phone keeps
   its bar. `--game-chrome` follows the dock (`roundSplit.css`).
3. **F3, the height to the scenes** (`e5667a4`): every scene's box grows by what the strip gives
   up; Mind Games' figures and names grow with it (table below).
4. **F4** (`7eed646`, `cac0890`): Seasonal Target under 400 px high shows the hint as a one-line
   "Hint" button with a sheet and Close (`HintNote.tsx`, `hint.css`, unit-tested); "Just in"
   keeps its two whole rows, scrolling in its box (as built); Bomb Defusal on a phone shows two
   ranking rows while a wire is cut (`bunker.css`, the sweep's floor `phone: 2`); the result at
   844 × 480 shows the viewer's own row after the first three (`ResultParts.tsx`,
   `result.css`): see the owner's question 3; the build badge's `*` and Bomb's list at
   1024 × 600 with Players stay as they are.

### Measurements (Mind Games, 30 bots, Chromium, light)

| Window    | Oval    | Card    | Card / felt height | Figure            | Seated        |
| --------- | ------- | ------- | -----------------: | ----------------- | ------------- |
| 1920x1000 | 830x415 | 120x190 |               49 % | 64 px             | 30            |
| 1440x860  | 630x315 | 90x146  |               51 % | 50 px             | 30            |
| 1366x768  | 570x285 | 88x138  |               54 % | 43 px (39 before) | 30            |
| 1280x720  | 570x285 | 88x139  |               53 % | 33 px (36 before) | 30            |
| 1024x600  | 405x237 | 77x157  |               72 % | 23 px (17 before) | 8 (as before) |

At every size: no flight path crosses another card, no page scroll, the strip 100 px, seat
names 14 px. With the Players panel open at 1280 × 720 the figures stand at the 0.85 rem floor
(as before).

### The sweep's findings

- Sweep 47890310970 on `803ca09` red, two findings:
  - the result at 844 × 480 (Guess The Number, Safecracker, Bomb Defusal): the pinned own row lay
    over the third placing ("2 of the first 3", K138);
  - Mind Games' card names on the table at 1599 to 1920 px wide: 14.6 and 18.7 px, off the type
    scale; they follow the card (F1), declared as an intended size (`e2e/sweepLooks.ts`, O210),
    as Seasonal Target's tiles (T137).
- `1922479` gave the placings' floor the pinned row's height; re-check 47897632306 (probe, floors):
  the first part 22 px past the screen ("head, the reveal's floor and three rows need 283 of
  323 px"): the box has about 30 px beyond the first three, less than the row and the fade.
- `cac0890`: the own row follows the third in the flow (not sticky), the placings taking their
  content's height before the reveal shares the rest; re-check 47925903612 (probe, floors): **green**.

### Checks

- Locally (tier 1): prettier and eslint of the touched files, typecheck and unit tests of the
  touched packages between items; throw-away measurement specs (deleted); `pnpm audit
--audit-level high`: no high finding. Renovate #68 unchanged since part B's look; #12, #60, #47
  left as told.
- The five games' browser specs: in the draft PRs' e2e jobs (Chromium).
- PR CI: feat/mind-games-table 47880960449 on `33ed752` red (journey 44, above), then
  47891811218 on `f8ff36b` **green**; feat/game-scenes 47897632323 on `1922479` **green**; on `cac0890` the run
  (47900024063) failed to start while GitHub's API limit was used up, and the push carrying this
  sheet runs it again (its id in the hand-over message).
- Sweep: one full run (47890310970) and two narrowed re-checks (probe and floors), as above;
  a first try of the second re-check, 47899807513, never left GitHub's queue and does not count.
- sk-compare (once, against master): 60 screens changed, 22 unchanged, 6 not comparable; the
  images in `SeasonalCompare/mini-games/0.56.0/` on the owner's machine, kept until the merge.
- Pictures: on the orphan branch `shots/2026-12-07-d`, taken from the website-mode preview on
  the tip carrying this sheet, light mode; what each shows and what was wrong in its
  `play-through.txt`.

### Owner's questions (round 6), with a proposal

1. F1 against F3 at 1280 × 720: the draft's 640 × 320 table and larger figures do not both fit
   the scene's 467 px; the split chosen gives a 570 × 285 table (cards 88 × 139, 53 % of the
   felt) and figures of 33 px against 36 before. Proposal: keep it; if the figures matter more, a
   table of 520 × 260 gives them about 40 px.
2. At 1024 × 600 a card is 72 % of the felt's height (77 × 157), above F1's 45 %: the name, the
   points and the count at the 14 px floor need that height in a 237 px oval. Proposal: accept at
   that size only.
3. F4's own row "pinned at the foot" at 844 × 480: the placings box has about 30 px beyond the
   head, the reveal's floor and the first three, less than one row, so a row stuck to the foot
   lies over the third (K138) or pushes the first part off the screen. Built instead: the own row
   follows the third and shows whenever it fits, scrolling in after it where it does not.
   Proposal: keep it; to have it always in sight, the reveal's floor would drop from 4 rem to
   about 2.5 rem in that window.
4. The lobby under 760 px high now has the kit's 100 px strip as well (the old 150 px rule also
   covered it). Proposal: keep it, as F2 says "every game at every desktop size".

### Kit findings (round 6)

- The kit has no per-game setting for the docked strip's height at 760 px high and more
  (`css/dock.css:83-96`): `--sk-dock-low-height` applies only below that, so a game that wants
  the low strip everywhere overrides `--sk-dock-height` on its own dock. Proposal: a
  `--sk-dock-height-tall` (or a `data-sk-dock="low"` switch) read at every height.

### Noticed, left alone

- `gh run watch` polls every 3 s; two long sweeps waited on at once used up the API's hourly
  limit (a watch ended with exit 1 while the run went on). A longer `--interval` would avoid it.

### Lines (round 6; before is master's merge base, after the branch's tip)

feat/mind-games-table at `f8ff36b`:

| File                                     | Before | After |
| ---------------------------------------- | -----: | ----: |
| docs/BACKLOG.md                          |    301 |   302 |
| docs/DECISIONS.md                        |    729 |   740 |
| docs/OPEN.md                             |     46 |    50 |
| docs/spec/02e-game-mind-games.md         |    223 |   239 |
| e2e/mindGamesFlights.spec.ts             |    113 |   117 |
| games/mind-games/web/FlightBand.tsx      |    268 |   284 |
| games/mind-games/web/bandLayout.ts       |      - |    91 |
| games/mind-games/web/cardText.css        |      - |   271 |
| games/mind-games/web/chipOrigins.test.ts |      - |   109 |
| games/mind-games/web/flights.css         |    226 |   267 |
| games/mind-games/web/flights.ts          |    264 |   299 |
| games/mind-games/web/look.css            |      - |    55 |
| games/mind-games/web/table.css           |      - |   279 |
| packages/ui/src/scene/scene.css          |      - |   145 |

feat/game-scenes at `cac0890` (every file the branch changed against master, rounds 1 to 6;
`-` is a file not on master; the docs before this sheet's commit):

| File                                      | Before | After |
| ----------------------------------------- | -----: | ----: |
| apps/web/src/match/docked.css             |    285 |   235 |
| apps/web/src/round/ResultParts.tsx        |    250 |   272 |
| apps/web/src/round/placings.test.tsx      |    120 |   124 |
| apps/web/src/round/result.css             |    221 |   271 |
| apps/web/src/round/roundSplit.css         |     64 |   254 |
| apps/web/src/shell/pageFits.css           |     63 |    64 |
| docs/BACKLOG.md                           |    301 |   303 |
| docs/DECISIONS.md                         |    729 |   742 |
| docs/OPEN.md                              |     46 |    51 |
| docs/spec/02-game-guess-the-number.md     |    307 |   323 |
| docs/spec/02b-game-safecracker.md         |    151 |   159 |
| docs/spec/02c-game-bomb-defusal.md        |    146 |   155 |
| docs/spec/02d-game-seasonal-target.md     |    210 |   214 |
| docs/spec/02e-game-mind-games.md          |    223 |   239 |
| e2e/mindGamesFlights.spec.ts              |    113 |   117 |
| e2e/sweepLooks.ts                         |     56 |   156 |
| games/bomb-defusal/web/bunker.css         |      - |   160 |
| games/mind-games/web/FlightBand.tsx       |    268 |   284 |
| games/mind-games/web/bandLayout.ts        |      - |    99 |
| games/mind-games/web/cardText.css         |      - |   277 |
| games/mind-games/web/chipOrigins.test.ts  |      - |   109 |
| games/mind-games/web/flights.css          |    226 |   267 |
| games/mind-games/web/flights.ts           |    264 |   299 |
| games/mind-games/web/look.css             |      - |    55 |
| games/mind-games/web/table.css            |      - |   287 |
| games/seasonal-target/web/GridLines.tsx   |      - |    70 |
| games/seasonal-target/web/HintNote.tsx    |      - |    53 |
| games/seasonal-target/web/hint.css        |      - |    48 |
| games/seasonal-target/web/panels.test.tsx |    278 |   294 |
| games/seasonal-target/web/room.css        |      - |   234 |
| packages/ui/src/scene/scene.css           |      - |   146 |

## Round 7 (2026-12-07/08, owner decisions H1 to H5, DECISIONS O211)

One composition per game, designed at 1280 × 720 and scaled as a whole at every desktop size.
Mind Games first on `feat/mind-games-table` (H1 to H3, fix 1; `b19ead5`), merged into
`feat/game-scenes` (`ad3e7e5`), then H5 and fix 2 there.

### Per item

- **H1, the platform's composition** (`apps/web/src/round/useComposition.ts`, `composition.css`):
  the frame gives `[data-composition]` its scale, the smaller of the frame's width and height over
  the reference's, at least 0.6, above 1 on a larger window; the picture is written in real
  lengths (`--u`, the picture's rem; `--scene-text`, 20 px at the reference, never under 14 px;
  the kit's space and font tokens restated in `u`), not a zoom or transform, so the kit's probe
  measures what is shown. A child of the picture gets `--fit: 1`, so nothing is scaled twice.
  The picture is centred on empty ground. The docked chat strip and the input bar are outside it.
- **Mind Games** (H1 to H3, fix 1): the table, the cards, the seats, the standings and the feed in
  the picture (reference 76.5 × 29.1875 rem, 1224 × 467 px over the 100 px strip); the
  per-height rules, round 6's large cards at 1024 × 600, the level names and D2's seat cut are
  gone; 30 seats at every size, "+N more" from the 31st (`ringMath.ts`); a flight's coin and
  "×N" are laid out at the picture's scale (`bandLayout.ts` `unitOf`, `FlightBand.tsx`), so a
  landed count covers no card text (fix 1); `flightTimes.ts` split from `flights.ts` (300 lines).
- **H5, the four guessing games:** the shared frame (`packages/ui/src/scene`) is the picture
  (`useSceneView`, new; Mind Games' `useScene` now wraps it): standings 12, object, ranking 26 of
  the reference's rem, 1224 × 410 px; the games' sizes in `u`. Bomb Defusal's input is two rows,
  so its reference height is its stage's, 1224 × 341 px (21.3125 rem); Seasonal Target keeps its
  chat as a button, so its reference is its room's 1216 × 530 px (76 × 33.125 rem). The per-size switches
  (the scene box under 48 rem, Safecracker's and Bomb's 640 px blocks, Bomb's short wire names,
  the 680 px head at the input bar's end, Guess's low-box blocks) now hold only where there is no
  picture: a large text size (a root of 26 px or more). Target's "Hint" tag takes the picture's
  text (20 px at the reference).
- **H4:** the phone keeps its layout (the picture only from 900 px wide, landscape, as the kit's
  dock).
- **Fix 2:** the result's slim bar on a phone puts its buttons on a second row, right-aligned,
  where they do not fit (`apps/web/src/match/match.css`); at 390 × 844 and 320 × 568 "Host",
  "Back to the call" and "Play" are whole, no side scroll.

### Scale and smallest text per game and size (Chromium, light, 30 bots, `logs/measure7.mjs`)

Smallest text measured inside the picture; the texts that follow a tile or a drawing keep their
sweep exemptions (Target's player tag T196, Bomb's timer O209).

| Game             | 1024 × 600      | 1280 × 720 | 1366 × 768    | 1920 × 1000     |
| ---------------- | --------------- | ---------- | ------------- | --------------- |
| Mind Games       | 0.743, 14.86 px | 1, 20 px   | –             | 1.522, 30.44 px |
| Guess The Number | 0.707, 14.14 px | 1, 20 px   | 1.07, 21.4 px | 1.522, 30.44 px |
| Safecracker      | 0.707, 14.14 px | 1, 20 px   | 1.07, 21.4 px | 1.522, 30.44 px |
| Bomb Defusal     | 0.648, 14.0 px  | 1, 20 px   | 1.07, 21.4 px | 1.522, 30.44 px |
| Seasonal Target  | 0.675, 14.0 px  | 1, 20 px   | –             | 1.526, 30.52 px |

No page scroll and no side scroll at any of these sizes; Mind Games seats 30 and shows "+1 more"
(31 players with the host) at each; no landed "×N" over card text. A name label crossing a card's
"1 pt" while a flight descends remains (owner question below).

### Owner's questions (round 7), with a proposal

1. **Mind Games with a panel open:** the panel lies over the picture's right part (the feed), the
   picture keeping its scale. Proposal: keep it; the panel is a moment's look.
2. **The guessing games with a panel open** at 1024 × 600 or 900 px wide: the panel stays a column
   beside the scene (O48), the picture scales to the narrower frame and, below the floor 0.6, the
   scene's box scrolls. Proposal: keep it (kit O111's semantics), or let the panel lie over the
   ranking as in Mind Games.
3. **The reference text is 20 px** (raised from 16 px so 1024 × 600 keeps 14 px). Proposal: keep.
4. **A 20 px root font** (the kit's larger text, under 26 px) is neutralised inside the picture,
   which scales by the window; from 26 px on there is no picture. Proposal: keep.
5. **A name label crossing "1 pt"** on a card while its flight descends (about 0.3 s). Proposal:
   keep; it lands clear.
6. **The phase strip and "Hide my switches"** stay at their own size outside or over the corner of
   the picture. Proposal: keep (44 px targets).
7. **Target's player tag on a tile** (T196) stays tile-sized, under 14 px at small sizes; a 14 px
   tag cannot fit an 18 px tile. Proposal: keep the exemption.
8. **The reference height differs per branch** (Mind Games 417 px on `feat/mind-games-table`, 467 px
   on `feat/game-scenes`, where the chat strip is 100 px). Proposal: none needed; the merge of
   `feat/game-scenes` carries 467.

### Kit findings (round 7)

- `useFitScale` only shrinks (a scale above 1 is the game's own); `FIT_FLOORS` is not exported.
- The probe's `allowedSizes` accepts only a scale under 1, and the probe is not zoom-aware (the
  reason for real lengths over a zoom).
- `fit.css`'s `--sk-fit-*` are recomputed from the root's tokens, so a scaled picture restates
  them.

### Noticed, left alone

- Target's head wraps its buttons onto a second line at 1024 × 600 (outside the picture, as
  before).

### The first CI run's and the sweep's findings (on `8eea077`), and their fixes

- CI 47960224721 red: journey 34 (Seasonal Target's tags: no tag on a tile) and journeys 22,
  24, 25, 26 ("ranking rows in view" 3 of 4 at 1280 × 720). Causes: Target has no chat strip,
  so its scene at 1280 × 720 is 1216 × 530 px, but the shared reference (410 px high) left its
  board's tiles at 16 px, under the 20 px a tag needs; the ranking's 20 px rows took two lines,
  the own row three, so the box held 3 rows (4 locally, 3 with CI's wider Linux font). Fixes:
  Target's own reference (76 × 33.125 rem, tiles 22.4 px); the picture's ranking 26 rem wide,
  its rows on lines of 1.2, its padding and the own row's margin a quarter rem (room for 4.8
  rows in Guess The Number, 4.2 in Bomb Defusal's lower picture).
- Sweep 47960284322 red, three groups: (1) Guess The Number's and Bomb Defusal's ranking "0 of
  the first 4" at 1280 × 720, the same cause (the kit brings the fourth row into view and counts
  from the first); (2) Mind Games' "dev-host" cut on its seat and in the standings at every
  size, and the bottom seat's name past the picture's edge: names may now be 6 rem (96 px)
  long, the seats' room round the oval grown to match, the standings 13 rem, the table 14 rem
  in from each side (the cards still fit); (3) at the 32 px root, Mind Games' info column at
  40 px, outside the tokens: the picture's text now applies only beside a picture (the column
  carrying its scale), so without one each line keeps its token.
- CI 47965609118 on `110eaf4`: one finding left, journey 26 (Bomb Defusal, 3 of 4 rows). The
  journey's player has a long name (188 px): on the own row the name, "(you)" and "BOOM" filled the
  first line, the tries took a second and the chips a third. Fix: Bomb's ranking 28 rem wide, the
  tries at the end of the chips' line (after a break, without a line gap), so every row is two
  lines (51 px; room for 4.2 rows). Reproduced and checked with the one journey locally. A first
  local try ran without `--no-deps`, so Playwright ran the timing project's dependencies, every
  spec in three browsers (29.7 min), against the rule; its results were not used.
- Sweep re-check 47965639293 (probe and floors) on `110eaf4`: green.
- sk-compare (kit 0.56.0, against master, captured from the working tree while `8eea077` was
  being checked): 72 screens changed, 16 unchanged, 0 not comparable; the images in
  `SeasonalCompare/mini-games/0.56.0/` on the owner's machine, kept until the merge.
- CI 47974057014 on `9059553`: green. Sweep re-check 47974073124 (probe and floors): green.
- The pictures on `9059553` showed fix 1's defect in mid-air: a group's "×3" flying along the row
  below the cards lay on "30 s ago" (the felt under the cards is narrow, the label over the coin).
  Fix: a flight on that row carries `data-row="below"` (./FlightBand), and its label stays under
  the coin until just before it lands (./flights.css). Measured again at 1024 × 600, 1280 × 720
  and 1920 × 1000 (`logs/measure7.mjs`, the labels sampled through the flights): no "×N" over a
  card's text; names still cross "1 pt" on the top line while descending (owner question 5).
  Mind Games' unit tests (129) green.

- CI 47976518657 on `2ef45cf` (the flight label): red, journey 44 only: its check still wanted
  every label above its coin ("×3" at 0.05 … 0.9: not above its coin). Fix (`39fe2f6`): the check
  (e2e/flightChecks.ts `height`) wants a lower-row flight's label under its coin until 88 % of the
  flight and above it at the landing; specs 02e §11.1 point 5 and 09 (journey 44) say so. The one
  journey locally: the label checks green; two timing checks ("leftover", "standing") red on this
  machine while the preview ran beside it, not on CI.
- CI 47978636770 on `39fe2f6`: green.

### Hand-over

- The pictures: `shots/2026-12-07-e` (orphan branch, eight pictures and `play-through.txt`), taken
  from the preview on `2ef45cf`. Looked at: nothing wrong. Only a flying coin passes over a card's
  text for a moment; the "×N" label never does.
- Full runs in this round: one full sweep (47960284322), two narrowed re-checks (probe and floors,
  47965639293 and 47974073124), one sk-compare (kit 0.56.0) and one local e2e run by mistake (above);
  the draft PRs' CI on every push.
- The preview runs on the branch's final tip (127.0.0.1 only), with five fresh not-started matches
  with the seed "look", 30 bots each; their codes and the badge are in the hand-over message.
- Files over 300 lines: `.claude/hooks/command-guard.mjs` (368) is a kit part (adopted with kit
  v0.53.0, `ff0f03a`); the rest over 300 are docs, recorded data and the lockfile.

### Lines per file against master

feat/mind-games-table (`b19ead5`); "–" means the file does not exist on that side.

| File                                            | master | after |
| ----------------------------------------------- | ------ | ----- |
| .claude/hooks/command-guard.mjs                 | 300    | 368   |
| .github/workflows/ci.yml                        | 249    | 249   |
| .github/workflows/release.yml                   | 88     | 88    |
| apps/admin/package.json                         | 29     | 29    |
| apps/server/package.json                        | 46     | 46    |
| apps/server/src/http/routes/matches.ts          | 300    | 300   |
| apps/server/src/league/boards.ts                | 212    | 253   |
| apps/server/src/league/openingStandings.test.ts | –      | 36    |
| apps/server/src/league/standingsTies.test.ts    | –      | 50    |
| apps/web/buildBadge.ts                          | –      | 61    |
| apps/web/package.json                           | 32     | 32    |
| apps/web/src/match/NextRound.tsx                | 53     | 55    |
| apps/web/src/match/docked.css                   | 285    | 217   |
| apps/web/src/match/nextRound.css                | –      | 83    |
| apps/web/src/round/InfoParts.tsx                | 137    | 140   |
| apps/web/src/round/InputRow.tsx                 | 164    | 168   |
| apps/web/src/round/ResultScreen.tsx             | 232    | 233   |
| apps/web/src/round/RoundBody.tsx                | 205    | 240   |
| apps/web/src/round/RoundScreen.tsx              | 127    | 130   |
| apps/web/src/round/RoundStandings.tsx           | 118    | 108   |
| apps/web/src/round/composition.css              | –      | 40    |
| apps/web/src/round/composition.test.ts          | –      | 34    |
| apps/web/src/round/dock.test.tsx                | 107    | 114   |
| apps/web/src/round/largeText.css                | 200    | 196   |
| apps/web/src/round/largeTextResult.css          | 223    | 251   |
| apps/web/src/round/ownResult.test.tsx           | 150    | 145   |
| apps/web/src/round/resultLines.css              | –      | 71    |
| apps/web/src/round/resultOwn.css                | 293    | 300   |
| apps/web/src/round/roundLog.css                 | 300    | 300   |
| apps/web/src/round/roundSplit.css               | 64     | 245   |
| apps/web/src/round/useComposition.ts            | –      | 128   |
| apps/web/src/shell/BuildBadge.tsx               | 42     | 71    |
| apps/web/src/shell/buildBadge.css               | 31     | 33    |
| apps/web/src/shell/buildBadge.test.tsx          | 36     | 56    |
| apps/web/tsconfig.json                          | 18     | 18    |
| apps/web/vite.config.ts                         | 128    | 104   |
| docs/BACKLOG.md                                 | 301    | 302   |
| docs/DECISIONS.md                               | 729    | 741   |
| docs/NIGHT-2026-12-06-mind-games-table.md       | –      | 117   |
| docs/NIGHT-2026-12-07-mind-games-scene.md       | –      | 382   |
| docs/NIGHT-2026-12-07b-scenes.md                | –      | 247   |
| docs/OPEN.md                                    | 46     | 51    |
| docs/spec/02e-game-mind-games.md                | 223    | 239   |
| docs/spec/04-software-architecture.md           | 359    | 359   |
| docs/spec/09-testing-strategy.md                | 288    | 288   |
| docs/spec/10-repository-structure.md            | 175    | 175   |
| e2e/buildBadge.spec.ts                          | 97     | 98    |
| e2e/commandGuard.check.ts                       | 136    | 146   |
| e2e/fit.spec.ts                                 | 117    | 164   |
| e2e/focus.spec.ts                               | 303    | 303   |
| e2e/mindGames.spec.ts                           | 284    | 284   |
| e2e/mindGamesFlights.spec.ts                    | 113    | 117   |
| e2e/sweepLooks.ts                               | 56     | 59    |
| eslint.config.js                                | 158    | 164   |
| games/guess-the-number/package.json             | 30     | 30    |
| games/mind-games/package.json                   | 30     | 31    |
| games/mind-games/src/choices.ts                 | 57     | 61    |
| games/mind-games/src/views.test.ts              | 99     | 135   |
| games/mind-games/src/views.ts                   | 164    | 191   |
| games/mind-games/web/ChoiceButtons.tsx          | 164    | 197   |
| games/mind-games/web/FeedPanels.tsx             | 87     | 83    |
| games/mind-games/web/FlightBand.test.tsx        | 167    | 168   |
| games/mind-games/web/FlightBand.tsx             | 268    | 285   |
| games/mind-games/web/MindInput.tsx              | 133    | 135   |
| games/mind-games/web/PrefsPanel.tsx             | 134    | 140   |
| games/mind-games/web/Scene.tsx                  | –      | 113   |
| games/mind-games/web/Standings.tsx              | –      | 52    |
| games/mind-games/web/Table.tsx                  | –      | 70    |
| games/mind-games/web/WinnersPanel.tsx           | 199    | 94    |
| games/mind-games/web/bandLayout.ts              | –      | 102   |
| games/mind-games/web/cardText.css               | –      | 236   |
| games/mind-games/web/chipOrigins.test.ts        | –      | 109   |
| games/mind-games/web/chipOrigins.ts             | –      | 58    |
| games/mind-games/web/flightTimes.ts             | –      | 61    |
| games/mind-games/web/flights.css                | 226    | 270   |
| games/mind-games/web/flights.test.ts            | 238    | 230   |
| games/mind-games/web/flights.ts                 | 264    | 268   |
| games/mind-games/web/index.ts                   | 55     | 60    |
| games/mind-games/web/input.test.tsx             | 115    | 118   |
| games/mind-games/web/look.css                   | –      | 32    |
| games/mind-games/web/mind.css                   | 300    | 224   |
| games/mind-games/web/panels.test.tsx            | 132    | 132   |
| games/mind-games/web/phases.ts                  | 87     | 94    |
| games/mind-games/web/phoneScene.css             | –      | 71    |
| games/mind-games/web/prefs.css                  | 100    | 107   |
| games/mind-games/web/resultScene.css            | –      | 161   |
| games/mind-games/web/seats.test.ts              | –      | 99    |
| games/mind-games/web/seats.ts                   | –      | 69    |
| games/mind-games/web/standings.test.tsx         | –      | 42    |
| games/mind-games/web/table.css                  | –      | 236   |
| games/mind-games/web/useScene.ts                | –      | 54    |
| games/mind-games/web/winners.css                | 123    | 117   |
| games/mind-games/web/winners.test.tsx           | 128    | 73    |
| games/seasonal-target/package.json              | 32     | 32    |
| load/package.json                               | 15     | 15    |
| ops/lib/kitops.sh                               | 57     | 57    |
| package.json                                    | 45     | 45    |
| packages/game-sdk/src/index.ts                  | 108    | 109   |
| packages/game-sdk/src/web.ts                    | 247    | 259   |
| packages/ui/src/index.ts                        | 24     | 31    |
| packages/ui/src/scene/CheerRow.tsx              | –      | 91    |
| packages/ui/src/scene/Figure.tsx                | –      | 74    |
| packages/ui/src/scene/SceneTable.tsx            | –      | 34    |
| packages/ui/src/scene/SeatRing.tsx              | –      | 217   |
| packages/ui/src/scene/figure.css                | –      | 119   |
| packages/ui/src/scene/ringMath.test.ts          | –      | 114   |
| packages/ui/src/scene/ringMath.ts               | –      | 128   |
| packages/ui/src/scene/scene.css                 | –      | 115   |
| packages/ui/src/scene/seats.css                 | –      | 187   |
| packages/ui/src/scene/useBox.ts                 | –      | 65    |
| pnpm-lock.yaml                                  | 6036   | 5753  |

feat/game-scenes (`39fe2f6`; it holds the earlier rounds of this branch too).

| File                                            | master | after |
| ----------------------------------------------- | ------ | ----- |
| .claude/hooks/command-guard.mjs                 | 300    | 368   |
| .github/actions/setup/action.yml                | 21     | 21    |
| .github/workflows/ci.yml                        | 249    | 290   |
| .github/workflows/knip.yml                      | –      | 46    |
| .github/workflows/release.yml                   | 88     | 88    |
| .github/workflows/sweep.yml                     | 91     | 91    |
| CLAUDE.md                                       | 127    | 157   |
| apps/admin/package.json                         | 29     | 29    |
| apps/admin/src/abuse/AbusePage.tsx              | 123    | 123   |
| apps/admin/src/seasons/SeasonsPage.tsx          | 137    | 140   |
| apps/server/package.json                        | 46     | 46    |
| apps/server/src/http/routes/matches.ts          | 300    | 300   |
| apps/server/src/integration/webhookDelivery.ts  | 150    | 150   |
| apps/server/src/league/boards.ts                | 212    | 253   |
| apps/server/src/league/openingStandings.test.ts | –      | 36    |
| apps/server/src/league/standingsTies.test.ts    | –      | 50    |
| apps/server/test/specials.integration.test.ts   | 280    | 284   |
| apps/web/buildBadge.ts                          | –      | 61    |
| apps/web/package.json                           | 32     | 32    |
| apps/web/src/match/DockedMatch.tsx              | 94     | 94    |
| apps/web/src/match/NextRound.tsx                | 53     | 55    |
| apps/web/src/match/ResultBar.tsx                | 60     | 61    |
| apps/web/src/match/WaitingArea.tsx              | 176    | 179   |
| apps/web/src/match/docked.css                   | 285    | 235   |
| apps/web/src/match/dockedResult.test.ts         | 69     | 55    |
| apps/web/src/match/match.css                    | 196    | 203   |
| apps/web/src/match/nextRound.css                | –      | 83    |
| apps/web/src/match/waiting.css                  | 90     | 97    |
| apps/web/src/round/FocusShell.tsx               | 159    | 163   |
| apps/web/src/round/GuessLine.tsx                | 255    | 253   |
| apps/web/src/round/InfoParts.tsx                | 137    | 143   |
| apps/web/src/round/InputRow.tsx                 | 164    | 168   |
| apps/web/src/round/PlayerName.tsx               | 56     | 56    |
| apps/web/src/round/ResultParts.tsx              | 250    | 272   |
| apps/web/src/round/ResultScreen.tsx             | 232    | 234   |
| apps/web/src/round/RoundBody.tsx                | 205    | 238   |
| apps/web/src/round/RoundLog.tsx                 | 207    | 204   |
| apps/web/src/round/RoundScreen.tsx              | 127    | 133   |
| apps/web/src/round/RoundStandings.tsx           | 118    | 108   |
| apps/web/src/round/SceneHead.tsx                | –      | 45    |
| apps/web/src/round/closest.css                  | 106    | 105   |
| apps/web/src/round/columns.test.tsx             | 153    | –     |
| apps/web/src/round/composition.css              | –      | 67    |
| apps/web/src/round/composition.test.ts          | –      | 34    |
| apps/web/src/round/dock.test.tsx                | 107    | 114   |
| apps/web/src/round/fakes.ts                     | 94     | 155   |
| apps/web/src/round/largeText.css                | 200    | 200   |
| apps/web/src/round/largeTextResult.css          | 223    | 244   |
| apps/web/src/round/layout.test.tsx              | 173    | 198   |
| apps/web/src/round/log.test.tsx                 | 228    | 218   |
| apps/web/src/round/ownResult.test.tsx           | 150    | 145   |
| apps/web/src/round/placings.test.tsx            | 120    | 124   |
| apps/web/src/round/result.css                   | 221    | 271   |
| apps/web/src/round/resultLines.css              | –      | 71    |
| apps/web/src/round/resultOwn.css                | 293    | 300   |
| apps/web/src/round/round.css                    | 209    | 188   |
| apps/web/src/round/round.test.tsx               | 230    | 225   |
| apps/web/src/round/roundColumns.css             | 41     | –     |
| apps/web/src/round/roundLog.css                 | 300    | 293   |
| apps/web/src/round/roundScene.css               | –      | 212   |
| apps/web/src/round/roundSplit.css               | 64     | 251   |
| apps/web/src/round/rows.test.tsx                | 155    | 143   |
| apps/web/src/round/useComposition.ts            | –      | 128   |
| apps/web/src/shell/BuildBadge.tsx               | 42     | 80    |
| apps/web/src/shell/buildBadge.css               | 31     | 38    |
| apps/web/src/shell/buildBadge.test.tsx          | 36     | 56    |
| apps/web/src/shell/pageFits.css                 | 63     | 64    |
| apps/web/tsconfig.json                          | 18     | 18    |
| apps/web/vite.config.ts                         | 128    | 104   |
| docs/BACKLOG.md                                 | 301    | 303   |
| docs/DECISIONS.md                               | 729    | 743   |
| docs/NIGHT-2026-12-06-mind-games-table.md       | –      | 117   |
| docs/NIGHT-2026-12-07-mind-games-scene.md       | –      | 382   |
| docs/NIGHT-2026-12-07b-scenes.md                | –      | 1245  |
| docs/OPEN.md                                    | 46     | 52    |
| docs/spec/02-game-guess-the-number.md           | 307    | 324   |
| docs/spec/02b-game-safecracker.md               | 151    | 159   |
| docs/spec/02c-game-bomb-defusal.md              | 146    | 155   |
| docs/spec/02d-game-seasonal-target.md           | 210    | 214   |
| docs/spec/02e-game-mind-games.md                | 223    | 239   |
| docs/spec/04-software-architecture.md           | 359    | 362   |
| docs/spec/09-testing-strategy.md                | 288    | 288   |
| docs/spec/10-repository-structure.md            | 175    | 175   |
| e2e/bombDefusal.spec.ts                         | 107    | 142   |
| e2e/bombPicker.spec.ts                          | 109    | 111   |
| e2e/buildBadge.spec.ts                          | 97     | 98    |
| e2e/commandGuard.check.ts                       | 136    | 146   |
| e2e/contrast.ts                                 | 178    | 186   |
| e2e/fit.spec.ts                                 | 117    | 168   |
| e2e/flightChecks.ts                             | 200    | 215   |
| e2e/flightProbe.ts                              | 241    | 243   |
| e2e/focus.spec.ts                               | 303    | 230   |
| e2e/focusPanels.ts                              | –      | 112   |
| e2e/leafFall.spec.ts                            | 182    | 191   |
| e2e/mindGames.spec.ts                           | 284    | 284   |
| e2e/mindGamesFlights.spec.ts                    | 113    | 117   |
| e2e/play.ts                                     | 263    | 279   |
| e2e/players.spec.ts                             | 135    | 142   |
| e2e/range.spec.ts                               | 142    | 146   |
| e2e/results.spec.ts                             | 153    | 157   |
| e2e/rounds.spec.ts                              | 153    | 169   |
| e2e/safecracker.spec.ts                         | 88     | 92    |
| e2e/seasons.spec.ts                             | 218    | 218   |
| e2e/specials.spec.ts                            | 144    | 146   |
| e2e/sweepLooks.ts                               | 56     | 156   |
| e2e/sweepScreens.ts                             | 294    | 256   |
| e2e/target.spec.ts                              | 187    | 227   |
| e2e/targetTags.spec.ts                          | 97     | 105   |
| eslint.config.js                                | 158    | 164   |
| games/bomb-defusal/package.json                 | 28     | 30    |
| games/bomb-defusal/src/views.ts                 | 114    | 128   |
| games/bomb-defusal/web/BombArt.tsx              | –      | 133   |
| games/bomb-defusal/web/BombFacts.tsx            | –      | 69    |
| games/bomb-defusal/web/BombSvg.tsx              | –      | 232   |
| games/bomb-defusal/web/Bunker.tsx               | –      | 79    |
| games/bomb-defusal/web/RankLine.tsx             | –      | 110   |
| games/bomb-defusal/web/WireChip.tsx             | 80     | 80    |
| games/bomb-defusal/web/WireInput.tsx            | 186    | 190   |
| games/bomb-defusal/web/bd.css                   | 274    | 292   |
| games/bomb-defusal/web/bombArt.css              | –      | 228   |
| games/bomb-defusal/web/bombClock.ts             | –      | 51    |
| games/bomb-defusal/web/bombGeometry.test.ts     | –      | 118   |
| games/bomb-defusal/web/bombGeometry.ts          | –      | 170   |
| games/bomb-defusal/web/bombMotion.css           | –      | 85    |
| games/bomb-defusal/web/bombSvg.css              | –      | 100   |
| games/bomb-defusal/web/bunker.css               | –      | 176   |
| games/bomb-defusal/web/bunker.test.tsx          | –      | 188   |
| games/bomb-defusal/web/bunkerRank.css           | –      | 130   |
| games/bomb-defusal/web/index.ts                 | 31     | 42    |
| games/bomb-defusal/web/input.test.tsx           | 192    | 194   |
| games/bomb-defusal/web/panels.test.tsx          | 234    | 239   |
| games/bomb-defusal/web/panels.tsx               | 91     | 78    |
| games/bomb-defusal/web/swatch.css               | 39     | 40    |
| games/bomb-defusal/web/text.ts                  | 207    | 207   |
| games/guess-the-number/package.json             | 30     | 30    |
| games/guess-the-number/src/golden.recorded.txt  | 13731  | 14622 |
| games/guess-the-number/src/index.ts             | 21     | 25    |
| games/guess-the-number/src/views.test.ts        | 243    | 250   |
| games/guess-the-number/src/views.ts             | 117    | 141   |
| games/guess-the-number/web/FallenNumbers.tsx    | 82     | 82    |
| games/guess-the-number/web/JustIn.tsx           | –      | 76    |
| games/guess-the-number/web/LedPanel.tsx         | –      | 71    |
| games/guess-the-number/web/PlayerPanel.tsx      | 141    | 143   |
| games/guess-the-number/web/RangeBar.tsx         | 43     | 43    |
| games/guess-the-number/web/RankLine.tsx         | –      | 61    |
| games/guess-the-number/web/SpectatorPanel.tsx   | 39     | 40    |
| games/guess-the-number/web/Studio.tsx           | –      | 128   |
| games/guess-the-number/web/fallen.test.tsx      | 129    | 130   |
| games/guess-the-number/web/fixtures.ts          | 28     | 50    |
| games/guess-the-number/web/gtn.css              | 224    | 215   |
| games/guess-the-number/web/index.ts             | 25     | 30    |
| games/guess-the-number/web/panels.test.tsx      | 194    | 200   |
| games/guess-the-number/web/studio.css           | –      | 295   |
| games/guess-the-number/web/studio.test.tsx      | –      | 142   |
| games/guess-the-number/web/studioFit.css        | –      | 150   |
| games/guess-the-number/web/studioLists.css      | –      | 133   |
| games/guess-the-number/web/studioParts.tsx      | –      | 72    |
| games/guess-the-number/web/text.ts              | 161    | 161   |
| games/guess-the-number/web/useRowsFloor.ts      | –      | 62    |
| games/mind-games/package.json                   | 30     | 31    |
| games/mind-games/src/choices.ts                 | 57     | 61    |
| games/mind-games/src/views.test.ts              | 99     | 135   |
| games/mind-games/src/views.ts                   | 164    | 191   |
| games/mind-games/web/ChoiceButtons.tsx          | 164    | 197   |
| games/mind-games/web/FeedPanels.tsx             | 87     | 83    |
| games/mind-games/web/FlightBand.test.tsx        | 167    | 168   |
| games/mind-games/web/FlightBand.tsx             | 268    | 288   |
| games/mind-games/web/MindInput.tsx              | 133    | 135   |
| games/mind-games/web/PrefsPanel.tsx             | 134    | 140   |
| games/mind-games/web/Scene.tsx                  | –      | 113   |
| games/mind-games/web/Standings.tsx              | –      | 52    |
| games/mind-games/web/Table.tsx                  | –      | 70    |
| games/mind-games/web/WinnersPanel.tsx           | 199    | 94    |
| games/mind-games/web/bandLayout.ts              | –      | 115   |
| games/mind-games/web/cardText.css               | –      | 236   |
| games/mind-games/web/chipOrigins.test.ts        | –      | 109   |
| games/mind-games/web/chipOrigins.ts             | –      | 58    |
| games/mind-games/web/flightTimes.ts             | –      | 61    |
| games/mind-games/web/flights.css                | 226    | 289   |
| games/mind-games/web/flights.test.ts            | 238    | 230   |
| games/mind-games/web/flights.ts                 | 264    | 268   |
| games/mind-games/web/index.ts                   | 55     | 60    |
| games/mind-games/web/input.test.tsx             | 115    | 118   |
| games/mind-games/web/look.css                   | –      | 32    |
| games/mind-games/web/mind.css                   | 300    | 224   |
| games/mind-games/web/panels.test.tsx            | 132    | 132   |
| games/mind-games/web/phases.ts                  | 87     | 94    |
| games/mind-games/web/phoneScene.css             | –      | 71    |
| games/mind-games/web/prefs.css                  | 100    | 107   |
| games/mind-games/web/resultScene.css            | –      | 161   |
| games/mind-games/web/seats.test.ts              | –      | 99    |
| games/mind-games/web/seats.ts                   | –      | 69    |
| games/mind-games/web/standings.test.tsx         | –      | 42    |
| games/mind-games/web/table.css                  | –      | 238   |
| games/mind-games/web/useScene.ts                | –      | 29    |
| games/mind-games/web/winners.css                | 123    | 117   |
| games/mind-games/web/winners.test.tsx           | 128    | 73    |
| games/registry/package.json                     | 30     | 30    |
| games/registry/web/index.ts                     | 113    | 128   |
| games/safecracker/package.json                  | 28     | 29    |
| games/safecracker/src/devBot.test.ts            | 120    | 120   |
| games/safecracker/src/views.ts                  | 98     | 114   |
| games/safecracker/web/Board.tsx                 | 106    | 85    |
| games/safecracker/web/CodeInput.tsx             | 209    | 225   |
| games/safecracker/web/Dial.tsx                  | –      | 71    |
| games/safecracker/web/RankLine.tsx              | –      | 112   |
| games/safecracker/web/Vault.tsx                 | –      | 146   |
| games/safecracker/web/index.ts                  | 32     | 38    |
| games/safecracker/web/panels.test.tsx           | 223    | 234   |
| games/safecracker/web/sc.css                    | 259    | 212   |
| games/safecracker/web/text.ts                   | 172    | 172   |
| games/safecracker/web/typedDigit.ts             | –      | 40    |
| games/safecracker/web/vault.css                 | –      | 286   |
| games/safecracker/web/vault.test.tsx            | –      | 175   |
| games/safecracker/web/vaultParts.css            | –      | 196   |
| games/seasonal-target/package.json              | 32     | 32    |
| games/seasonal-target/src/devBot.test.ts        | 79     | 80    |
| games/seasonal-target/src/views.ts              | 187    | 203   |
| games/seasonal-target/web/BoardFx.tsx           | –      | 96    |
| games/seasonal-target/web/FallenCells.tsx       | 80     | 80    |
| games/seasonal-target/web/GridLines.tsx         | –      | 70    |
| games/seasonal-target/web/HeatLegend.tsx        | 32     | 32    |
| games/seasonal-target/web/HintNote.tsx          | –      | 53    |
| games/seasonal-target/web/PlayerPanel.tsx       | 85     | 56    |
| games/seasonal-target/web/RankLine.tsx          | –      | 65    |
| games/seasonal-target/web/Room.tsx              | –      | 95    |
| games/seasonal-target/web/SpectatorPanel.tsx    | 63     | 55    |
| games/seasonal-target/web/TargetInput.tsx       | 248    | 236   |
| games/seasonal-target/web/TileGrid.tsx          | 285    | 285   |
| games/seasonal-target/web/boardFx.css           | –      | 100   |
| games/seasonal-target/web/fallen.css            | 93     | 93    |
| games/seasonal-target/web/fixtures.tsx          | 114    | 115   |
| games/seasonal-target/web/heat.css              | 184    | 190   |
| games/seasonal-target/web/heat.ts               | 170    | 171   |
| games/seasonal-target/web/hint.css              | –      | 48    |
| games/seasonal-target/web/index.ts              | 39     | 45    |
| games/seasonal-target/web/input.test.tsx        | 238    | 250   |
| games/seasonal-target/web/line.test.tsx         | 43     | 43    |
| games/seasonal-target/web/measure.ts            | 78     | 89    |
| games/seasonal-target/web/owner.test.tsx        | 111    | 113   |
| games/seasonal-target/web/panels.test.tsx       | 278    | 294   |
| games/seasonal-target/web/players.ts            | 25     | 25    |
| games/seasonal-target/web/room.css              | –      | 243   |
| games/seasonal-target/web/room.test.tsx         | –      | 141   |
| games/seasonal-target/web/slot.ts               | –      | 62    |
| games/seasonal-target/web/st.css                | 191    | 214   |
| games/seasonal-target/web/tiles.css             | 248    | 247   |
| games/seasonal-target/web/words.ts              | 125    | 131   |
| knip.json                                       | –      | 28    |
| load/package.json                               | 15     | 15    |
| ops/compose.dev.yml                             | 45     | 45    |
| ops/lib/kitops.sh                               | 57     | 57    |
| package.json                                    | 45     | 45    |
| packages/game-sdk/src/index.ts                  | 108    | 109   |
| packages/game-sdk/src/web.ts                    | 247    | 267   |
| packages/guess-engine/src/board.test.ts         | –      | 100   |
| packages/guess-engine/src/board.ts              | –      | 162   |
| packages/guess-engine/src/index.ts              | 42     | 44    |
| packages/guess-engine/src/tiers.ts              | 53     | 66    |
| packages/ui/package.json                        | 21     | 26    |
| packages/ui/src/index.ts                        | 24     | 37    |
| packages/ui/src/scene/CheerRow.tsx              | –      | 91    |
| packages/ui/src/scene/Figure.tsx                | –      | 74    |
| packages/ui/src/scene/SceneFrame.tsx            | –      | 134   |
| packages/ui/src/scene/SceneRanking.tsx          | –      | 100   |
| packages/ui/src/scene/SceneTable.tsx            | –      | 34    |
| packages/ui/src/scene/SeatRing.tsx              | –      | 217   |
| packages/ui/src/scene/figure.css                | –      | 119   |
| packages/ui/src/scene/ringMath.test.ts          | –      | 114   |
| packages/ui/src/scene/ringMath.ts               | –      | 128   |
| packages/ui/src/scene/scene.css                 | –      | 115   |
| packages/ui/src/scene/sceneFrame.css            | –      | 296   |
| packages/ui/src/scene/sceneFrame.test.tsx       | –      | 140   |
| packages/ui/src/scene/seats.css                 | –      | 187   |
| packages/ui/src/scene/useBox.ts                 | –      | 65    |
| packages/ui/src/scene/useFlash.ts               | –      | 47    |
| packages/ui/src/scene/useSceneView.ts           | –      | 58    |
| packages/ui/src/tokens.css                      | 58     | 58    |
| pnpm-lock.yaml                                  | 6036   | 6311  |

## Round 8 (2026-12-08, owner decisions K1 to K3, DECISIONS O212)

Kit v0.57.0 (the player figure, K153) on both branches. K1 and K2 were built on
`feat/mind-games-table` (draft PR #67), then carried to `feat/game-scenes` (draft PR #69); that
branch was fast-forwarded from `4499ed0` to `3e8e3c2` (it held no commit of its own beyond part A's
tip), then the four guessing games' busts (`9cf3ab0`) and merges.

### Per item

- **Kit pin v0.57.0** (`0ea2594`): every package's `@seasonal/kit` and the reusable workflows.
- **K1, small cards** (`734df97`): the cards inside the one composition at their own small size,
  the free felt around them for the flights, which land on the card's icon with their label above
  the card; the countdown at the felt's top, the own pill under the card (02e §11, §11.1).
- **K2, the player figure** (`3e8e3c2`, `9cf3ab0`): the kit's figure on Mind Games' seats (a
  season disc under it, the viewer's crown), among the result's cheering winners (expression
  `laugh` and the existing jump; the kit has no cheering pose), and as a bust (`@smg/ui` Bust, the
  kit's `Figure`, view `bust`, decorative) before every name in the standings, the five games'
  rankings, the Players panel, the waiting room and the result lists, on a phone too (the phone's
  round keeps no figures). Mind Games' own figure drawing is removed.
  - Server: the figure is read only through the kit (`websiteSignInCheck` with the name `figure`,
    `parseFigure`) and stored at each sign-in in `smg.accounts.figure` (migration 0024); a missing
    or refused code stores `figureCode(randomFigure(website user id))`; an account without the
    website and a bot get the random figure of their own id (`playerFigures`). The views carry
    `figure` on the match's players and standings and `figures` by player key on the round state;
    no account id leaves the server.
  - **Addendum point 1, the header through the route** (files changed): `ops/lib/website.sh`
    (`SMG_IDENTITY_HEADERS`, the eight identity headers with `X-Acting-User-Figure`, passed as
    `SK_ROUTE_IDENTITY_HEADERS` to the kit's route writer, which clears a browser-sent header and
    copies only the authorize answer's), `ops/test/release-image.test.sh`,
    `ops/test/stub-website.py`, `ops/test/stub-app.py`, `ops/test/website-cases.sh` (a forged
    `X-Acting-User-Figure` never arrives, the answer's does), `e2e/websiteStub.ts`,
    `apps/server/src/config/env.ts` (`SMG_WEBSITE_HEADER_FIGURE`),
    `apps/server/test/websiteHelpers.ts`, `apps/server/test/websiteSecurity.integration.test.ts`
    (a browser-sent figure never changes the stored one), `apps/server/test/websiteSignIn.integration.test.ts`
    (the stored code, the fallback, a refused code, a changed figure at the next sign-in, the
    match players' `figure`), `docs/spec/07-integration.md` §7, `docs/spec/05-security-threat-model.md`
    §1. The route file itself is written by the kit's installer (`ops/lib/website-route.sh` of
    the kit): only this repository's side and its docs changed.
- **K3**: round 7's questions answered with the proposals (DECISIONS O212); nothing to build.
- **CI fix** (`7fe6052`): the result's side column `calc(340px + 1.75em)` so a 24-letter name keeps
  170 px beside its bust (journey 35); the recovery test expects `figures`.
- **The end sweep's fixes** (`034016b`, then `4ea4a3f` and `fcd495c` after the re-check, below).
- **Renovate #68's new entries by hand** (`bc82a70`): @fastify/helmet 13.2.1,
  eslint-import-resolver-typescript 4.4.6, lefthook 2.3.1, the node 22-alpine digest `4e5e4d7`;
  the rest of #68 came with part B. #12, #60 and #47 left as told.

### Measurements (Mind Games, 30 bots, Chromium, light, `logs/measure8.mjs`)

| Size      | State           | Oval    | Felt    | Card    | Card / felt height | Card / table width |
| --------- | --------------- | ------- | ------- | ------- | ------------------ | ------------------ |
| 1280x720  | K1              | 556x278 | 540x262 | 92x121  | 46 %               | 17 %               |
| 1280x720  | K2              | 547x273 | 531x257 | 92x121  | 47 %               | 16.8 %             |
| 1280x720  | after the sweep | 518x259 | 502x243 | 88x121  | 49.8 %             | 17.0 %             |
| 1024x600  | K1              | 413x207 | 401x195 | 68x90   | 46 %               | 16.5 %             |
| 1024x600  | K2              | 406x203 | 394x191 | 68x90   | 47 %               | 16.7 %             |
| 1024x600  | after the sweep | 385x192 | 373x180 | 65x90   | 50 % (rounded px)  | 16.9 %             |
| 1920x1000 | K1              | 846x423 | 822x399 | 140x185 | 46 %               | 16.5 %             |
| 1920x1000 | K2              | 832x416 | 807x392 | 140x185 | 47 %               | 16.8 %             |
| 1920x1000 | after the sweep | 788x394 | 764x370 | 134x185 | 50 % (rounded px)  | 17.0 %             |

At every size and state: 30 seats and "+1 more", no page scroll, no coin or label lying on a
card's text after landing, the smallest text the picture's 20 px at the reference (14.86 px at
1024 × 600, the fit's scale 0.743). "dev-host" in bold needs 91 px; a seat's name has 96 px,
and a whole 6 rem bold name under the front seat ends 2 px inside the picture
(`logs/seat8.mjs`; 3 px outside before the second fix). The standings' own row
(`logs/stand8.mjs`): the name has 101 px of room beside the bust and "you" (66 px before the
fixes). The card is at the two limits of K1 together: the oval cannot grow without the names'
room, and the room cannot grow without the card passing half the felt's height.

### The end sweep's findings (Sweep 48056990787 on `46394f4`) and their fixes (`034016b`)

1. Mind Games, every size: "dev-host" cut in the standings and on its seat, and the picture
   cutting the seat's name. K1 had shortened the names to 5.75 rem (92 px, tight for CI's wider
   Linux font), and the bust took 30 px of the standings' name. Fix: names 6 rem again (round 7's
   value) with its room round the oval, the standings 14.5 rem (the bust's air is the line's gap),
   the table 15.25 rem in from the left. The oval is then about 520 × 260 px, so a card is 5.5 rem
   (88 × 121 px; 5.25 rem with All's fifth) to stay under 17 % of the table's width (O212 K1);
   DECISIONS O212 and 02e §11 say so.
2. Guess The Number at 1280 × 720: the ranking "0 of the first 4": the bust narrowed each row by
   35 px, so comments took a third line (on CI's font). Fix: the ranking 28 rem wide in the
   picture, as Bomb Defusal's (spec 02 §12.1); the rows are 346 px wide again, two lines each.
3. Seasonal Target's result at 844 × 480 and 32 px: the viewer's name 0 px wide beside its bust,
   steps and "(you)" in the match standings. Fix (apps/web largeTextResult.css): at large text in
   a narrow result the name, the bust and the steps wrap, the name never under its own min-content
   width; reproduced in the preview and measured whole (168 px) after the fix.

Re-check 48065551769 (probe and floors) on `e43406a`: Seasonal Target fixed; left were the own
seat's bold name 3 px past the picture's bottom (Mind Games, 1280 × 720, 1024 × 600, 1280 × 759),
the standings' name at 1024 × 600 with the Players panel, and Guess The Number's first four rows
at 1280 × 720 (CI's font). Second fix (`4ea4a3f`, `fcd495c`): 4.75 rem of room above and below
the oval (about 518 × 259 px, the card's 88 px at 17.0 %), the seats' names leaning 30° on a line
of 1.15 in the picture (the room cannot grow further, as the card must stay under half the
felt's height), the standings' gaps smaller (101 px for the name); in a scene's ranking row the
row's gap is the bust's air (`@smg/ui` bust.css) and Guess's ranking 28.5 rem (rows 360 px wide,
more than before the busts). Re-check 48068833996 (probe and floors) on `9e6c06a`: **green**.

### Checks

- Locally (tier 1): prettier and eslint of the touched files, typecheck and the unit tests of the
  touched packages between items; the security-headers test after the helmet bump;
  `pnpm audit --audit-level high`: no high finding (before the first push and after the bumps).
  Web unit tests (chat, shell) and server tests (sessionPlugin, maintenance, securityHeaders) timed
  out once while the preview ran beside them and passed alone; `kitOpsPin` fails locally because
  of WSL (the environment), green on CI.
- The five games' browser specs: in the draft PRs' e2e jobs (Chromium).
- PR CI: feat/mind-games-table 48054530177 on `3e8e3c2` red (the recovery test's `figures`,
  journey 35's name beside the bust), 48056937776 on `7fe6052` green, 48064302976 on `034016b`
  green, 48068830198 on `fcd495c` **green**; feat/game-scenes 48055963057 on `9cf3ab0` cancelled
  (superseded), 48056988881 on `46394f4` green, 48064353445 on `e43406a` green, 48068841743 on
  `9e6c06a` **green**; the push
  carrying this sheet runs both again (ids in the hand-over message).
- Sweep: one full run (48056990787, red, above) and two narrowed re-checks (probe and floors,
  48065551769 red as above, 48068833996 green). A first try (48055971462 on `9cf3ab0`) was cancelled when `46394f4` followed.
- sk-compare (kit 0.57.0, against master, on `9e6c06a`): 67 screens changed, 15 unchanged, 6 not
  comparable; the images in `SeasonalCompare/mini-games/0.57.0/` on the owner's machine, kept
  until the merge (`sk-compare --clean mini-games` after it).
- Pictures: `shots/2026-12-08-a` (eight, taken on `46394f4`) is superseded by `shots/2026-12-08-b` (eight), taken
  from the website-mode preview on the tip carrying this sheet, light mode; what each shows in
  its `play-through.txt`.

### Owner's questions (round 8), with a proposal

1. **No cheering pose in the kit**: the winners laugh and keep the existing jump. Proposal: keep
   until the kit has a pose (kit finding below).
2. **The seat's season colour is a disc under the figure** (the kit's figure has no cap to tint);
   the viewer's crown stays. Proposal: keep.
3. **Mind Games' oval is smaller after the sweep** (about 518 × 259 px at the reference, a card
   88 px wide, the names leaning 30°) because the standings grew 1.5 rem for the bust and a whole
   6 rem name must fit above and below the oval; the card is now at both K1 limits at once.
   Proposal: keep; the other ways would be the standings without busts, or names of at most
   5.75 rem with the viewer's name not bold on its seat (the crown marks it).
4. **The result's side column is `340px + 1.75em`** (the bust's room beside a 24-letter name).
   Proposal: keep.
5. **The Players panel is empty in the first seconds of a Mind Games round** (the delayed roster
   names nobody yet; seen while taking picture 7, as before this round). Proposal: fill it from
   the match standings, which name every player, in a later round.
6. **Safecracker's phone result** shows a large empty gap between the code and the placings (as
   before this round). Proposal: look at it with the next phone round.
7. **A coin crosses the countdown** for a moment at 1280 × 720 on its way to a card. Proposal:
   accept, like the names crossing "1 pt" (O212 K3).

### Kit findings (round 8)

- `Figure` has only the pose `default`: no cheering pose for winners.
- `ops/lib/website-route.sh` (v0.57.0): `SK_WEBSITE_HEADERS` lacks `X-Acting-User-Figure`; a game
  must pass its own list through `SK_ROUTE_IDENTITY_HEADERS` (this one does).

### Hand-over

- Full runs in this round: one full sweep, two narrowed re-checks, one sk-compare (a first one
  was stopped before its end, as the working tree it captured changed under it, and its result
  not used); the draft PRs' CI on every push.
- The preview runs on the branch's final tip (127.0.0.1 only), with five fresh not-started
  matches with the seed "look", 30 bots each; their codes and the badge are in the hand-over
  message.

### Lines per file against master (round 8)

feat/game-scenes (`9e6c06a`; it holds the earlier rounds of both branches too). This sheet's own
count is before its round 8 section.

| File                                                  | master | after |
| ----------------------------------------------------- | ------ | ----- |
| .claude/hooks/command-guard.mjs                       | 300    | 368   |
| .github/actions/setup/action.yml                      | 21     | 21    |
| .github/workflows/ci.yml                              | 249    | 290   |
| .github/workflows/knip.yml                            | –      | 46    |
| .github/workflows/release.yml                         | 88     | 88    |
| .github/workflows/sweep.yml                           | 91     | 91    |
| CLAUDE.md                                             | 127    | 157   |
| Dockerfile                                            | 74     | 74    |
| apps/admin/package.json                               | 29     | 29    |
| apps/admin/src/abuse/AbusePage.tsx                    | 123    | 123   |
| apps/admin/src/seasons/SeasonsPage.tsx                | 137    | 140   |
| apps/server/package.json                              | 46     | 46    |
| apps/server/src/auth/accountExport.test.ts            | 102    | 104   |
| apps/server/src/auth/accountExport.ts                 | 200    | 202   |
| apps/server/src/auth/websiteAccounts.ts               | 126    | 138   |
| apps/server/src/config/env.ts                         | 200    | 202   |
| apps/server/src/db/migrations/0024_account_figure.sql | –      | 11    |
| apps/server/src/http/routes/matchDetails.ts           | –      | 123   |
| apps/server/src/http/routes/matches.ts                | 300    | 207   |
| apps/server/src/http/routes/rounds.ts                 | 237    | 240   |
| apps/server/src/http/routes/websiteSignIn.ts          | 126    | 128   |
| apps/server/src/integration/webhookDelivery.ts        | 150    | 150   |
| apps/server/src/league/boards.ts                      | 212    | 260   |
| apps/server/src/league/openingStandings.test.ts       | –      | 36    |
| apps/server/src/league/standingsTies.test.ts          | –      | 50    |
| apps/server/src/match/playerFigures.ts                | –      | 43    |
| apps/server/src/match/playerSteps.ts                  | 37     | 37    |
| apps/server/src/match/publicIds.ts                    | 90     | 90    |
| apps/server/test/rounds.integration.test.ts           | 258    | 260   |
| apps/server/test/specials.integration.test.ts         | 280    | 284   |
| apps/server/test/websiteHelpers.ts                    | 124    | 128   |
| apps/server/test/websiteSecurity.integration.test.ts  | 266    | 287   |
| apps/server/test/websiteSignIn.integration.test.ts    | 224    | 269   |
| apps/web/buildBadge.ts                                | –      | 61    |
| apps/web/package.json                                 | 32     | 32    |
| apps/web/src/match/DockedMatch.tsx                    | 94     | 94    |
| apps/web/src/match/NextRound.tsx                      | 53     | 55    |
| apps/web/src/match/ResultBar.tsx                      | 60     | 61    |
| apps/web/src/match/WaitingArea.tsx                    | 176    | 184   |
| apps/web/src/match/docked.css                         | 285    | 235   |
| apps/web/src/match/dockedResult.test.ts               | 69     | 55    |
| apps/web/src/match/match.css                          | 196    | 205   |
| apps/web/src/match/matchWaiting.css                   | 139    | 139   |
| apps/web/src/match/nextRound.css                      | –      | 83    |
| apps/web/src/match/waiting.css                        | 90     | 97    |
| apps/web/src/round/FocusShell.tsx                     | 159    | 163   |
| apps/web/src/round/GuessLine.tsx                      | 255    | 253   |
| apps/web/src/round/InfoParts.tsx                      | 137    | 145   |
| apps/web/src/round/InputRow.tsx                       | 164    | 170   |
| apps/web/src/round/MatchStandings.tsx                 | 70     | 75    |
| apps/web/src/round/PlayerName.tsx                     | 56     | 75    |
| apps/web/src/round/ResultParts.tsx                    | 250    | 274   |
| apps/web/src/round/ResultScreen.tsx                   | 232    | 236   |
| apps/web/src/round/RoundBody.tsx                      | 205    | 238   |
| apps/web/src/round/RoundLog.tsx                       | 207    | 204   |
| apps/web/src/round/RoundScreen.tsx                    | 127    | 133   |
| apps/web/src/round/RoundSide.tsx                      | 203    | 204   |
| apps/web/src/round/RoundStandings.tsx                 | 118    | 114   |
| apps/web/src/round/SceneHead.tsx                      | –      | 45    |
| apps/web/src/round/closest.css                        | 106    | 105   |
| apps/web/src/round/columns.test.tsx                   | 153    | –     |
| apps/web/src/round/composition.css                    | –      | 67    |
| apps/web/src/round/composition.test.ts                | –      | 34    |
| apps/web/src/round/dock.test.tsx                      | 107    | 114   |
| apps/web/src/round/fakes.ts                           | 94     | 155   |
| apps/web/src/round/largeText.css                      | 200    | 200   |
| apps/web/src/round/largeTextResult.css                | 223    | 264   |
| apps/web/src/round/layout.test.tsx                    | 173    | 198   |
| apps/web/src/round/log.test.tsx                       | 228    | 218   |
| apps/web/src/round/longNames.test.tsx                 | 131    | 135   |
| apps/web/src/round/ownResult.test.tsx                 | 150    | 145   |
| apps/web/src/round/placings.test.tsx                  | 120    | 124   |
| apps/web/src/round/result.css                         | 221    | 271   |
| apps/web/src/round/resultLines.css                    | –      | 71    |
| apps/web/src/round/resultOwn.css                      | 293    | 300   |
| apps/web/src/round/round.css                          | 209    | 188   |
| apps/web/src/round/round.test.tsx                     | 230    | 240   |
| apps/web/src/round/roundColumns.css                   | 41     | –     |
| apps/web/src/round/roundLog.css                       | 300    | 293   |
| apps/web/src/round/roundScene.css                     | –      | 212   |
| apps/web/src/round/roundSplit.css                     | 64     | 251   |
| apps/web/src/round/rows.test.tsx                      | 155    | 145   |
| apps/web/src/round/steps.test.tsx                     | 123    | 124   |
| apps/web/src/round/useComposition.ts                  | –      | 128   |
| apps/web/src/shell/BuildBadge.tsx                     | 42     | 80    |
| apps/web/src/shell/buildBadge.css                     | 31     | 38    |
| apps/web/src/shell/buildBadge.test.tsx                | 36     | 56    |
| apps/web/src/shell/pageFits.css                       | 63     | 64    |
| apps/web/tsconfig.json                                | 18     | 18    |
| apps/web/vite.config.ts                               | 128    | 104   |
| docs/BACKLOG.md                                       | 301    | 303   |
| docs/DECISIONS.md                                     | 729    | 744   |
| docs/NIGHT-2026-12-06-mind-games-table.md             | –      | 117   |
| docs/NIGHT-2026-12-07-mind-games-scene.md             | –      | 382   |
| docs/NIGHT-2026-12-07b-scenes.md                      | –      | 1668  |
| docs/OPEN.md                                          | 46     | 53    |
| docs/PRIVACY-DATA.md                                  | 65     | 66    |
| docs/spec/02-game-guess-the-number.md                 | 307    | 326   |
| docs/spec/02b-game-safecracker.md                     | 151    | 159   |
| docs/spec/02c-game-bomb-defusal.md                    | 146    | 155   |
| docs/spec/02d-game-seasonal-target.md                 | 210    | 214   |
| docs/spec/02e-game-mind-games.md                      | 223    | 240   |
| docs/spec/04-software-architecture.md                 | 359    | 362   |
| docs/spec/05-security-threat-model.md                 | 198    | 198   |
| docs/spec/06-data-model-api-realtime.md               | 258    | 258   |
| docs/spec/07-integration.md                           | 198    | 203   |
| docs/spec/09-testing-strategy.md                      | 288    | 288   |
| docs/spec/10-repository-structure.md                  | 175    | 175   |
| e2e/bombDefusal.spec.ts                               | 107    | 142   |
| e2e/bombPicker.spec.ts                                | 109    | 111   |
| e2e/buildBadge.spec.ts                                | 97     | 98    |
| e2e/commandGuard.check.ts                             | 136    | 146   |
| e2e/contrast.ts                                       | 178    | 186   |
| e2e/fit.spec.ts                                       | 117    | 168   |
| e2e/flightChecks.ts                                   | 200    | 215   |
| e2e/flightProbe.ts                                    | 241    | 243   |
| e2e/focus.spec.ts                                     | 303    | 230   |
| e2e/focusPanels.ts                                    | –      | 112   |
| e2e/leafFall.spec.ts                                  | 182    | 191   |
| e2e/mindGames.spec.ts                                 | 284    | 284   |
| e2e/mindGamesFlights.spec.ts                          | 113    | 117   |
| e2e/play.ts                                           | 263    | 279   |
| e2e/players.spec.ts                                   | 135    | 142   |
| e2e/range.spec.ts                                     | 142    | 146   |
| e2e/results.spec.ts                                   | 153    | 157   |
| e2e/rounds.spec.ts                                    | 153    | 169   |
| e2e/safecracker.spec.ts                               | 88     | 92    |
| e2e/seasons.spec.ts                                   | 218    | 218   |
| e2e/specials.spec.ts                                  | 144    | 146   |
| e2e/sweepLooks.ts                                     | 56     | 156   |
| e2e/sweepScreens.ts                                   | 294    | 256   |
| e2e/target.spec.ts                                    | 187    | 227   |
| e2e/targetTags.spec.ts                                | 97     | 105   |
| e2e/websiteStub.ts                                    | 183    | 185   |
| eslint.config.js                                      | 158    | 164   |
| games/bomb-defusal/package.json                       | 28     | 30    |
| games/bomb-defusal/src/views.ts                       | 114    | 128   |
| games/bomb-defusal/web/BombArt.tsx                    | –      | 133   |
| games/bomb-defusal/web/BombFacts.tsx                  | –      | 69    |
| games/bomb-defusal/web/BombSvg.tsx                    | –      | 232   |
| games/bomb-defusal/web/Bunker.tsx                     | –      | 81    |
| games/bomb-defusal/web/RankLine.tsx                   | –      | 110   |
| games/bomb-defusal/web/WireChip.tsx                   | 80     | 80    |
| games/bomb-defusal/web/WireInput.tsx                  | 186    | 190   |
| games/bomb-defusal/web/bd.css                         | 274    | 292   |
| games/bomb-defusal/web/bombArt.css                    | –      | 228   |
| games/bomb-defusal/web/bombClock.ts                   | –      | 51    |
| games/bomb-defusal/web/bombGeometry.test.ts           | –      | 118   |
| games/bomb-defusal/web/bombGeometry.ts                | –      | 170   |
| games/bomb-defusal/web/bombMotion.css                 | –      | 85    |
| games/bomb-defusal/web/bombSvg.css                    | –      | 100   |
| games/bomb-defusal/web/bunker.css                     | –      | 176   |
| games/bomb-defusal/web/bunker.test.tsx                | –      | 188   |
| games/bomb-defusal/web/bunkerRank.css                 | –      | 130   |
| games/bomb-defusal/web/index.ts                       | 31     | 42    |
| games/bomb-defusal/web/input.test.tsx                 | 192    | 194   |
| games/bomb-defusal/web/panels.test.tsx                | 234    | 239   |
| games/bomb-defusal/web/panels.tsx                     | 91     | 80    |
| games/bomb-defusal/web/swatch.css                     | 39     | 40    |
| games/bomb-defusal/web/text.ts                        | 207    | 207   |
| games/guess-the-number/package.json                   | 30     | 30    |
| games/guess-the-number/src/golden.recorded.txt        | 13731  | 14622 |
| games/guess-the-number/src/index.ts                   | 21     | 25    |
| games/guess-the-number/src/views.test.ts              | 243    | 250   |
| games/guess-the-number/src/views.ts                   | 117    | 141   |
| games/guess-the-number/web/FallenNumbers.tsx          | 82     | 82    |
| games/guess-the-number/web/JustIn.tsx                 | –      | 76    |
| games/guess-the-number/web/LedPanel.tsx               | –      | 71    |
| games/guess-the-number/web/PlayerPanel.tsx            | 141    | 144   |
| games/guess-the-number/web/RangeBar.tsx               | 43     | 43    |
| games/guess-the-number/web/RankLine.tsx               | –      | 61    |
| games/guess-the-number/web/SpectatorPanel.tsx         | 39     | 41    |
| games/guess-the-number/web/Studio.tsx                 | –      | 130   |
| games/guess-the-number/web/fallen.test.tsx            | 129    | 130   |
| games/guess-the-number/web/fixtures.ts                | 28     | 50    |
| games/guess-the-number/web/gtn.css                    | 224    | 215   |
| games/guess-the-number/web/index.ts                   | 25     | 30    |
| games/guess-the-number/web/panels.test.tsx            | 194    | 200   |
| games/guess-the-number/web/studio.css                 | –      | 295   |
| games/guess-the-number/web/studio.test.tsx            | –      | 142   |
| games/guess-the-number/web/studioFit.css              | –      | 158   |
| games/guess-the-number/web/studioLists.css            | –      | 133   |
| games/guess-the-number/web/studioParts.tsx            | –      | 72    |
| games/guess-the-number/web/text.ts                    | 161    | 161   |
| games/guess-the-number/web/useRowsFloor.ts            | –      | 62    |
| games/mind-games/package.json                         | 30     | 31    |
| games/mind-games/src/choices.ts                       | 57     | 61    |
| games/mind-games/src/views.test.ts                    | 99     | 135   |
| games/mind-games/src/views.ts                         | 164    | 191   |
| games/mind-games/web/ChoiceButtons.tsx                | 164    | 197   |
| games/mind-games/web/FeedPanels.tsx                   | 87     | 84    |
| games/mind-games/web/FlightBand.test.tsx              | 167    | 168   |
| games/mind-games/web/FlightBand.tsx                   | 268    | 288   |
| games/mind-games/web/MindInput.tsx                    | 133    | 136   |
| games/mind-games/web/PrefsPanel.tsx                   | 134    | 140   |
| games/mind-games/web/ResultPanel.tsx                  | 145    | 145   |
| games/mind-games/web/Scene.tsx                        | –      | 116   |
| games/mind-games/web/Standings.tsx                    | –      | 55    |
| games/mind-games/web/Table.tsx                        | –      | 74    |
| games/mind-games/web/WinnersPanel.tsx                 | 199    | 102   |
| games/mind-games/web/bandLayout.ts                    | –      | 115   |
| games/mind-games/web/cardText.css                     | –      | 257   |
| games/mind-games/web/chipOrigins.test.ts              | –      | 109   |
| games/mind-games/web/chipOrigins.ts                   | –      | 58    |
| games/mind-games/web/flightTimes.ts                   | –      | 61    |
| games/mind-games/web/flights.css                      | 226    | 290   |
| games/mind-games/web/flights.test.ts                  | 238    | 230   |
| games/mind-games/web/flights.ts                       | 264    | 268   |
| games/mind-games/web/index.ts                         | 55     | 60    |
| games/mind-games/web/input.test.tsx                   | 115    | 118   |
| games/mind-games/web/look.css                         | –      | 32    |
| games/mind-games/web/mind.css                         | 300    | 224   |
| games/mind-games/web/panels.test.tsx                  | 132    | 132   |
| games/mind-games/web/phases.ts                        | 87     | 94    |
| games/mind-games/web/phoneScene.css                   | –      | 71    |
| games/mind-games/web/prefs.css                        | 100    | 107   |
| games/mind-games/web/resultScene.css                  | –      | 161   |
| games/mind-games/web/seats.test.ts                    | –      | 141   |
| games/mind-games/web/seats.ts                         | –      | 86    |
| games/mind-games/web/standings.test.tsx               | –      | 42    |
| games/mind-games/web/table.css                        | –      | 258   |
| games/mind-games/web/useScene.ts                      | –      | 29    |
| games/mind-games/web/winners.css                      | 123    | 117   |
| games/mind-games/web/winners.test.tsx                 | 128    | 73    |
| games/registry/package.json                           | 30     | 30    |
| games/registry/web/index.ts                           | 113    | 128   |
| games/safecracker/package.json                        | 28     | 29    |
| games/safecracker/src/devBot.test.ts                  | 120    | 120   |
| games/safecracker/src/views.ts                        | 98     | 114   |
| games/safecracker/web/Board.tsx                       | 106    | 87    |
| games/safecracker/web/CodeInput.tsx                   | 209    | 225   |
| games/safecracker/web/Dial.tsx                        | –      | 71    |
| games/safecracker/web/RankLine.tsx                    | –      | 112   |
| games/safecracker/web/Vault.tsx                       | –      | 149   |
| games/safecracker/web/index.ts                        | 32     | 38    |
| games/safecracker/web/panels.test.tsx                 | 223    | 234   |
| games/safecracker/web/sc.css                          | 259    | 212   |
| games/safecracker/web/text.ts                         | 172    | 172   |
| games/safecracker/web/typedDigit.ts                   | –      | 40    |
| games/safecracker/web/vault.css                       | –      | 286   |
| games/safecracker/web/vault.test.tsx                  | –      | 175   |
| games/safecracker/web/vaultParts.css                  | –      | 196   |
| games/seasonal-target/package.json                    | 32     | 32    |
| games/seasonal-target/src/devBot.test.ts              | 79     | 80    |
| games/seasonal-target/src/views.ts                    | 187    | 203   |
| games/seasonal-target/web/BoardFx.tsx                 | –      | 96    |
| games/seasonal-target/web/FallenCells.tsx             | 80     | 80    |
| games/seasonal-target/web/GridLines.tsx               | –      | 70    |
| games/seasonal-target/web/HeatLegend.tsx              | 32     | 32    |
| games/seasonal-target/web/HintNote.tsx                | –      | 53    |
| games/seasonal-target/web/PlayerPanel.tsx             | 85     | 56    |
| games/seasonal-target/web/RankLine.tsx                | –      | 65    |
| games/seasonal-target/web/Room.tsx                    | –      | 96    |
| games/seasonal-target/web/SpectatorPanel.tsx          | 63     | 55    |
| games/seasonal-target/web/TargetInput.tsx             | 248    | 236   |
| games/seasonal-target/web/TileGrid.tsx                | 285    | 285   |
| games/seasonal-target/web/boardFx.css                 | –      | 100   |
| games/seasonal-target/web/fallen.css                  | 93     | 93    |
| games/seasonal-target/web/fixtures.tsx                | 114    | 115   |
| games/seasonal-target/web/heat.css                    | 184    | 190   |
| games/seasonal-target/web/heat.ts                     | 170    | 171   |
| games/seasonal-target/web/hint.css                    | –      | 48    |
| games/seasonal-target/web/index.ts                    | 39     | 45    |
| games/seasonal-target/web/input.test.tsx              | 238    | 250   |
| games/seasonal-target/web/line.test.tsx               | 43     | 43    |
| games/seasonal-target/web/measure.ts                  | 78     | 89    |
| games/seasonal-target/web/owner.test.tsx              | 111    | 113   |
| games/seasonal-target/web/panels.test.tsx             | 278    | 294   |
| games/seasonal-target/web/players.ts                  | 25     | 25    |
| games/seasonal-target/web/room.css                    | –      | 243   |
| games/seasonal-target/web/room.test.tsx               | –      | 141   |
| games/seasonal-target/web/slot.ts                     | –      | 62    |
| games/seasonal-target/web/st.css                      | 191    | 214   |
| games/seasonal-target/web/tiles.css                   | 248    | 247   |
| games/seasonal-target/web/words.ts                    | 125    | 131   |
| knip.json                                             | –      | 28    |
| load/package.json                                     | 15     | 15    |
| ops/compose.dev.yml                                   | 45     | 45    |
| ops/lib/kitops.sh                                     | 57     | 57    |
| ops/lib/website.sh                                    | 294    | 299   |
| ops/test/release-image.test.sh                        | 136    | 149   |
| ops/test/stub-app.py                                  | 114    | 115   |
| ops/test/stub-website.py                              | 93     | 96    |
| ops/test/website-cases.sh                             | 218    | 219   |
| package.json                                          | 45     | 45    |
| packages/contracts/src/http/accountExport.ts          | 145    | 147   |
| packages/contracts/src/http/boards.ts                 | 115    | 118   |
| packages/contracts/src/http/play.ts                   | 254    | 259   |
| packages/game-sdk/src/index.ts                        | 108    | 110   |
| packages/game-sdk/src/web.ts                          | 247    | 278   |
| packages/guess-engine/src/board.test.ts               | –      | 100   |
| packages/guess-engine/src/board.ts                    | –      | 162   |
| packages/guess-engine/src/index.ts                    | 42     | 44    |
| packages/guess-engine/src/tiers.ts                    | 53     | 66    |
| packages/ui/package.json                              | 21     | 26    |
| packages/ui/src/Bust.tsx                              | –      | 37    |
| packages/ui/src/bust.css                              | –      | 21    |
| packages/ui/src/index.ts                              | 24     | 39    |
| packages/ui/src/scene/CheerRow.tsx                    | –      | 94    |
| packages/ui/src/scene/Figure.tsx                      | –      | 66    |
| packages/ui/src/scene/SceneFrame.tsx                  | –      | 139   |
| packages/ui/src/scene/SceneRanking.tsx                | –      | 106   |
| packages/ui/src/scene/SceneTable.tsx                  | –      | 34    |
| packages/ui/src/scene/SeatRing.tsx                    | –      | 218   |
| packages/ui/src/scene/figure.css                      | –      | 107   |
| packages/ui/src/scene/ringMath.test.ts                | –      | 114   |
| packages/ui/src/scene/ringMath.ts                     | –      | 131   |
| packages/ui/src/scene/scene.css                       | –      | 113   |
| packages/ui/src/scene/sceneFrame.css                  | –      | 296   |
| packages/ui/src/scene/sceneFrame.test.tsx             | –      | 172   |
| packages/ui/src/scene/seats.css                       | –      | 188   |
| packages/ui/src/scene/useBox.ts                       | –      | 65    |
| packages/ui/src/scene/useFlash.ts                     | –      | 47    |
| packages/ui/src/scene/useSceneView.ts                 | –      | 58    |
| packages/ui/src/tokens.css                            | 58     | 58    |
| pnpm-lock.yaml                                        | 6036   | 6266  |

feat/mind-games-table (`fcd495c`): the same files with the same counts, but for these (the four
guessing games' busts, `9cf3ab0`, are on feat/game-scenes only):

| File                                          | master | after |
| --------------------------------------------- | ------ | ----- |
| games/bomb-defusal/web/Bunker.tsx             | –      | 79    |
| games/bomb-defusal/web/panels.tsx             | 91     | 78    |
| games/guess-the-number/web/PlayerPanel.tsx    | 141    | 143   |
| games/guess-the-number/web/SpectatorPanel.tsx | 39     | 40    |
| games/guess-the-number/web/Studio.tsx         | –      | 128   |
| games/safecracker/web/Board.tsx               | 106    | 85    |
| games/safecracker/web/Vault.tsx               | –      | 146   |
| games/seasonal-target/web/Room.tsx            | –      | 95    |
| packages/ui/src/scene/SceneFrame.tsx          | –      | 134   |
| packages/ui/src/scene/sceneFrame.test.tsx     | –      | 140   |
