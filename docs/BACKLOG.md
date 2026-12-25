# Backlog

The one open list. Closed items, old night sheets and earlier versions of this list are in [archive/](archive/) (the last full lists: [BACKLOG-2026-12-22.md](archive/BACKLOG-2026-12-22.md), [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md)). Decisions: [DECISIONS.md](DECISIONS.md).

## Kit v0.67.0 adopted (DECISIONS O301, O308): what is left

- Mind Games' round log column is outside the fitted root (`round-column` is a sibling of the stage in `RoundBody.tsx`); moving it inside means the stage box and the column share one fitted parent. The half-cut row after "Joining this round has closed" is the kit's (v0.67.0 lists end in a half row under the sign by decision K213), so it is no longer a fault.
- Own measuring the kit does not cover (checked against DELIVERY "v0.67.0" and the kit's hooks): `packages/ui/src/scene/useBox.ts` (the cheering row's width; the kit's `useDrawingBox` needs a height the caller sets), `games/seasonal-target/web/measure.ts` (`useTileSize`; as high as its tiles), `apps/web/src/round/useComposition.ts` (reads the kit's scale, places a part over the picture's edge), `games/mind-games/web/FlightBand.tsx` (reads where elements stand), `e2e/review/measure.ts` (the kit has no per-picture measure). The `min-height: 0` lines and the kit-class selectors stay: removed in three batches on 2026-12-23 (the desktop rules of `apps/web/src/match/*.css`; the same without `docked.css` and `match.css`; the games' and `@smg/ui`'s), the pictures got worse each time (every result page lost its height chain and fitted at 1.5; the waiting room's "More below" sign took the whole room's width; Mind Games' pre-picks box lost its sign and cut "Round 4"), so all three were reverted. They are our own flex and grid chains, not something the kit covers.

## Seen at the owner's windows, not closed

