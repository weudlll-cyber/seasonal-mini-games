# Night sheet, 2026-12-06: the Mind Games round's table look

Written for the owner, who looks at `feat/mind-games-table` (draft PR) in the morning. The chain of 2026-12-05/06: piece 1 (the merge of `feat/production`), piece 2 (Renovate), piece 3 (the table look), piece 4 (the Seasonal Target measurement). Every "green" below names its workflow (CI, Sweep, Release) and its run.

## Piece 1 — the merge (done)

- `feat/production` at `7ac0527` (326423a plus the test helper `expectSeasonlessIntro`) was merged into `master` with a merge commit, PR #62, `08b0e3d`. CI 47458677283 (workflow CI, all jobs including `verify`), Release 47458677053 and CodeQL 47458676664 on `7ac0527` were green. The first approval named `326423a`, whose own CI (47456796388, workflow CI) was red in `verify` (a lint error of mine in `e2e/mindGames.spec.ts`); I had mistaken the green Release run 47456797021 for it. The chain stopped there, the owner approved `7ac0527`.
- Master's CI for the merge commit: run 47460118292 (workflow CI), green, no job red.
- `feat/production` and `feat/kit-0.22` were in `master` (`git merge-base --is-ancestor`) and deleted on origin and locally; draft PR #57 shows as merged because its commits were part of #62.
- Remaining heads on origin: `master`, `renovate/digests-pin`, `renovate/postgres-19.x`, `renovate/typescript-7.x`.
- `pnpm exec sk-compare --clean mini-games` removed `C:\Users\weudl\SeasonalCompare\mini-games`.

## Piece 2 — Renovate (done as far as it could)

- #59 (minor and patch updates): master merged into the branch by a merge commit (the lockfile conflicted and was made again with `pnpm install --lockfile-only` from master's), `pnpm audit --audit-level high` found no high (1 low, 4 moderate), CI 47461490072 (workflow CI, all jobs green) on `00c6950`, merged as `0628d58`, master CI 47462371365 (workflow CI) green, branch deleted.
- #12 (the Node pin): already up to date with master (Renovate rebased it); its check `renovate/stability-days` is pending (minimum release age), `verify` was still running. Not merged: not all checks are green. Needs the owner's word or a later look.
- #60 (Postgres 19) and #47 (TypeScript 7) untouched, as instructed.

## Piece 3 — the table look (built, draft PR #67, not merged)

Spec 02e §11, §11.2; DECISIONS O200.

**Done**

