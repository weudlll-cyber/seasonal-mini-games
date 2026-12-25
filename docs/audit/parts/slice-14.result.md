## LEDGER

e2e/target.spec.ts | read | S14-12
e2e/targetTags.spec.ts | read | S14-12
e2e/testStack.ts | read | no finding
e2e/trustedTypes.spec.ts | read | no finding
e2e/tsconfig.json | read | no finding
e2e/website.spec.ts | read | S14-12
e2e/websiteReSignIn.ts | read | S14-12
e2e/websiteStack.ts | read | S14-14
e2e/websiteStub.ts | read | S14-1, S14-14
eslint.config.js | read | S14-2, S14-3
games/bomb-defusal/package.json | read | no finding
games/bomb-defusal/src/closest.test.ts | read | no finding
games/bomb-defusal/src/commentLines.test.ts | read | no finding
games/bomb-defusal/src/commentLines.ts | read | no finding
games/bomb-defusal/src/conformance.test.ts | read | no finding
games/bomb-defusal/src/conformance.ts | read | no finding
games/bomb-defusal/src/devBot.test.ts | read | no finding
games/bomb-defusal/src/devBot.ts | read | no finding
games/bomb-defusal/src/fakes.ts | read | no finding
games/bomb-defusal/src/index.ts | read | no finding
games/bomb-defusal/src/module.ts | read | no finding
games/bomb-defusal/src/rules.test.ts | read | no finding
games/bomb-defusal/src/rules.ts | read | no finding
games/bomb-defusal/src/settings.ts | read | S14-9
games/bomb-defusal/src/specials.test.ts | read | no finding
games/bomb-defusal/src/specials.ts | read | no finding
games/bomb-defusal/src/state.ts | read | no finding
games/bomb-defusal/src/views.test.ts | read | no finding
games/bomb-defusal/src/views.ts | read | S14-9
games/bomb-defusal/src/wires.test.ts | read | no finding
games/bomb-defusal/src/wires.ts | read | S14-9
games/bomb-defusal/tsconfig.json | read | no finding
games/bomb-defusal/web/BombArt.tsx | read | S14-11
games/bomb-defusal/web/BombFacts.tsx | read | no finding
games/bomb-defusal/web/BombSvg.tsx | read | S14-6, S14-13
games/bomb-defusal/web/Bunker.tsx | read | S14-8
games/bomb-defusal/web/Explosion.tsx | read | no finding
games/bomb-defusal/web/RankLine.tsx | read | S14-8
games/bomb-defusal/web/ResultPanel.tsx | read | no finding
games/bomb-defusal/web/WireChip.tsx | read | no finding
games/bomb-defusal/web/WireInput.tsx | read | no finding
games/bomb-defusal/web/bd.css | read | S14-4, S14-5, S14-6, S14-7
games/bomb-defusal/web/bombArt.css | read | S14-4, S14-5, S14-6, S14-11
games/bomb-defusal/web/bombClock.ts | read | no finding
games/bomb-defusal/web/bombGeometry.test.ts | read | no finding
games/bomb-defusal/web/bombGeometry.ts | read | S14-6, S14-11
games/bomb-defusal/web/bombMotion.css | read | S14-13
games/bomb-defusal/web/bombSvg.css | read | S14-6
games/bomb-defusal/web/bunker.css | read | S14-4, S14-5, S14-6, S14-10
games/bomb-defusal/web/bunker.test.tsx | read | no finding
games/bomb-defusal/web/bunkerRank.css | read | S14-4, S14-10
games/bomb-defusal/web/explosion.css | read | no finding
games/bomb-defusal/web/index.ts | read | S14-8
games/bomb-defusal/web/input.test.tsx | read | no finding
games/bomb-defusal/web/panels.test.tsx | read | S14-6, S14-8
games/bomb-defusal/web/panels.tsx | read | S14-8
games/bomb-defusal/web/result.css | read | no finding
games/bomb-defusal/web/sentinel.test.tsx | read | no finding

## FINDINGS

### S14-1 [duplication] [kit-overlap] [FOR THE KIT]

