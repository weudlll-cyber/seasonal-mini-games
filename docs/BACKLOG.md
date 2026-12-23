# Backlog

The one open list. Closed items, old night sheets and earlier versions of this list are in [archive/](archive/) (the last full lists: [BACKLOG-2026-12-22.md](archive/BACKLOG-2026-12-22.md), [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md)). Decisions: [DECISIONS.md](DECISIONS.md).

## Kit v0.67.0 adopted (DECISIONS O301, O308): what is left

- Seasonal Target's player result at 1280 x 630 (fit 0.60, v0.67.0 run): the right column ("Leave match" row, "Next round", "Players" with its team line, then "Match standings" at its floor) is about 42 px taller than the window leaves, so the page's own scroller says "More below" under "Match standings". Cause: the column's least height (`.room-result-next` `min-height: min-content` plus the standings' floor of one row, `apps/web/src/round/roomResultSide.css`). Proposal: "Leave match" on the "Next round" heading's row (`match/NextRound.tsx`, `match/WaitingArea.tsx`), which gives back one row of the column.
- Mind Games' round log column is outside the fitted root (`round-column` is a sibling of the stage in `RoundBody.tsx`); moving it inside means the stage box and the column share one fitted parent. The half-cut row after "Joining this round has closed" is the kit's (v0.67.0 lists end in a half row under the sign by decision K213), so it is no longer a fault.
- The inactivity line ("N s left for your next guess") makes the round scroll at 1280 x 630 in Seasonal Target and Safecracker (not reproduced in the review pictures, which do not wait for the line; the line is drawn only after a wait).
- Own measuring the kit does not cover (checked against DELIVERY "v0.67.0" and the kit's hooks): `packages/ui/src/scene/useBox.ts` (the cheering row's width; the kit's `useDrawingBox` needs a height the caller sets), `games/seasonal-target/web/measure.ts` (`useTileSize`; as high as its tiles), `apps/web/src/round/useComposition.ts` (reads the kit's scale, places a part over the picture's edge), `games/mind-games/web/FlightBand.tsx` (reads where elements stand), `e2e/review/measure.ts` (the kit has no per-picture measure). The `min-height: 0` lines and the kit-class selectors stay until a picture check shows a rule the kit now covers.

## Seen at the owner's windows, not closed

- Guess The Number, Just in box at 390 x 844: 80 px, 78 px flipped (`signJumps`).
- Guess The Number, phone round: 2 of the first 3 ranking rows in sight (the player's pinned copy covers one).
- Mind Games, 390 x 844: a season icon in flight lies over a count for a moment (`coveredParts`).
- Mind Games, 1280 x 630: the rotated seat names at the foot of the ring cross with 31 seats (the ring's design).
- Mind Games, feed note "All N players are in" and whether a switch's coin should leave its card.
- A 1 px seam at 1279 x 663 (audit D8).

## Nightly findings

- Browsers: Firefox journey 38 (`e2e/mindGames.spec.ts:230`, timing, red since 2026-12-21); WebKit journey 22 (`e2e/target.spec.ts:177`, listed until two green runs on kit v0.65.x or later); journey 9 in Firefox (a browser crash inside axe).
- Sweep: red nightly since 2026-12-18, all outside the owner's windows (Guess The Number ranking rows at 1280 x 720 dark; Mind Games at 320 x 568 and 32 px; Seasonal Target at 1024 x 600). To be read on the first nightly after the merge.
- knip: red on master until the merge of 2026-12-22 (`knip.json`).

## Dependencies

- Renovate #47 (TypeScript 7) waits until typescript-eslint supports it.

## Tools not yet in the repository (nightly only)

jscpd, Stryker, zizmor/actionlint, Semgrep, dependency-cruiser.

## Needed from the website repository

- The login does not come back to the game: `LoginPage.jsx` `finish` navigates inside the app to `/games/mini-games/auth/website?next=...` and shows "Page not found"; a full page load of `next` for paths under `/games/` is needed (also `RegisterPage.jsx`, `DiscordSignupPage.jsx`). Found in the dress rehearsal of 2026-11-06.
- The In Season feed (halving days, spec/07 §5) and the run on the website itself.

## Waits for Mini Games' own server

- The load gate at 1 000 players on the reference VPS (L1, L4; the laptop and runner numbers are in the archive, [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md) question (r)); the production rehearsal ([PROD-READINESS.md](PROD-READINESS.md), [GO-LIVE.md](GO-LIVE.md)).
- The installer's `smg status` step in the website cases.

## Later games (roadmap only, DECISIONS O2)

[GAME-IDEAS.md](GAME-IDEAS.md).
