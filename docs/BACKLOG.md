# Backlog

The one open list. Closed items, old night sheets and earlier versions of this list are in [archive/](archive/) (the last full lists: [BACKLOG-2026-12-22.md](archive/BACKLOG-2026-12-22.md), [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md)). Decisions: [DECISIONS.md](DECISIONS.md).

## Kit v0.67.0 (waits for the tag; DECISIONS O301, O308)

- Replace the copied rule sections of CLAUDE.md and HOW-TO-CHECK with the pointer to the kit HANDBOOK.
- Remove own measuring and overrides the kit then covers: the `min-height: 0` lines, the kit-class overrides, `packages/ui/src/scene/useBox.ts`, `games/seasonal-target/web/measure.ts`, `apps/web/src/round/useComposition.ts`, `FlightBand.tsx`, `e2e/review/measure.ts`.
- Mind Games' winners' board: adopt `data-sk-gives-way` (ends O247 amended; the board returns where there is room).
- Seasonal Target's player result at 1280 x 630: "Match standings" cut at fit 0.6 (kit v0.66.9 `footCut`/`bandFits`).
- Mind Games' log column into the fitted root; the round log row half cut after "Joining this round has closed" (host and player out, 1280 x 630 and 1279 x 663).
- The inactivity line ("N s left for your next guess") makes the round scroll at 1280 x 630 in Seasonal Target and Safecracker.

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

- Renovate #87 (fast-check 5): fast-check 5 has no default export, no `fc.check`, and `fc.assert` returns a promise: 24 test files `import fc from 'fast-check'` (to `import * as fc`), 43 `fc.assert` calls need `await`, and `games/registry/src/phased.conformance.test.ts:192` uses `fc.check(...).failed`. A migration of its own; a decision, not a fix.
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