- Guess The Number, Just in box at 390 x 844: 80 px, 78 px flipped (`signJumps`).
- Guess The Number, phone round: 2 of the first 3 ranking rows in sight (the player's pinned copy covers one).
- Mind Games, 390 x 844: a season icon in flight lies over a count for a moment (`coveredParts`).
- Mind Games, 1280 x 630: the rotated seat names at the foot of the ring cross with 31 seats (the ring's design).
- Mind Games, feed note "All N players are in" and whether a switch's coin should leave its card.

## With the kit rebuild (DECISIONS O317, O319)

- Guess The Number result room scrolls by 1 px at 1279 x 663 at 1.5 (`scrollHeight` 429, `clientHeight` 428): the kit lets the parts reach a pixel short of its box while the room stands 2 px short. The fix of 2026-12-24 was reverted (it cut the closest room by 32 px at 1280 x 720). Checked again when the kit's rebuilt fit core is adopted.

## Nightly findings

- Browsers #49 (run 51710525215, 2026-12-25), one failure, STAYED from #48: Firefox journey 38 (`e2e/mindGames.spec.ts:229`, step `firefox-timing`), `bandClear` at the phone size after the resize (line 277; the same check at 1280 x 720, line 269, passes): "the flight band covers nothing" got four `mg-choice`, the same four on both nights, so not a flake. The workflow kept no trace, so the cause is open between a test that reads before the scene has changed to `phone` in Firefox (c) and the kit's scene marks (b); the trace fix is branch ci/browsers-keep-traces (each step writes to its own folder under test-results); two manual runs on it, 51798032822 and 51803745991 (2026-12-25), were both green, so journey 38 passed and no trace exists yet: class still open, to decide read the trace of the next failing night (test-results/firefox-timing in the artifact). GONE: WebKit journey 22 (`e2e/target.spec.ts:177`, green in #48 and #49) and Firefox journey 9 (the axe crash). Noise, no failure: `scheduler tick failed: database "smg_test" does not exist` in the log.
- Sweep #130 (run 51717593593, 2026-12-25), red since 2026-12-18; the same five games fail as in #129 (51501105757), 129 vs 130 findings: Guess The Number 9/11, Safecracker 47/47, Bomb Defusal 38/39, Seasonal Target 9/9, Mind Games 25/23. Two findings are in the owner's phone window 390 x 844 (Guess The Number [cooldown] svg.round-ring-check under the sign, class d; Mind Games li.sk-phase over the info line, with the kit chain since 2026-12-25), and both must be closed before the owner's test. The owner's windows are 1280 x 630 and 1279 x 663 at DPR 1.5 and 390 x 844 (DECISIONS O248). By class:
  - d (list and fit behaviour the kit's rebuild replaces, O319; every one is a part "under the sign" of a `sk-scroll-box`, a fitted screen that scrolls, or "too few in sight"), STAYED: Guess The Number `[cooldown] svg.round-ring-check` under the sign at 1280 x 720, 390 x 844, 1280 x 759 (32 px); Safecracker `li.sc-ring-digit` under the sign (about 43 rows, 5 windows at 32 px) and `round-ring-check` at 900 x 901; Bomb Defusal `svg.bd-svg`, `span.bd-art-timer`, `span.bd-art-name`, `span.bd-colon` and `round-ring-check` under the sign; Seasonal Target `span.smg-mark-tag` under the sign (1024 x 600 to 1279 x 663), "fitted screen scrolls" and "too few in sight (O209)" at 1024 x 600 16 px; Mind Games `label.mg-hide` and its input under the sign (1920 x 950 and, new places, 1280 x 720 and 1024 x 600 at 16 px). NEW: Guess The Number result `svg.smg-fig-crown` (row 1 of `room-panel-body`) under the sign at 1920 x 950 32 px and 1024 x 600 16 px, the same mechanism, its row now is the first. GONE: Mind Games waiting room "the sign's words outside their strip" at 1280 x 720 16 px; Safecracker `sc-ring-digit` in the docked screen at 390 x 844.
  - a (Mini Games cause, CSS, so only reported): Bomb Defusal `span.bd-chip-name` "yellow" cut by `li.bd-slot` (overflow hidden, "fit none yet") at 16 px in six windows, 14 findings, STAYED.
  - a or b, not decided (CSS; the report names both parts): Mind Games phone and 899 to 900 px: the kit's `li.sk-phase` lies over our info line (`button.sk-panel.round-line`, `p.mg-line`) at 320 x 568, 390 x 844, 899 x 700, 900 x 901, STAYED; waiting room at 320 x 568 32 px: the chat dock's Send over the `footer.build-badge`, STAYED.
  - not decided: "the page scrolls sideways" at 1920 x 950 32 px in all four other games (one finding each, STAYED); the message names no element, so it is the shared page, not one game.
  - No finding is class c, and none is sure to be a kit fault, so none is sent to the kit; the sideways scroll and the strip over the info line go to the kit once the element is named.
- knip: red on master until the merge of 2026-12-22 (`knip.json`).

## Dependencies

- Renovate #47 (TypeScript 7) waits until typescript-eslint supports it.

## Tools not yet in the repository (nightly only)

Stryker, Semgrep, dependency-cruiser (run once on 2026-12-23 as containers, see the audit list below). knip has its own nightly workflow; jscpd, zizmor, actionlint, gitleaks and osv-scanner run in `.github/workflows/static-analysis.yml` (report only).

## Audit of 2026-12-23: open findings

Fixed in the same night: `seal.ts` auth tag length, `semver` and `minimatch` overrides, the stale `handlebars` override, `persist-credentials: false` on ten checkouts, one dead path in spec 09. Open:

- Import cycles (dependency-cruiser, 9): `packages/domain/src/round` (builder, evolve, inactivity, specials); `packages/contracts/src/http` (boards, play); `games/seasonal-target/web` (TileGrid, tileHighlight, readCursor; three cycles); `apps/server/src/realtime` (gateway, intents; chatIntents, intents); `apps/server/src/match` (play, series); `apps/server/src/chat` (chat, roundLines). Some may be type-only. Proposal: move the shared type or helper each pair uses into a third file; check which are `import type` first.
- Dependabot Updates: run 51359239092 (2026-12-23, before the overrides of #94) ended red with `dependency_file_not_resolvable`: it asked for minimatch 11.0.21 and pnpm resolved 11.0.22 (a transitive dependency, which pnpm updates to what a fresh install gives). Both alerts (#1 minimatch, #2 semver) are fixed by the overrides. Read the next scheduled run; if it is red only for this reason, leave it.
- Semgrep findings judged not defects: postMessage origin (`apps/embed-loader/src/index.ts:126`, checked by `gameMessage`), insecure request (`apps/server/tools/resetDevDatabase.ts:34`, localhost), non-literal RegExp (`packages/game-sdk/src/settings.ts:182`, `e2e/mindGames.spec.ts:56`, `e2e/mindGamesLastMove.spec.ts:146`; patterns come from our own settings), format strings in six console lines.
- Local full `pnpm lint` ends with a heap error (exit 134); CI lint is the proof. Proposal: find the project that needs the memory (`--max-old-space-size` or split by project).
- jscpd (8 lines / 60 tokens): small clones only in tests, tsconfigs, the two games' `text.ts` and `gtn.css` against `st.css`; nothing worth a change.

## Needed from the website repository

- The login does not come back to the game: `LoginPage.jsx` `finish` navigates inside the app to `/games/mini-games/auth/website?next=...` and shows "Page not found"; a full page load of `next` for paths under `/games/` is needed (also `RegisterPage.jsx`, `DiscordSignupPage.jsx`). Found in the dress rehearsal of 2026-11-06.
- The In Season feed (halving days, spec/07 §5) and the run on the website itself.

## Waits for Mini Games' own server

- The load gate at 1 000 players on the reference VPS (L1, L4; the laptop and runner numbers are in the archive, [OPEN-2026-12-22.md](archive/OPEN-2026-12-22.md) question (r)); the production rehearsal ([PROD-READINESS.md](PROD-READINESS.md), [GO-LIVE.md](GO-LIVE.md)).
- The installer's `smg status` step in the website cases.

## Open after the fixes of 2026-12-25

- Kit: the kit's API client sends requests with no timeout (seasonal-kit v0.67.6 src/apiClient.ts:67-97); a request that never answers would leave Mind Games' pre-pick note on "Saving..." forever. Latent, never observed. Reported to the kit by the main Plan chat on 2026-12-25; nothing to build in Mini Games.
- Settings: since fix/settings-defaults-validation, a settings document whose stored defaults already fail the game's own rule refuses every further save until that field is fixed (the refusal names the field). Nobody has checked whether any stored document is in that state. gameRules() in apps/server/src/round/runtime.ts has no test of its own.

## Later games (roadmap only, DECISIONS O2)

[GAME-IDEAS.md](GAME-IDEAS.md).
