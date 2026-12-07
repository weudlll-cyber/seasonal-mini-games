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
  in a row that still shrank); the row now takes their height there. A second narrowed re-check: see
  the report. Guess The Number and Safecracker keep their known 844 x 480 result (part B, B6).
- sk-compare once against `origin/master`: 63 screens changed, 19 unchanged, 6 not comparable;
  `C:\Users\weudl\SeasonalCompare\mini-games\0.55.0\index.md`. The changes are this branch's Mind Games
  scene (rounds 1 to 5) and the kit's newer looks since master's v0.52.1. Kept until after the merge.
- CI (draft PR #67): 47744996697 on `054f490` green; the last push's run is in the report.
- Pictures: `shots/2026-12-07-a` (9, light, with `play-through.txt`).
