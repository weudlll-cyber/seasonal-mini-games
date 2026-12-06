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
