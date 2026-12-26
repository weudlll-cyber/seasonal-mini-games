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

## Audit of 2026-12-25 (block plan)

Report: docs/audit/SIMPLER-2026-12-25.md on branch audit/simpler-2026-12-25 (2e44198e). Fixed in this job: S02-12, S03-10, S03-11 (b), S04-18, S05-10 (with S12-9), S10-10, S10-15, S12-10, S13-13, S22-7 (first half), S11-6 (the two CSP rows; the third cited line did not hold), and the two fixes without a block-plan id: the installer list of lib files (S21-2) and the repository root of `e2e/play/folder.ts` (S13-10). Fixed on night/duplication: S02-3, S02-6, S02-8 (the local helper; moving the linked-account code into the kit is for the kit), S03-1, S03-19, S04-16, S07-6, S07-4 (the password rule; the display-name rule stays as it is), S02-1 (`shown` and `valueText`; the history's JSON text is meant to be exact and stays), S04-1 (the `bot-` test is `isBotKey` and `accountKeys`; the three account lookups stay three queries), S06-1 (`apps/server/test/waitKit.ts`: `sleep` and `pollUntil`; the watch loops are still written out per suite), S05-14 (the matrix test asserts that every named CSRF route found its row), S03-14 (`isWebsite(env)` read in one place, one `if (isDev)` block), S04-15 (the socket handshake parses the Cookie header with the cookie plugin's `parse`; a malformed escape now means no session, not an error text), S03-5 (`round/liveView.ts`: typed `viewOf`, `rosterKeys`, one `announced`), S17-1 (the Guess The Number property test imports `allSecrets` from the engine), S23-15 (`markAt` reads `MARK_COLORS` and `MARK_SHAPES`), S15-2 (Bomb Defusal: one harmless-over sentence, the banner derives from `eventText`), S15-1 (Guess The Number fakes and conformance take the config from the settings defaults; the closeness test keeps its own thresholds on purpose), S20-9 (Seasonal Target fakes and conformance from the settings defaults, one `touching` in geometry; the `cellKey` stride of 1 000 stays, changing it would change every key), S19-6 (Safecracker fakes and conformance from the settings defaults; the settings test keeps its literal as the pin of the defaults), S19-5 (Safecracker: `wellFormed` is private again and the false index comment is gone; the input row's per-character check and the schema's `max(6)` stay, they are not the whole-code rule), S20-1 (Seasonal Target: `clampCell`, `wholeMap` and `isWholeMap` in geometry replace three `clamp` copies, `within` and the inline whole-grid areas), S08-2 (`round/resultRules.ts`: `TOP_PLACES` and `isBoardResult` for the result screens and the round standings), S22-1 and S22-5 (application: `settings/documentIssue.ts` is the one inactivity-then-game check for a round start and an admin save, `overridesEqual` in diff.ts the one override comparison; the hex helper of `roundSession.ts` stays, the game SDK has none to reuse), S08-19 (`SpecialLine` serves the desktop line and the phone sheet; the two `GamePart` are `RoundGamePanel` and `ResultGamePart`), S23-19 (game SDK `settingBundles.ts`: `GAME_ADMIN`, `host`, `admin`, `owner`, `proposal` once, used by the SDK, the guess engine and the five games; the seconds readers of `readPlatformRound` and `readSpecialTiming` stay, they read different keys).