- Where: e2e/websiteStub.ts:99-188 (IDENTITY, COOKIE/STRIP regex, `nginxConf`)
- Today: the stand-in website's nginx server block is hand-written here as a copy of the kit's `ops/lib/website-route.sh` ("as the installer writes it", line 130), including the ten identity headers (comment at line 100 says "all ten the kit's route lists since v0.57.1"), the cookie-stripping regex repeated 4 times, and one documented difference (Host keeps the port). Every kit change to the route has to be mirrored by hand here. I did not open the kit's route script, so whether the kit already exports the header list is unverified.
- Simpler: the kit (which already ships `startWebsiteStandIn`) should also export the nginx server block or the header list for its stand-in; the game then calls it.
- Owner sees a difference: no.
- Size: medium.

### S14-2 [duplication] [config/ops] [FOR THE KIT]

- Where: eslint.config.js:145-150
- Today: `.claude/hooks/command-guard.mjs` is "the kit's own file, taken verbatim with each kit move (T506)", so a kit file lives in this repo as a copy and lint has a special exemption (`max-lines: off`, `complexity: off`) so the copy stays a plain copy. Confirms the known "command-guard.mjs 442 lines": it is a vendored kit file, not game code.
- Simpler: the kit ships the guard as a package file and the hook calls it from node_modules (or the kit ships a thin wrapper); then no copy and no lint exemption.
- Owner sees a difference: no.
- Size: small.

### S14-3 [docs] [config/ops]

- Where: eslint.config.js:151-155 and CLAUDE.md ("File <= 300 lines")
- Today: test files and `e2e/**/*.spec.ts` may run to 400 lines; CLAUDE.md states 300 for every file with "lint enforces them". e2e/website.spec.ts is 327 lines and only passes because of this exception. Also the header says "Adapted from Bingo's config" and e2e/tsconfig.json / trustedTypes.spec.ts cite "Bingo 12 §4", "Bingo 03 §7" as specs (references into another repository).
- Simpler: state the 400 exception in CLAUDE.md (or split website.spec.ts) and cite local spec paths.
- Owner sees a difference: no.
- Size: small.

### S14-4 [kit-overlap] [layouts]

- Where: games/bomb-defusal/web/bd.css:104,235-257,262-263; bombArt.css:198-243; bunker.css:112-138; bunkerRank.css:107-141 (about 29 selectors `html[data-sk-view='phone'|'desktop']`), bd.css:263 `.round-live[data-panel] .bd-slot ...`
- Today: the game rebuilds its layout per view (phone / desktop / "panel open beside the round") in its own CSS: wire columns, slot name hiding, wire tags, help line ground, input bar grid. It also reaches into a platform class (`.round-live[data-panel]`) to know that a panel narrowed the row. This confirms the known "three round layouts" point from the game side: Bomb is one more consumer of the `scene` layout and adds its own per-view rules on top of it. The selectors only read kit state, they do not write it.
- Simpler: the kit (or the scene layout) should expose the narrow-row case as a container query / attribute, and the per-view wire grid should be one grid with `auto-fit`; then most of these rules go away.
- Owner sees a difference: no (same pictures) if done right.
- Size: large.
- FOR THE KIT: a way to know "this row is narrow" without the game testing the view and the platform's panel attribute.

### S14-5 [duplication] [kit-overlap] [FOR THE KIT]

- Where: games/bomb-defusal/web/bd.css:262-270, bombArt.css:236-244, bunker.css:112-119
- Today: the visually-hidden CSS (1 px box, `clip-path: inset(50%)`, `nowrap`) is written out three times, only applied on a phone, while the same TSX files use the kit's `sk-visually-hidden` class elsewhere (BombArt.tsx:73, RankLine.tsx:56, WireChip.tsx:47).
- Simpler: a kit helper for "visually hidden in view X" (class or attribute), or hide by markup (render the short text only on a phone) so the three copies go.
- Owner sees a difference: no.
- Size: small.

### S14-6 [magic-number] [two-mechanisms]

- Where: games/bomb-defusal/web/bd.css:119-123 and 177-194,233-242; bombArt.css:91,215 versus bombGeometry.ts:40; bunker.css:35-38,52-55
- Today: (a) `.bd-wires[data-count='4'|'5'|'7'|'8']` blocks plus a phone variant set `--bd-cols` per wire count in CSS while TSX already knows the count (`data-count`), two places that must agree; (b) the drawing's aspect `400 / 230` is typed in CSS (twice) and again as `VIEW` in bombGeometry.ts; (c) `calc((calc(1 * var(--u,1rem)) - 16px) * 10)` slot basis and `--composition-height: 21.3125` are derived numbers explained only in comments; (d) colours are tokens named after their hex value (`--art-7d1710`, `--art-ffffff`, `--art-rgb-255-60-40-45`, defined in packages/ui/src/tokens.css:162,302; used in BombSvg.tsx:218-221, bombSvg.css, bombArt.css, bunker.css), so the token name is the literal colour in disguise; panels.test.tsx:159-164 asserts those names.
- Simpler: set `--bd-cols` or the aspect ratio inline from the one TS constant (`style={{'--bd-cols': n}}`, `--bd-aspect`), and keep one source for the numbers.
- Owner sees a difference: no.
- Size: small.

