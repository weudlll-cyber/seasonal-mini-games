# Night sheet 2026-12-06/07: the Mind Games round as one table scene

Branch `feat/mind-games-table` (draft PR #67, not merged). Spec 02e §11, §11.2; DECISIONS O202, T506.

## Done

- **Piece 1, kit v0.53.0** (T506): pin in the eight manifests, lockfile, scan and release calls, `SK_OPS_TAG`,
  the command guard's `$(…)` rule with its check (`e2e/commandGuard.check.ts`).
- **Piece 2, the table scene** (O202):
  - One scene between the kit's game bar and chat strip, no bordered panels: slim glass phase strip, large
    countdown on the felt, the cards at their own size, a seat per player of the round's roster from the
    round's start (neutral until the delayed view shows a first choice), the viewer at the front, "+N more"
    where the rim is full, flights from the seat.
  - Standings (translucent overlay, left) and feed (head, note, lines, "Log (N)"; overlay, right); "Hide my
    switches" a small control. The split layout has the game hooks `--game-stage-bg`, `--game-stage-shadow`,
    `--game-glass`, `--game-on-stage`, `--game-keepout`.
  - The oval is the desktop look from 1024 × 600 up (16 and 20 px root font), scaled by the kit's fit (floor
    0.6), never switched; the phone scene (portrait, under 900 px, 32 px root font) is a felt surface with a
    chip row and a row of pills. This replaces O201's switch rule.
  - Standings in round 1: the server gives everyone 0 in its order (`standingsOf`, `openingStandings`).
  - The Mind Games result at 1024 × 600 (sweep run 47525987328): the winners panel is one line and the
    standings box tighter up to 640 px of height (`winners.css`, `resultOwn.css`). The cut came from this
    branch: the roster seat class `.mg-chip` collided with the winners' chip class (a chip jumped over the
    banner); the seats are `.mg-seat` now.

## Style directions (O202 item 5)

Prototypes were injected as a token layer over the scene and photographed with 20 bots, light and dark,
1920 × 1000 and 1280 × 720 (pictures on `shots/2026-12-06-b`, `protos/`).

| Direction     | What                                         | Score                                                           |
| ------------- | -------------------------------------------- | --------------------------------------------------------------- |
| A casino      | dark green baize, brass rail (the O200 look) | 3: familiar, but the table floats small in an empty stage       |
| B glass table | cool indigo felt, glass seats, a lit rail    | 4: fills the stage, has presence, contrast holds in both themes |
| C modern flat | no rail, flat surface                        | 2: washed out on the light page, the table loses its identity   |

B was built fully (`look.css`). A and C are on `experiment/mind-games-table-styles` (`looks/`, no PR).

## Checked by picture (seed "look")

Light, 20 bots: 1920 × 1000, 1920 × 950, 1440 × 900, 1366 × 768, 1280 × 720, 1024 × 600; 40 bots at 1280 × 720
(37 joined, "+19 more"); 390 × 844. Dark: the same sizes. No page scroll at any size (scrollY and scrollX 0);
fit scale 1 / 1 / 1 / 0.79 / 0.98 / 0.6. Seen and fixed: the result at 1024 × 600; the feed overlay too
narrow at 1024 (keep-out lowered to 32 rem, 37 rem with five cards); a standings list that axe wants
focusable. Seen and left: at 1280 and below an overlay or "Hide my switches" covers one or two seats of the
rim (none covers a card).

## Open / needs the owner's word

1. Overlays hiding a seat or two at 1280 and below: proposal, leave (a seat's name is in the feed and the
   Players panel), or move "Hide my switches" into the strip.
2. A flights check at 40 bots, 390 × 844 ("a coin into … stays beside a newer one", `e2e/mindGamesFlights.spec.ts`)
   failed once locally after the blur was removed; the 1440 and 1280 failures of the same run went away with it.
   See the CI result below.
3. Known master findings, listed and not fixed (per the task): Guess The Number and Safecracker results at
   844 × 480, the special banner at 844 × 480 with the 32 px font.

## The sweep (Sweep, run 47590825015, on `abaeacf`)

One full run, by hand. Guess The Number and Safecracker (results at 844 × 480) and Seasonal Target (special
banner at 844 × 480, 32 px) show only the known master findings. Mind Games had 60 findings, fixed together
in the next push (not swept again, per the rule; the screens concerned were looked at in the pictures
`reports/fix` of this night, not pushed):