- config/ops (14): Compose, installer, load and root-config details that grew apart (three different PostgreSQL digests for one image, S21-1; repeated pinned versions; a golden file and tool configs that no longer match their comments). S02-10, S10-14, S13-11, S16-1, S17-9, S19-18, S21-1, S21-13, S21-15, S22-6, S22-13, S22-14, S23-17, S24-8.
- dead-code (17): Props, exports, CSS and branches nothing reaches any more (for example `NO_SPECIAL`, S10-6, and a class defined nowhere, S08-9). S02-13, S03-13, S04-12, S05-1, S08-3, S08-9, S08-18, S09-11, S10-6, S13-9, S14-8, S14-11, S18-10, S19-4, S20-8, S22-11, S23-16.
- docs (11): Spec, DECISIONS, guide and brand texts that still point to the archived OPEN list or state superseded numbers (S11-1, S11-3, S11-8). S10-16, S10-17, S11-1, S11-2, S11-3, S11-4, S11-5, S11-7, S11-8, S11-11, S14-3.
- duplication (40): The same helper, list or rule written out more than once (the season list seven times in the server, S03-1; test helpers redefined in about ten suites, S06-1 and S06-2; the e2e window constants, S12-1 and S13-3). S01-4, S01-7, S01-9, S01-10, S01-11, S01-16, S03-2, S03-3, S03-6, S03-15, S04-3, S04-7, S04-23, S05-3, S06-2, S07-5, S07-21, S08-5, S08-12, S09-3, S09-6, S10-5, S12-1, S12-2, S13-2, S13-3, S17-2, S17-8, S18-2, S18-3, S18-5, S18-12, S19-2, S19-13, S19-14, S21-3, S21-7, S21-8, S23-13, S24-2.
- kit-overlap (3): Mini Games code doing a job a shared package or the kit already offers (webhook sealing, S04-17; room and bomb-art colours, S14-4 and S20-12). S04-17, S14-4, S20-12.
- layouts (7): Result and round layouts that each wire the same parts by hand: three result layouts (S08-1, a correction of "four"), the `board` round layout no game sets (S09-1, S11-12, S19-1) and the split and scene subgrid copy (S10-1). No layout work until the kit rebuild (DECISIONS O319). S08-1, S09-1, S10-1, S11-12, S13-5, S18-6, S19-1.
- magic-number (34): Unnamed numbers repeated in code and CSS (session lifetimes in SQL, S02-4; bot, idle and scheduler timers; CSS sizes; e2e window sizes). S01-13, S02-4, S03-7, S03-12, S03-16, S04-11, S04-19, S05-5, S05-6, S06-5, S06-7, S07-11, S08-13, S09-2, S09-12, S10-9, S12-11, S13-7, S14-6, S14-9, S15-3, S17-4, S17-10, S18-4, S19-11, S19-17, S19-20, S20-13, S21-9, S21-14, S21-16, S22-8, S23-8, S24-1.
- other (15): Single items that fit no theme: the game SDK and the server runner growing one optional field per feature (S05-8), and the golden file of Guess The Number (size, layout, name; S16b-1, S16b-2, S16b-4). S01-18, S02-7, S04-9, S05-8, S05-15, S14-13, S16-2, S18-8, S18-13, S22-15, S23-14, S16b-1, S16b-2, S16b-3, S16b-4.
- patch-on-patch (29): Code that grew a fix on a fix: the live round loading hook (S07-7), the game SDK `web.ts` (S23-1), the server boards and views code, CSS overridden across three files (S17-11). S01-8, S02-11, S03-18, S04-8, S04-14, S04-20, S04-21, S04-22, S05-7, S06-6, S07-7, S07-12, S07-19, S07-20, S08-8, S08-17, S09-10, S10-4, S12-4, S12-12, S13-8, S17-11, S19-7, S19-9, S20-7, S23-1, S23-7, S23-9, S24-4.
- ranking (6): Seven ranking components, not six (MatchStandings, RoundStandings, ResultParts placings, ClosestToWinning, SceneRanking, the list inside SceneFrame, Mind Games Standings) and the `data-sk-own-pin` copies in the e2e specs. S08-4, S09-7, S12-7, S13-4, S19-19, S23-2.
- stale-comment (40): Header, "Used by" and history comments that no longer match the code or name files that moved (for example S09-5, S01-6, S19-3). S01-6, S01-12, S01-15, S01-19, S02-5, S03-8, S03-17, S04-5, S04-6, S05-2, S06-8, S06-9, S07-8, S08-11, S09-5, S09-14, S10-3, S12-3, S13-6, S14-7, S15-4, S17-3, S18-1, S18-11, S19-3, S19-12, S20-3, S20-4, S21-6, S21-10, S21-11, S21-12, S21-17, S22-2, S22-3, S22-12, S23-5, S23-6, S24-3, S24-9.
- tests (12): Test helpers, fixed waits, timeouts and fixtures that repeat or have drifted (for example S13-12, S20-11, S05-12). S01-14, S05-12, S07-17, S08-15, S09-13, S10-11, S13-12, S14-12, S20-10, S20-11, S21-19, S22-10.
- two-mechanisms (27): Two ways to do one job: hold and release in the server (FrostHold and DelayedRoom, S04-2), hand-rolled transactions beside `inTransaction` (S02-2), three ways to set the height of `#root` (S10-13), a chat mode `panel` no game sets (S08-10). S01-1, S02-2, S03-4, S04-2, S04-10, S04-13, S06-3, S07-18, S08-10, S09-4, S10-7, S10-8, S10-13, S12-5, S12-6, S13-1, S17-5, S17-6, S18-9, S19-8, S19-15, S20-2, S22-4, S22-9, S23-10, S23-20, S24-6.
- For the kit (42; S05-9 and S07-3 stand under "Left alone" below, the other 40 here): jobs the kit should do (never a workaround here), among them the socket layer copied from Bingo (S04-4), the `data-sk-own-pin` row copies (S08-6, S23-3), the ops helpers and exit trap (S21-4, S21-5) and `WebsiteChatFrame` (S07-1): S01-17, S03-20, S04-4, S05-4, S06-4, S07-1, S07-2, S07-9, S07-10, S07-13, S07-15, S07-22, S08-6, S08-7, S08-14, S08-16, S09-8, S09-9, S09-15, S10-2, S10-12, S12-8, S14-1, S14-2, S14-5, S14-10, S17-7, S18-7, S19-10, S19-16, S20-5, S20-6, S21-4, S21-5, S23-3, S23-4, S23-11, S23-12, S24-5, S24-7.

Left alone on purpose:

- S01-2 and S01-3 (`.claude/hooks/command-guard.mjs`, `.claude/settings.json`): collected by the kit planner from all four audits for one owner decision.
- S05-9 (seal without AAD): changes the stored format and needs a migration; candidate for a kit sealed-box helper.
- S03-9 (`/metrics` fail-open): changes the scraper setup; an operations decision.
- S03-11 (a) public rate limits: medium, its own job. (c) The Host-header fallback in `openRounds.ts:63`: website mode requires `SMG_PUBLIC_URL` (`env.ts:182`); standalone only.
- S05-13 (legacy unkeyed recovery codes) and S11-9 (full IPs in abuse signals): an admin would see a change; owner decision.
- S07-3: (a) the sandbox string is kit decision K17; (b) and (c) are not reachable, the setting allows only `^https://` (`packages/contracts/src/settings/platform.ts:201`).
- S02-9 (embed sandbox on a same-origin host): no defect, an unsupported setup; a decision.
- S11-10 (age key copied to the server in the drill) and S21-18 (whole env file in both containers): the installer step 7 of the block plan.
- S14-14 (proxy secret in a test container's environment): test only, fresh per run, loopback only.
- S22-7 second half (http embed origins): needs a decision whether development needs it.
- S01-5 (security tools run twice with two pin sets): CI duplication; goes with the config/ops theme.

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