### S14-7 [stale-comment]

- Where: games/bomb-defusal/web/bd.css:259-261
- Today: the comment for the narrow-slot rule says "a desktop with a panel open beside the round (the input row is then 360 px narrower)... (round 16)": a fixed 360 px and a night-round number that no longer say why. The `.bd-wire-note`/`.bd-sequence` rules are fine; this one comment ties a rule to a dated round.
- Simpler: state the rule (name hidden when a slot is narrower than X) or drop the number.
- Owner sees a difference: no.
- Size: small.

### S14-8 [dead-code]

- Where: games/bomb-defusal/web/panels.tsx:65-80, web/index.ts:36 (`Line: InfoLine`), classes `bd-line` and `bd-line-chip`
- Today: `InfoLine` is kept "for the registry's contract, which the scene layout does not show" (panels.tsx header). `bomb-defusal` has only `layout: 'scene'` (index.ts:42), `.bd-line` and `.bd-line-chip` have no CSS rule anywhere in the repo, and `smg-hint`/`sk-chip` come from other layers. So a component, two class names and a test (panels.test.tsx:235-243) exist for a screen that this game never shows. Unsure whether the platform calls `game.Line` for the scene layout in some view (apps/web/src/round/InfoParts.tsx:103 does call it); check there before removing.
- Simpler: make `Line` optional in the registry contract for scene games and delete InfoLine, its classes, `shortHint` and the test; or use it, then style it.
- Owner sees a difference: no (if the platform never shows it for scenes).
- Size: small.
- Ranking note (known item "six ranking components"): Bunker.tsx:72-79 hands its rows to the shared `SceneFrame` ranking with its own `RankLine` and `rankSignature`; that is one of the six, only the row body is the game's own. The `.smg-scene-row-body` override is S14-10.

### S14-9 [magic-number] [duplication]

- Where: games/bomb-defusal/src/settings.ts:44,46-47,58-60,73-76; src/wires.ts:33-37,46-48; src/views.ts:85-90 vs 112-119
- Today: the limits 8 wires and 6 cuts live in four places: `PALETTE` (8), `MAX_CUTS = 6` (wires.ts), `max: 8` / `max: 6` in settings.ts, and the help text lists all eight colours by name (line 44); comments say "at most six (05 §3.1)". The explosion penalty definition repeats `status: 'owner', decision: 'O65', spec: '08 §3.2'` (lines 73-76) that the `confirmed` constant (line 37) already holds, with the same values. `views.ts` builds `wires/cuts/penaltyS` for the result by hand (lines 112-119) next to `bombOf` (85-90) which the player/spectator views use.
- Simpler: `max: PALETTE.length` / `MAX_CUTS` in settings, `...confirmed` for the penalty, derive the colour list in help text, `result` uses a shared `bombOf`-style helper.
- Owner sees a difference: no.
- Size: small.

### S14-10 [patch-on-patch] [layouts] [FOR THE KIT]

- Where: games/bomb-defusal/web/bunkerRank.css:22-83 (`order`, `::after` forced break, `[data-composition]` overrides of `.bd-rank-chips` order 1 to 2), bunker.css:33-38 (`--smg-scene-row` formula), packages/ui/src/scene/SceneRanking.tsx:65 (`smg-scene-row-body`)
- Today: the ranking row is the game's; to get "two lines" it sets `order:1` on the chips, then in composition mode overrides it to 2, adds an empty `::after` break line with `flex-basis:100%` and `order:1`, sets `row-gap:0` "as the break is a line of its own", and tells the frame the row height by a formula. The game styles the platform's internal class `.smg-scene-row-body`. Two layouts of one row (plain and composition) held together with `order` values.
- Simpler: the scene ranking row should offer two slots (first line / second line) so the game puts name+score+tries in one and the chips in the other; no `::after` trick, no order juggling, no row-height formula.
- Owner sees a difference: no.
- Size: medium.
- FOR THE KIT / packages/ui: a two-line row slot in SceneRanking.