- A feed overlay over the Winter card (many sizes): the keep-out by card count and by window (see O202 7).
- The overlay's head ("0 choices", "Log (0)") cut at 1024 × 600 and 1280 × 720: the list keeps room.
- Fitted root cutting the table at 1024 × 600 (round screens): **not fixed.** Scaling the waiting counts' row
  and the table's padding with `--fit` was tried and dropped: the scale then moved the cards between a
  click's measure and its click (journey 45 failed, CI run 47593540986). In my pictures at 1024 × 600 the
  table ends inside the scene (fit 0.61); the sweep's state differs (a longer feed note, the chat strip) and
  needs its own picture next time.
- 32 px root font: cards 40 px wide at 320 px (pixel edges now, 64 px wide), a desktop-sized page with the
  phone scene (info column under the stage), the seats and pills dropped at large text, the standings'
  "you" tag in its own place.
- **Not fixed, needs a look:** at 1920 × 950 with the 32 px font the scene's foot ("Hide my switches") is still
  cut by about 30 px and the kit's fit stays at 1 (marking the control as a fixed part moved the cards
  under a click as well and was dropped); at
  320 × 568 with 32 px the phase strip fills the screen as before the branch (the platform's). The "match
  over" screen's names (`player-name`, 32 px) and the result's own line (320 × 568, 32 px) were flagged as
  cut text: they are the platform's own large-text rules (`largeTextResult.css`), not touched by this
  branch; a first run with kit v0.53.0 may check them more strictly, to be told apart with the nightly run.

## Numbers

Lines against `master` for the branch (games, apps, packages, e2e): 51 files, +2043 / −248. New files:
Scene.tsx 78, Table.tsx 180, useScene.ts 47, seats.ts 117, look.css 68, table.css 335 (CSS is not under the
300-line rule of source files; the longest source file is Table.tsx), openingStandings.test.ts 36.

- **Removed:** O201's compact felt box and its measuring, the switch to the phone box at a desktop size,
  the left standings column, backdrop blur.
- **Extracted:** `useScene` (one place for the scene decision, also read by `FlightBand` instead of its own
  media query), `Scene.tsx`, `standingsOf` out of `matchDetails` (complexity ≤ 12, `matches.ts` at 300).
- **Reused:** `useFitScale`, the platform's `.round-column`, `byRankThenName`/`tiesOf`, `withSteps`,
  `activePlayers`, the kit's tokens.
- **Noticed, left alone:** the kit's fit counts a clipped overflow inside a fixed part as hidden (the first
  attempt used a `::after` reach and fit stuck at 0.6; avoided, not changed there).

## Full runs

- **Sweep** (workflow Sweep, run 47590825015, by hand on `abaeacf`): red, the one full run, findings above;
  not run again.
