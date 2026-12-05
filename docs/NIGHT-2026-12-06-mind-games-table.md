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

**Open (needs the owner's word, each with a proposal)**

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