### S14-11 [dead-code] [stale-comment]

- Where: games/bomb-defusal/web/BombArt.tsx:20-24; bombArt.css:13-14; bombGeometry.ts:41
- Today: BombArt.tsx "Depends on:" contains a two-line paragraph about the result's bomb (`end`, O214 N5) that does not belong to Depends; bombArt.css header says "the tokens are ./bunker.css's" but the `--art-*` colours are in packages/ui/src/tokens.css (only the `--bd-*`/`--smg-scene-*` ones are in bunker.css); bombGeometry.ts:41 says the display digits "keep 14 px in a low drawing (./bombArt.css)" while the comment sits on TIMER, not DISPLAY.
- Simpler: move/trim those comment lines.
- Owner sees a difference: no.
- Size: small.

### S14-12 [tests] [duplication]

- Where: e2e/website.spec.ts:183-196, e2e/targetTags.spec.ts:44-56 (and `end-round` in 12 e2e files: access, bombPicker, buildBadge, lobby, playerNames, range, results, review, seasons, sweepScreens, targetTags, website); e2e/websiteReSignIn.ts:19-42
- Today: "host presses End round; if the round already ended on its own, ignore the click failing" is written out with the same `.click({timeout:10_000}).catch(async e => { if (!(await result.isVisible())) throw e; })` in at least two specs I read (and a click on `end-round` in 12 files, which I did not read). Flaky-race fixes are recorded as CI run numbers in comments (websiteReSignIn.ts header: "CI run 46983596551", "CI on b53055e"; target.spec.ts:155 "CI run 46033228480"; line 186 "CI run 45387899454"). websiteReSignIn.ts is a two-stage poll (12 s own, then a reload loop of 30 s) that exists to work around a reload aborting the page's own navigation, a product behaviour (the page signing in on its own) that the test is racing.
- Simpler: one `endRound(host, result)` helper in e2e/play.ts used by all; for re-sign-in, wait for the page's own navigation (`waitForURL`/response) rather than a reload fallback; keep run ids in the commit message, not the code.
- Owner sees a difference: no.
- Size: small (helper) to medium (re-sign-in).

### S14-13 [other]

- Where: games/bomb-defusal/web/bombMotion.css:29-32
- Today: `.bd-cable:nth-child(even)` alternates the sway direction; it relies on three siblings (`defs`, the bundle `g`, the timer `g`) preceding the cables in BombSvg.tsx:216-229 so cable 0 happens to be child 4 (even). Adding or removing one element before the cables silently flips the pattern. `CableArt` already writes `data-wire` and the cable has `side` in the geometry.
- Simpler: write `data-side` on the cable group and select `[data-side='left']`.
- Owner sees a difference: no.
- Size: small.

### S14-14 [security] [config/ops]

- Where: e2e/websiteStack.ts:133-141, e2e/websiteStub.ts:162
- Today: the per-run proxy secret (random, 32 bytes) is written into the nginx config text which is passed to `docker run -e SMG_CONF=...`, so it is visible in `docker inspect` / process list on the dev machine for the length of the run. Test only, secret is fresh per run and the stand-in only listens on 127.0.0.1, so the risk is low. The `recreateDatabase` script interpolates `DATABASE` into a shell string but that is a constant. No real host names or secrets are committed (nginx image mirror `mirror.gcr.io` is a public mirror, pinned by digest).
- Simpler: mount the conf as a file in the temp dir (already created) instead of an env var; no secret in the process list.
- Owner sees a difference: no.
- Size: small.

### Confirm or correct of known items met in this slice

- "three round layouts": game side confirmed, Bomb sets `layout: 'scene'` (web/index.ts:42), `phoneRanking: 'below'`, `room: 'bd-bunker'`, `darkRoom: true`; see S14-4, S14-10.
- "ranking components": Bunker uses the shared scene ranking with the game's `RankLine` row (S14-8 note); not a separate standings component.
- "command-guard.mjs 442 lines": confirmed as a vendored kit copy (S14-2).
- "data-sk-own-pin copies" and "game-sdk web.ts": not met in this slice.
- `data-sk-motion` (Explosion.tsx:54, BombArt.tsx:94) and `sk-after-fit` (BombArt.tsx:98, BombSvg.tsx:195) are written by the game; both exist in the kit (css/fit.css, docs/DELIVERY.md), so they look like documented hooks; I did not read the docs to confirm they are documented for games (unsure).