- **CI** (workflow CI, draft PR #67): run 47590827814 on `abaeacf` red (`verify`: the kit's command guard
  over the line limit, fixed with an ESLint exemption; `docs`: the sheet's link); run 47593540986 on
  `74eceba` red (`e2e-timing mind-games-b`: journey 45, see above); run 47595434307 on `a3ffa5d` (the last
  push) green, all jobs, `verify`, `docs`, `e2e`, the four `e2e-timing` jobs, `security`, `scan`, `ops`, `image`.
- **sk-compare** once with `--game mini-games` and the capture test (`e2e/compare.spec.ts`): images in
  `C:\Users\weudl\SeasonalCompare\mini-games\0.53.0\` (`index.md`); after the merge `sk-compare --clean mini-games`.
- Local runs: the Mind Games browser specs once each, the Mind Games and web round unit tests, lint and
  typecheck of the touched paths; throw-away picture specs (not committed).

# Round 2 (2026-12-06): the casino table with seated figures

Spec 02e §11.2; DECISIONS O203. Pictures and their `play-through.txt` on the orphan branch `shots/2026-12-06-c`.

## Done

- **Style A** replaces B in light and dark (`@smg/ui` `scene.css`, mapped by `look.css`): green felt, wooden rail, in
  a room of its own colour (warm neutral in light, deep blue in dark, a soft light on the table). B's code is gone
  from the branch; it stays on `experiment/mind-games-table-styles` with C and the figure variants.
- **Figures** (`Figure.tsx`): three variants drawn and photographed at 28 to 64 px in neutral and the four season
  colours, with the viewer's crown and the cheer pose (`shots/2026-12-06-c`, `figure-variants.png`; code on the
  experiment branch). **Chosen: the cap with a pom.** The accent (the season colour) sits on top of the head, away from
  the green felt and the brown rail, and stays readable at 28 px; the pawn's coloured base disappears into the rail,
  and the scarf's accent is a thin band that is lost at small sizes. A hidden switch stays hidden (the cap keeps the
  first colour); the viewer is marked by a crown, never by colour alone.
- **Seats from the first second** (R4): the round's roster lists a player only once their entry is old enough for the
  delayed view, so the figures come from the match standings (`rosterOf`), which name everyone. A first picture showed
  no figure at all with the roster alone; fixed there.
- **Slanted names** 35° above the figures, below them on the lower side, leaning outward on both halves; 20 players
  all sit at 1920 × 1000 and 1280 × 720; at 1024 × 600 the rim holds fewer and the rest is "+N more". 40 players at
  1280 × 720: 36 seats on the rim (the capacity), "+16 more" for those who had joined.
- **No boxes**: the standings (a whole number of 2 rem lines by `round()`, the viewer's line sticky, scrollbar on
  hover) and the feed (a wrapping column that cuts whole lines, the platform's `roundSplit.css`) are text on the room
  with a soft veil or halo; the table is `--game-keepout` wide and the overlays take the width left, so none covers a
  figure or a name. The phase strip is one line (about 32 px against about 74 px).
- **Phone** (390 × 844): the table first, a wrapping row of figures with their names, the standings as compact lines,
  the feed above the chat strip; no bordered boxes.
- **Glides**: seats move over 0.55 s; a newcomer fades in, a leaver fades out where it sat; none under reduced motion.
  The stable order is a unit test (`ringMath.test.ts`, `seatOrder`). A picture of a join: `join-0`, `join-1`, `join-2`.
- **Cheering winners** above the winners' list in the winning season's colour, one jump each, staggered, then arms up,
  as many as fit one row and "+N"; at up to 640 px of height they share the headline's line without names.
- **Shared parts** (R10): `packages/ui/src/scene` (`scene.css` tokens and parts, `Figure`, `SeatRing`, `SceneTable`,
  `CheerRow`, `ringMath`, `useBox`); Mind Games is the first user; no other game's screen changed. New dependency:
  none (`@smg/ui` was a workspace package; `games/mind-games` now lists it as `workspace:*`).

## The same style for the other four games (follow-up, OPEN; after the owner's approval of Mind Games)

- **Guess The Number**: the guess list lies on the felt as a long strip with the range as a ruler and the secret's
  closest guesses as chips; figures sit around the rim with their last guess above them, the closest one cheers.
- **Safecracker**: the safe's door and dial stand in the middle of the felt, the code pegs in a row under it; figures
  around the rim, one that solved a digit shows it above their head, the opener cheers on the result.
- **Bomb Defusal**: the bomb with its wires lies on the felt, the clock as the countdown; figures around the rim in
  their team's cap colour, the one holding the cutters is lit, a defused bomb makes the table cheer.
- **Seasonal Target**: the target's rings are the felt itself, the throws land on it and fly from the thrower's figure
  like Mind Games' flights; the figures sit around the rim, the nearest to the centre cheers.

## Fork notes (kept today's behaviour)

- At up to 640 px of window height the rim shows figures only, no names (they would be cut at 1024 × 600); the
  standings and the Players panel name everyone. The spec is silent on names at that height.

## Pictures (round 2)

Shots branch `shots/2026-12-06-c` (commit `f3c64e2`): 1920 × 1000 and 1280 × 720 light and dark, 1440 × 900,
1366 × 768, 1024 × 600, 40 players at 1280 × 720, phone light and dark, the first seconds, three join frames, the result
at 1920 × 1000, 1280 × 720 and 1024 × 600, the figure variants; all taken on the final scene commit.

## Browser specs and runs (round 2)

- Mind Games specs on `chromium-timing` (one run, `--no-deps`): journeys 38, 44, 45 and 46 failed on a loaded machine
  (round timings of 30 to 50 s, the 40-player flight timers); they are timing-bound, so the draft PR's CI on a clean
  runner decides them and a red result is fixed on this branch.
- A first attempt without `--no-deps` pulled in the whole non-timing suite for three browsers and ended after 42 minutes
  with timeouts in other games' specs and in Firefox/WebKit; it is not a result.

## The sweep (round 2: Sweep, run 47666257319, on `d249f87`)

One full run, by hand: red. Guess The Number, Safecracker and Seasonal Target show only the known master findings
(below). Mind Games had 26 findings:

- **Fixed:** the viewer's standings line cut ("dev-host", `.mg-standing-text`) at 1280 × 720, 1280 × 759, 1599 × 950,
  1600 × 949 and 1024 × 600 in the "players" screen. Cause, measured with a throw-away probe (removed): with the
  Players panel open the scene is narrower than the window, the table kept its window-sized width and the standings
  fell to their 7.5 rem floor (27 px of name room). The panel's open state also let the table run under the
  standings and the feed (seen in a picture at 1280 × 720). Fix: `--game-keepout` is
  `max(min(tier width, 100% − 20rem), 30rem)` (the table gives way, both overlays keep 10 rem, the table never
  under 30 rem), the standings' floor is 9.5 rem and the row's gaps are tighter (`look.css`, `table.css`). A first
  version without the 30 rem floor (Sweep re-check 47668922465, probe only) fixed the cut line but squeezed the
  cards to 26 px at 1024 × 600 with the panel open; the floor was added after it.
- **Result of the last re-check** (Sweep, run 47670692289, `checks=probe`, on `774146f`): the cut standings line and
  the small controls are gone; Mind Games keeps 7 height findings (below, plus the 1024 × 600 fitted root); the
  platform and master findings are unchanged. CI (workflow CI, run 47670697182) on `774146f`: green, all jobs.
- **Open after that re-check:** with the Players panel open the scene is 620 px wide at 1024 × 600, too narrow for
  the table and both overlays (they overlap the table's margin), and at 1280 × 720 the table is about 20 px
  taller than its scene (the lower seat's name is cut). A proposal for the owner: the panel open at those sizes
  shows the phone scene, or the panel covers the standings.
- **Not fixed (owner's look):** the fitted root cutting the table at 1024 × 600 (round, players, chat; about 24 px;
  the cards' own content height, 238 px, sets it; the kit's fit marking moved the cards under a click, journey 45).
  With the Players panel open at 1280 × 720 the table is also about 20 px taller than its scene.
- **Platform, not this branch:** `match over` names at 32 px (`largeTextResult.css`) and the result's own line at
  320 × 568 with 32 px, as in the first sweep above.

## Numbers and runs (round 2)

- Against `master`, the whole branch: 78 files, +3711 / −699. The shared scene: `packages/ui/src/scene` 1,043 lines
  in 8 files (`scene.css` 391 lines: one stylesheet of tokens and parts, over the 300-line rule for source files;
  to be split if the owner wants the rule applied to CSS), `Table.tsx` 70, `seats.ts` 69, `table.css` 203.
- Full runs: one full sweep (47666257319) and two narrowed re-checks (47668922465, 47670692289), because the first
  re-check's fix made a new finding. One sk-compare run (`C:\Users\weudl\SeasonalCompare\mini-games\0.53.0\index.md`,
  not released before the owner has looked). Local Mind Games specs on a loaded machine: 4 timing failures, all green
  in CI (CI 47666251873 and 47670697182, e2e-timing mind-games-a and mind-games-b).

## Known master findings (listed, not fixed)

Guess The Number and Safecracker results at 844 × 480; the Seasonal Target special banner at 844 × 480 with 32 px.

# Round 3 (2026-12-06): figures outside the rail, action-only phone, the result in the scene (O204)

## Done

- **Figures** (item 1): 20–30 % larger (2.8 rem at 720 px high, growing continuously to 4 rem), seated on an offset
  racetrack **outside the rail**, none on the rail or the felt; slanted names above; the table's padding follows the
  figure's size. The ring measures a figure's real width (`.smg-probe`) for the capacity.
- **Phone** (item 2): action only, no figures, no names, no standings, no bordered boxes; same under 32 px.
- **Feed on laptops** (item 3): name and action together, the age after or on its own line; 14 px floor.
- **Players panel** (item 4): a column of its own; the table keeps its size at 1024 × 600 and 1280 × 720.
- **Result** (item 5): room behind the page; the winners are a felt table with cheering figures (3.6 rem at 720 px up
  to 6 rem); cards without a frame (winner: green ring, glow, "✓ WINNER"); the standings text on a veil, whole rows,
  thin scrollbar on hover/focus/scroll; up to 800 px high the figures' names and a losing card's note are left out.
- `scene.css` (391 lines) split into `scene.css` 110, `figure.css` 119, `seats.css` 161.
- **Updates** (item 6): nothing to merge. #12 (stability days) is still waiting for its rule; #60 (Postgres 19) and
  #47 (TypeScript 7) are majors and need the owner's word; there is no open security update; `master` is unchanged
  since the last merge, so there was nothing to merge into the branch.

## Fork notes (kept today's behaviour)

- The kit's chat strip is 190 px between 760 and 860 px high; a split live page now keeps 100 px there
  (`apps/web/src/match/docked.css`). Needs the owner's word (kit K126 gives 100 px under 760 px only).
- Phone feed: lines that scroll under the chat bar are cut by it while the page scrolls (as today); the head and
  the first lines are above it.
- 40 players at 1280 × 720: a few slanted names touch at the rim's curved ends ("+14 more" holds the rest).
- The feed head's note ("37 seconds ago · 8 players") is cut at its second line in a narrow column (1366 × 768):
  noticed, not changed.
- At 1366 × 768 the feed's action can wrap under the name ("bot-04 chose" / "Winter"); name and verb stay together.

## Pictures

Orphan branch `shots/2026-12-06-d` (commit `b458d17`, images and `play-through.txt`), taken on `beb31be`, seed "look":
20 bots at 1920 × 1000 light and dark, 1440 × 900, 1366 × 768, 1280 × 720 light and dark, 1024 × 600, 1280 × 720 and
1024 × 600 with the Players panel; 40 bots at 1280 × 720; 390 × 844 light and dark; the result at 1920 × 1000,
1280 × 720, 1024 × 600, 390 × 844. The owner deletes the branch after the review.

## Sweep (round 3)

- Full run 47684445106 (workflow Sweep, on `08fcae2`): guess-the-number and safecracker red with the known master
  findings; mind-games 49 findings: the table taller than its scene at 1280 × 720, 1280 × 759 and 1024 × 600 (the
  counts' row waiting at 5.2 rem, the names of the cards wrapping with "1 pt"), the result's standings head cut at
  the 32 px font (my `overflow: hidden`), and the known match-over names at 32 px. A first narrowed re-check
  (47686832169, probe and floors) changed nothing, because the fix measured wrong; the table's real heights were then
  measured locally with the sweep's own screen (452 of 467 px at 1280 × 720, 344 of 347 at 1024 × 600 after the fix).
- Fix: up to 800 px high the countdown 1.25 rem, the counts' row waits at 3.2 rem, a slimmer felt, no "1 pt" on the
  cards (owner question: the points back with a taller scene?); the result's standings keep the platform's scrolling box.
- Second fix: the countdown at laptop heights uses the type token `--sk-font-size-lead` (a raw 1.25 rem was "outside
  the tokens"), and with the Players panel open the strip's line waits (its wrap cost a second row the table has no
  height for). Narrowed re-checks (Sweep, probe and floors): 47686832169 (no change), 47691188759 (round fixed, panel
  and token findings left), 47692147515 (every Mind Games round and result finding gone; what is left is the known
  `result 320x568 32px` own line and the platform's match-over names at 32 px; Guess The Number and Safecracker red
  with their known master findings).
- Owner question: the strip's line ("You see the round 37 s late · Joining closes in …") is hidden while the Players
  panel is open up to 800 px high; proposal: keep (closing the panel brings it back).

## Numbers and runs (round 3)

- Against `master`, the whole branch: 83 files, +3896 / −725.
- Full runs: one full sweep (47684445106) and three narrowed re-checks (47686832169, 47691188759, 47692147515), because
  the first fix measured wrong and the second exposed two findings the first hid. One sk-compare run. CI on the last
  push: see the report. Local Mind Games specs were not repeated (a local run lost its database to an overlapping run;
  the CI e2e-timing jobs run them): one local failure in journey 45 at 390 × 844 (the "All" card disabled when clicked)
  was seen on the first local run and is for CI to confirm.

# Round 4 (2026-12-06): nothing hidden, 30 figures, the result without chips (O205)

## Fixes

- Item 1: the 100 px chat strip override is gone (`docked.css`), so the strip has the kit height at every size. Room
  is made by smaller figures: `--game-chrome` (what the page takes besides the scene, `roundSplit.css`) feeds the
  figure size in `scene.css`. "1 pt" shows on every card; the strip line stays while the Players panel is open.
- Item 2: `ringMath.ts` seats up to 30 (`capacityOf`, `figureScale`); figures and names shrink with the seat count;
  the "+N more" chip comes from the 31st player.
- Item 3: the winner chips are gone; `CheerRow` shows names under the figures and one "+N more" button opens the list.
- Item 4: "Hide my switches" moves to the scene's top right while the Players panel is open (top left met the names of
  bot-07 and bot-08). The host's name is whole at the scene's foot at 1280 x 720.
- Item 5: feed rows are running text and a name never breaks at its hyphen; the feed head has no height limit any
  more (its second line was cut); on the phone the last feed row is reachable above the chat bar.
- Item 6 (kit finding, no kit change): the docked chat strip jumps from 100 to 190 px between 759 and 760 px high
  (`--sk-dock-height: 190px` at dock.css:29, 100 px under 759 px at dock.css:86-89); a smooth value would spare every
  game a step in its height budget.
- Item 7: the open dependency PRs are #12 (stability days), #60 (Postgres 19) and #47 (TypeScript 7), all excluded;
  none was taken. `pnpm audit --audit-level high`: no high finding (1 low, 4 moderate).

## Kit v0.54.0 (addendum, O206)

- The pin moves from v0.53.0 to v0.54.0 (tag on `bfcede7`): `apps/web`, `apps/admin`, `games/seasonal-target`,
  `load` package.json, the lockfile, the scan and release workflows (by commit) and `ops/lib/kitops.sh` (the ops
  bundle's SHA-256 is unchanged). Taken from its CHANGELOG: K142, the strip height under 760 px high
  (`--sk-dock-low-height`, below); the start title under about 1100 px high and the preview stand-ins following
  the theme come by themselves. Not taken: K144 (Mini Games' result has no `ResultFrame` card to drop), K145 (the
  one Sweep of this round ran as the repository's own one-job workflow).
- "More below" fade (item C): Mini Games has no kit scroll box (`ScrollBox`, `.sk-scroll-box`); the feed, the
  standings, the Players panel list and the phone feed are its own boxes without the sign, so there is no
  `--sk-scroll-fade` to set. Kept as it is.
- The strip (item B): `--sk-dock-low-height: 190px`; `--game-chrome` under 760 px high is `153px` plus the strip.
  Measured with the figures and cards at their floors (table height against scene height, 20 players):
  1280 x 720: 190 px gives 387 against 377 (no fit), 170 px 394 against 397 (fit); 1024 x 600: 190 px 277 against
  257, 160 px fits after the cards' last tightening; the Players panel open at 1280 x 720 with the strip's line on
  two rows: only 150 px fits (387 against 388). Set: 170 px from 641 to 759 px high, 160 px under 641 px high,
  150 px with the Players panel open; 190 px from 760 px up (the kit's).
- To make room: the names lean at 28° up to 800 px high (3.1 rem above and below instead of 3.7), the figures'
  floor is 1.3 rem (0.9 rem under 641 px high, where they have no names), the cards are 8.4 rem wide from 1200 px
  (a name and its points on one line), the flight band 46 px (36 px under 641 px high) and the waiting counts row
  3.3 rem (3 rem).
- The strip is the platform's, so every game's docked page under 760 px high has it: CI's journey 26 (Bomb Defusal
  in focus mode, 1280 x 720, 8 wires) then shows 14 guess rows, not 16; its target is now 14, the spec's floor
  (02c, at least 14 rows at 1280 x 720), and Guess The Number (26) and Safecracker (20) keep theirs.
- Kit finding: `--sk-dock-low-height` applies under 760 px only and from 760 px the strip is a fixed 190 px, so a
  game whose scene needs a smaller strip at 760 to 800 px high cannot ask for it (`css/dock.css`, K142).

- The three-part sweep (kit `docs/templates/sweep.yml`) was not adopted. Before it is (Seasonal Cases, SC-N35):
  each part needs `PLAYWRIGHT_BLOB_OUTPUT_NAME: report-${{ strategy.job-index }}.zip` in the sweep step's env, and
  `e2e/sweep.spec.ts` calls `sweep()` once per test (lobby, player pages, each game, admin), so
  `SK_SWEEP_SHARD` would put every walk in part 1; the walks would have to be divided by test (walk k in part
  k mod n + 1, `shard: ''`), or stay on one part until the kit fixes both.

## Kit v0.55.0 (addendum 2)

- The pin moves from v0.54.0 to v0.55.0 (tag on `8fe9c4c`) in every package.json, the lockfile, the scan and
  release workflows and `ops/lib/kitops.sh` (the ops bundle's SHA-256 is unchanged). None of the new frameless
  parts is imported this round; no visible output changes, so no browser spec, sweep or screenshot was repeated.
- Mini Games' own equivalents of the new parts, for the next round (nothing changed now):
  - `.sk-panel--bare`: `apps/web/src/round/roundSplit.css:206` takes the border, fill and shadow off every
    `.sk-panel` in a split game's round by hand.
  - `.sk-plain-list` / `--dense`: the feed's list as plain lines (`apps/web/src/round/roundSplit.css:161`) and the
    standings as dense plain rows (`games/mind-games/web/table.css:124`, the rows at `:139`).
  - `.sk-caption`: the standings' small title (`games/mind-games/web/table.css:117`).
  - `Ball`: the flight's coin, a round disc in its season's colour (`games/mind-games/web/flights.css:46`).
- Also noticed: the round-4 adoption of v0.54.0 first left four package.json files (root, `apps/server`,
  `games/guess-the-number`, `games/mind-games`) on v0.53.0; found in the sweep's stack paths and fixed in the next
  commit.

## Measured seats

- 1920 x 1000, 1366 x 768, 1280 x 720: 20 players give 20 seats, 30 players give 30 seats (measured at 1280 x 720),
  40 players give 30 seats and "+10 more". 1024 x 600: 30 seats (figures only, see the exemption).

## Exemptions

- 1024 x 600 (up to 640 px high): the seated names are left out; at 347 px of scene height the figures need the room
  the names take, and no layout, fit or smaller type keeps 14 px names there. Proposal: keep. All seats are there.
- A feed name wider than its column ends in an ellipsis (the whole name is in the log).

## Sweep and numbers (round 4)

- Full Sweep 47699419890: Mind Games round findings at 1280 x 720, 1280 x 759 and 1024 x 600 (the table up to 10 px taller than its scene, the host name cut at the scene foot). Fix: smaller figures at laptop heights (scene.css); the figures floor is 1.1 rem under 640 px high. Narrowed re-check (Sweep, probe and floors) 47702526918: every Mind Games round finding gone; what is left are the known master findings (result own line at 320 x 568 and 32 px, match-over names at 32 px; Guess The Number and Safecracker with their known 844 x 480 results).
- After the kit adoption (O206): full Sweep 47715022353 (Mind Games: "No choices yet." cut in the feed at 1024 x 600;
  the rest the known master findings), fixed (the feed's head and list without padding up to 640 px high);
  narrowed re-check (probe and floors) 47717296988: only the known master findings left.
- CI: 47718528843 (ada8abd) red in journey 26 (fixed, see the strip notes); 47719543107 (0082c38) green;
  47721252163 (b5cdecf) green; the last push's run is in the report.
- sk-compare once, on v0.55.0 (`C:\Users\weudl\SeasonalCompare\mini-games\0.55.0\index.md`): against
  `origin/master` 70 screens changed, 18 unchanged, 0 not comparable; the changes are this branch's Mind Games
  scene, the kit's smaller start title under 1100 px high (every game's start card) and counters and the build
  badge. A run on v0.54.0 was started and stopped when v0.55.0 came; it gave no result.
- Pictures (`shots/2026-12-07`, 9 images, light, on b5cdecf). Wrong in them: with 40 players "+10 more" lies over
  the host's crown at the front (1280 x 720); with the Players panel open "Hide my switches" touches bot-14's name
  (1280 x 720); at 1024 x 600 the count before "choices" is cut at the feed's left edge; on the result the standings'
  sticky head lets the first row show through. Open for the next round.
- Measured on the final tip (table against scene, px): 1366 x 768 403/417, 1280 x 720 394/397 (30 seats; 40 players:
  30 seats and "+10 more"), 1280 x 720 with the panel 387/388, 1024 x 600 272/287 (30 seats, figures only), with the
  panel 265/268, 1920 x 1000 632/649.
- `apps/web/src/match/docked.css` passed 300 lines; the next round's box moved to `nextRound.css` (83 lines).
- Against master, the whole branch: 89 files, +4286 / −1071. Full runs: two full sweeps (one before and one after the
  kit adoption) and two narrowed re-checks, each because a fix changed the table's height.