- Desktop: the match standings in a left column (the platform's, as given, equal points sharing a place; the viewer's line tinted, strong and tagged "you"; the box scrolls inside itself with three places always in sight; no column in a match's first round, which has no standings yet), an oval felt with a wooden rim in the game's own tokens `--mg-felt`, `--mg-rim`, `--mg-rim-edge`, `--mg-on-felt` (light and dark), the countdown in the kit's title size on the felt (the round bar's number), the cards filled with their season colour, the icon on a round surface disc, the own card with a thick light outline and its pill, one name chip per player around the rim (colour dot from the delayed feed, the viewer's chip solid, "+N more" opening the Players panel), the same table for a spectator.
- Phone and a table without room for its oval (a narrow window, a large text: under 32 root font sizes of width): a felt box with the countdown and the cards in one row; no oval, no chips, no standings.
- The chips' data: the game's feed view carries `seats` (game-owned; a hidden switch left out). The standings: the web app already held them (the match details), so no server or contract change: the game panels get an optional `standings` list (`StandingRow` in the game SDK), passed on from the round screen. A platform change, listed here as asked: reason, the game cannot reach the match standings otherwise, and a client that ranked them itself would break the rule that the server decides.
- Reused: `clockText`/`phases.ts` helpers (`sinceOpening`, the private `left`/`resultMs`) for `tableClock`; the kit's `SeasonIcon`; the existing cards, frames, flight band and counts (only restyled); the platform's Players panel button for "+N more".
- Tests: `seats.test.ts` (chip colours from the feed, hidden switches, the viewer's chip, "+N more", places), `standings.test.tsx`, a views test for `seats`, the existing Mind Games unit tests and journeys kept.

**Checks (each "green" names its workflow)**

- Workflow CI, run 47499621245 on `799d748` (the first push of the table): all jobs success, `verify` and every `e2e-timing` shard included.
- Workflow Sweep, run 47499617853 on `799d748` (the one full sweep): red. Mind Games: 101 findings, all mine and fixed: the clock's size outside the tokens (now the kit's title token), card names cut at 390 × 844 with a 32 px font, the cards 40 px wide at 1024 × 600 with a 32 px font (the compact felt box). Re-checked once, locally, narrowly (probe and floors, the Mind Games journey only): only the finding below remains.
- Not mine, noticed and left alone: the sweep also fails for Guess The Number, Safecracker, Bomb Defusal and Seasonal Target at 844 × 480 and 32 px (the "Back to Play" / "Guess" button over the build badge, whose text "Mini Games · dev · feat/mind-g…" is long only because of this branch's name), and the result of Guess The Number and Safecracker at 844 × 480 (28 px and 20 px past the screen). Master's nightly sweep decides whether these are the branch name only.
- Workflow CI, run 47503335798 on `117c6f4` (the last code push; every job success: verify, docs, e2e, the five e2e-timing shards, image, ops, scan, security). The commit after it only adds this sheet's last lines (`[skip ci]`).
- Full runs: one sweep (the chain's one), two CI runs on the branch (the first push of the table and the last code push); the commits between carry `[skip ci]`.
- Screenshots (5, light and dark, 40 bots, with `play-through.txt`): orphan branch `shots/2026-12-06`, which the owner deletes after the review. One thing seen: at 1280 × 720 the bottom chip touches the line "Hide my switches".
- Morning preview (127.0.0.1 only, build badge `117c6f4`): dev stack and preview restarted on it; one fresh unstarted Mind Games match, 20 development bots, seed "look", code `3P3UXC`. Host: http://127.0.0.1:4410/login?next=%2Fgames%2Fmini-games%2Fauth%2Fwebsite&as=1001 then `#/match/3P3UXC` under `/games/mini-games/`; player: the same with `as=1002`. Quick Test seed for the same look: `look`. Three matches I started for the screenshots (YNBJFS, BRMPY9, SQ6HCV) run out by themselves; they were not aborted by hand.

**Open after the first night (answered in "Finishing round" below)**

1. **Flights from the chip.** A visible switch should start at the player's chip on the rim and land in the new card. Not built: the flight band is horizontal and measured between the cards (02e §11.1 items 3–6); starting on the rim needs a two-dimensional redesign of `FlightBand`/`flights.ts` and a new set of flight tests. Today's behaviour is kept. Proposal: its own task.
2. **Points on the cards** ("1 pt", "All 2 pts"). Not built: the round view carries no points before the result, and the client must not compute them. Proposal: the game's view says what each card is worth (the rules give it), then the cards show it.
3. **The pill.** The draft says "Yours", the existing words "✓ Your choice" are kept (journeys and spec use them). Proposal: keep.
4. **The standings' order** is the server's. Whether it is exactly the Mind Games order of the draft (equal points sharing a place, alphabetical inside) was not checked against the server's ranking code in this chain. Proposal: one server test of that order.
5. **Standings by large text.** With a large text or a narrow window the standings column gives way together with the oval. Proposal: keep.

**Line counts, this branch against master (added/removed):** `views.ts` 26/3, `views.test.ts` 21/0, `Table.tsx` 157/0 (new), `Standings.tsx` 48/0 (new), `seats.ts` 87/0 (new), `seats.test.ts` 105/0 (new), `standings.test.tsx` 42/0 (new), `table.css` about 250/0 (new), `mind.css` 26/8, `MindInput.tsx` 24/10, `FeedPanels.tsx` 13/8, `phases.ts` 7/0, SDK `web.ts` 12/0, `RoundBody.tsx` 17/5, `InputRow.tsx` 5/1, `InfoParts.tsx` 4/1. No file over 300 lines. Removed: the cards' old frame tint. Extracted: `isShut` out of `MindInput` (complexity).

## Piece 4 — the Seasonal Target measurement (not done)

Not started: it falls first when time is short, as the chain says. Nothing was changed in Seasonal Target, so nothing needs reverting. Proposal: run it as its own short task after the table is accepted, since the docked chat strip is the same K127 question.

## Look for the morning

See the end of the final message: the preview match, its code and links.

## Finishing round (2026-12-06, owner decisions of 2026-12-05)

Written for the owner. Pieces 1–9 of the finishing task, one after the other; every "green" names its workflow.

**Done**

1. **Flights from the chip** (spec 02e §11.1 item 4, DECISIONS O201). A visible switch or first choice flies from its player's name chip on the rim into the new card; a player folded into "+N more" starts at that chip; a hidden switch and every table without chips (the phone's felt box, the compact box) keep the flight between the cards. The flights are drawn in a layer over the table (`.mg-sky`, clipped at the table's edges, no clicks) because the card row clips; the timing, the coin turning over, the queue, the end-of-round speed-up, reduced motion and the counts are untouched. A flight in the air is placed again when the cards move (the table changing to the felt box). New files `chipOrigins.ts` (+ test: visible, hidden, folded, the placed start) and `bandLayout.ts` (the measuring, out of `FlightBand.tsx` for its 300 lines). The end-of-round speed-up keeps its tests (`flights.test.ts` `timesFor`).
2. **Points on the cards.** The view's `rules.worth` (new, from the same `worths` table `pointsOf` uses) says "1 pt" / "2 pts" under each card's name; the client computes nothing. The points are fixed by decision 84, not settings, so there is no setting to read. The phone's card hides it. Test: `views.test.ts` (every view carries it, equal to what the scoring gives) and `input.test.tsx`.
3. **The pill** stays "✓ Your choice"; recorded in 02e §11.2 and O201.
4. **The chip against Hide my switches.** The cause was the table, a shrinking flex item, being shorter than its oval, so the oval and its chips hung over the row below and the chat (also at 1366 × 768 and 1024 × 600). Now the table measures its own oval: where the stage leaves it less height than the oval and the chips need, the felt box takes over (like for a narrow table); the chip margin shrank from 1.9 to 1.1 rem. Measured on the preview with 40 bots: at 1920 × 950 the oval fits (no chip touches the row); at 1440 × 900 and below the stage leaves too little height for it, so those sizes show the felt box. Needs the owner's word: see open item 1.
5. **The compact felt box without standings** is kept and recorded in 02e §11.2.
6. **The standings' order** is tested at the server: `apps/server/src/league/standingsTies.test.ts` (equal totals share a place, a shared place listed by name, numeric-aware and case-insensitive, the player number last; Mind Games only). The server did already follow the order; nothing to fix.
7. **The build badge.** It showed the long branch name (wrapped over several lines). A branch name over 12 characters is now cut with an ellipsis in the label (the tooltip has the full name), so the label is about 54 characters and stays one line at 844 × 480 with the 32 px font; a window narrower than the label still wraps it (`BuildBadge.tsx`, `buildBadge.css`; test `buildBadge.test.tsx`; spec 10 §4; O201). A first try, one line cut by CSS, was flagged by the sweep as cut text (run 47525987328) and dropped.
8. **Renovate #12** (Node pin, `renovate/digests-pin`): not merged. Its CI run 47462463959 (workflow CI) was green in every job, as were CodeQL and Release's dry run; the only pending check is Renovate's own `renovate/stability-days` (the minimum release age of the Node release), a policy, not a fault. Nothing to fix; it merges when the gate opens.
9. **Seasonal Target, the docked-chat measurement.** Throw-away change: `layout: 'split'` in `games/seasonal-target/web/index.ts`, built in the preview, measured with a script (a 2-bot match, the grid has 400 tiles), then reverted (`git status` clean for it). Tile size in px (the tile is the hit area; the grid is 20 tiles wide):

| Size       | font | now (board layout)         | docked chat strip (split)                                  |
| ---------- | ---- | -------------------------- | ---------------------------------------------------------- |
| 1920 × 950 | 16   | board 861, tile 41         | board box 1856 × 861, tile 41, same grid                   |
| 1280 × 720 | 16   | board 631, tile 29.5       | tile 29.5, same grid                                       |
| 1024 × 600 | 16   | board 511 × 459, tile 20.9 | tile 20.9, same grid                                       |
| 844 × 480  | 16   | board 179, tile 6.9        | no board drawn (0 high), no tiles                          |
| 390 × 844  | 16   | board 374, tile 16.6       | no board drawn                                             |
| 320 × 568  | 16   | board 219, tile 8.9        | no board drawn                                             |
| 1920 × 950 | 32   | board 817 × 750, tile 35.4 | grid about 968 px high (tile 48.4): taller than the window |
| 1280 × 720 | 32   | board 587 × 520, tile 23.9 | tile 57.7, grid about 1150 px: taller than the window      |
| 1024 × 600 | 32   | board 467 × 350, tile 15.4 | tile 45.4, grid about 910 px: taller than the window       |
| 844 × 480  | 32   | no tiles (not drawn)       | no board drawn                                             |
| 390 × 844  | 32   | board 358, tile 15.8       | no board drawn                                             |
| 320 × 568  | 32   | board 278, tile 12.3       | tile 11.8                                                  |

No page scroll shows in either case (the round clips). Against 44 px: no tile reaches it at 16 px in either layout (41 at 1920 × 950 is the largest); the split layout only reaches it at 32 px, where the board no longer fits. Proposal: do not switch Target to the plain split layout. If the owner wants a chat strip under the board, build it as a layout of its own for the board (the strip below on a desktop, the phone's layout kept), with the loupe (the fine pick) as the way to reach a single tile, since 44 px tiles do not fit a 20 × 20 grid on any laptop window.

**Checks (each "green" names its workflow)**

- Unit tests of the touched packages (Mind Games, the web shell, the server's league test) and lint of the touched files; before each push only these (CLAUDE.md "How we check").
- Browser specs that cover the changes, once each, locally: `mindGamesFlights.spec.ts`, `mindGames.spec.ts`, `mindGamesPhone.spec.ts` (project chromium-timing) and `buildBadge.spec.ts` (project chromium), all green after the last code push.
- Workflow Sweep, run 47525987328 on `02acc1c`: red. 8 journeys failed; almost every finding (about 700 lines) was my one-line badge, whose cut text the sweep flags in every size where the label is wider than the window; dropped, the label is now short and wraps as before (piece 7). Not the badge: Mind Games result at 1024 × 600 (the result's own panel cuts the next-round box; "Round 2 in 1:49"); Guess The Number and Safecracker result at 844 × 480 (28 and 20 px past the screen, the finding of the first night); one special banner cut in Bomb Defusal or Target at 844 × 480 with 32 px ("Spring Herald: everyone got a"). Re-checked once locally, narrowly (probe and floors, the Mind Games journey only) after the badge fix: only the Mind Games result at 1024 × 600 remains, a screen this branch does not touch (the platform's result frame, which fits by the kit's fit); I did not find its cause, so it is open item 4. Table, flights, points: no finding in the sweep.
- Workflow CI, run 47530020392 on `b9b63b4` (the last code push, draft PR #67): all 12 jobs success (verify, docs, e2e, the five e2e-timing shards, image, ops, scan, security). The commit after it only fills in this line (`[skip ci]`).
- Full runs: one sweep (the chain's one) and one CI run on the last push; the commits between carry `[skip ci]`.

**Found while building, fixed**

- The flights' fade times (`--mg-fade`, `--mg-gone`) were set on the band, so flights drawn outside it had no animation at all; they now travel with each flight.
- A flight measured while the table was changing layout (the feed's first lines make the oval too tall) landed beside its card; the table's counts row now keeps the height it will have before the first count, and a flight in the air is placed again when the cards move.
- The e2e probe (`flightProbe.ts`) jumps the animations at a wave's birth and measures at once, so it can only judge a layout that is stable at birth: the reservation above keeps it so.

**Open (needs the owner's word, each with a proposal)**

1. **The oval's height.** It needs about 500 px (plus its chips and Hide my switches), which only a stage of about 950 px high leaves; a laptop (1280 × 720, 1366 × 768, 1440 × 900) shows the compact felt box. Proposal: keep for now; for the oval on laptops use the kit's fit scale for the table (scale floor 0.6), which needs the flights' px measuring to follow the scale: its own task.
2. **Flights between the cards on the felt box** stay horizontal (no chips there); proposal: keep.
3. **The sweep's remaining findings** (above): the Mind Games result at 1024 × 600, the two results at 844 × 480 and the banner. Proposal: the nightly master sweep tells which are the branch's; if the 1024 × 600 one is also on master it is the result frame's own task.
4. **The two earlier proposals** (pill "Yours", standings column with a large text) are decided (O201).

**Line counts, this branch against master (added/removed, `git diff --stat origin/master...HEAD`, once):** 41 files, 1454 added, 145 removed. New: `Table.tsx` 170, `Standings.tsx` 48, `seats.ts` 87, `bandLayout.ts` 77, `chipOrigins.ts` 58, `table.css` about 260, tests `seats.test.ts` 105, `chipOrigins.test.ts` 96, `standings.test.tsx` 42, `standingsTies.test.ts` 50. Changed most: `FlightBand.tsx` 140 lines touched (about 285 long after the measuring went to `bandLayout.ts`), `mind.css`, `views.ts`, `flights.ts`. No file over 300 lines. Removed: the band's own clipping role for the flights, the 60-line label/layout helpers inside `FlightBand.tsx` (moved, not deleted), the counts row's old 3.7 rem. Reused: `flights.ts` (placing, timing, the queue), `FlightBand` (waves), `pointsOf` (now through `worths`), `byRankThenName`/`tiesOf` and `standings` (the server test), the seats of the feed view, the kit's `SeasonIcon`.

**Noticed and left alone:** the sweep's earlier findings in Guess The Number and Safecracker (result at 844 × 480) are not touched; whether the badge change removed them is for this run.

**Preview for the morning:** two fresh unstarted Mind Games matches with development bots and seed "look" (20 and 40 bots), see the final message.
