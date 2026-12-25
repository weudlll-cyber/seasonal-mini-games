## LEDGER

games/seasonal-target/package.json | read | no finding
games/seasonal-target/src/commentLines.ts | read | S20-10
games/seasonal-target/src/comments.test.ts | read | S20-10
games/seasonal-target/src/conformance.ts | read | S20-9
games/seasonal-target/src/devBot.test.ts | read | no finding
games/seasonal-target/src/devBot.ts | read | no finding
games/seasonal-target/src/fakes.ts | read | S20-9
games/seasonal-target/src/geometry.test.ts | read | no finding
games/seasonal-target/src/geometry.ts | read | S20-3, S20-9
games/seasonal-target/src/index.ts | read | no finding
games/seasonal-target/src/leafFall.test.ts | read | S20-11
games/seasonal-target/src/leafFall.ts | read | S20-4
games/seasonal-target/src/module.ts | read | no finding
games/seasonal-target/src/rules.test.ts | read | no finding
games/seasonal-target/src/rules.ts | read | S20-3
games/seasonal-target/src/secrets.ts | read | no finding
games/seasonal-target/src/settings.ts | read | S20-8
games/seasonal-target/src/specials.test.ts | read | S20-4, S20-11
games/seasonal-target/src/specials.ts | read | no finding
games/seasonal-target/src/spring.test.ts | read | no finding
games/seasonal-target/src/state.ts | read | no finding
games/seasonal-target/src/views.test.ts | read | no finding
games/seasonal-target/src/views.ts | read | S20-9
games/seasonal-target/tsconfig.json | read | no finding
games/seasonal-target/web/BoardFx.tsx | read | S20-4
games/seasonal-target/web/FallenCells.tsx | read | S20-3, S20-6
games/seasonal-target/web/GridLines.tsx | read | S20-1, S20-4
games/seasonal-target/web/HeatLegend.tsx | read | S20-3, S20-7
games/seasonal-target/web/Loupe.tsx | read | S20-6
games/seasonal-target/web/PlayerPanel.tsx | read | no finding
games/seasonal-target/web/RankLine.tsx | read | no finding
games/seasonal-target/web/ResultPanel.tsx | read | S20-2, S20-4
games/seasonal-target/web/Room.tsx | read | no finding
games/seasonal-target/web/SpectatorPanel.tsx | read | no finding
games/seasonal-target/web/Steer.tsx | read | S20-3
games/seasonal-target/web/TargetInput.tsx | read | S20-1, S20-3, S20-5
games/seasonal-target/web/TileGrid.tsx | read | S20-1
games/seasonal-target/web/boardFx.css | read | S20-13
games/seasonal-target/web/fallen.css | read | S20-6
games/seasonal-target/web/fixtures.tsx | read | S20-11
games/seasonal-target/web/heat.css | read | S20-3, S20-4, S20-7, S20-13
games/seasonal-target/web/heat.ts | read | S20-3, S20-7
games/seasonal-target/web/hint.test.ts | read | no finding
games/seasonal-target/web/index.ts | read | no finding
games/seasonal-target/web/input.test.tsx | read | S20-11
games/seasonal-target/web/line.test.tsx | read | no finding
games/seasonal-target/web/loupe.css | read | S20-4, S20-6
games/seasonal-target/web/measure.ts | read | S20-5
games/seasonal-target/web/owner.test.tsx | read | S20-11
games/seasonal-target/web/panels.test.tsx | read | S20-11
games/seasonal-target/web/players.ts | read | no finding
games/seasonal-target/web/quarters.test.tsx | read | S20-11
games/seasonal-target/web/readCursor.ts | read | S20-1
games/seasonal-target/web/room.css | read | S20-4, S20-12, S20-13
games/seasonal-target/web/room.test.tsx | read | S20-11
games/seasonal-target/web/sentinel.test.tsx | read | no finding
games/seasonal-target/web/slot.ts | read | no finding
games/seasonal-target/web/st.css | read | S20-4, S20-7
games/seasonal-target/web/tags.test.tsx | read | S20-11

## FINDINGS

Security: no security finding in this slice. The game keeps targets out of every running-round view by construction (views.ts heat-only logs and ranking, secrets never in state, sentinel tests in views.test.ts and web/sentinel.test.tsx cover both modes); the web code sends only `{ value: { x, y } }`.

### S20-1 [duplication]

- Where: web/TargetInput.tsx:54 (`clamp`), web/TileGrid.tsx:136 (`clamp`), web/readCursor.ts:37 (`clamp`); web/TargetInput.tsx:55-58 (`within`) re-does what `inArea` plus clamp do; the "whole map as an Area" is rebuilt inline at web/TargetInput.tsx:97, web/TileGrid.tsx:242-247, web/GridLines.tsx:26-27 (`whole`) although `wholeMap` exists in src/geometry.ts:66 (it is only not exported from src/index.ts).
- Today: one-line `clamp` copied three times; the whole-grid test/rectangle written three more times.
- Simpler: one `clamp` in a shared web helper; export `wholeMap` (and an `isWhole(area, map)`) from the game's index and use it in the three places.
- Owner sees a difference: no.
- Size: small.

### S20-2 [two-mechanisms]

- Where: web/ResultPanel.tsx:64-69 (`modeOf`), :85 (`HeatLegend mode={modeOf(v)}`); src/views.ts:134-147 (result schema has no `feedbackMode` while player/spectator views carry it).
- Today: the result screen guesses the round's answer mode by looking for a `closeness` answer among the guesses, else assumes `distance`. A round in `closeness` mode with no guess shows the 5-step legend instead of the 7-step one, and `direction` is shown as `distance`.
- Simpler: add `feedbackMode` to the result view (state already has `feedbackMode`) and pass it to the legend, as Room.tsx:58 does for the round.
- Owner sees a difference: yes, in the edge case only (an empty closeness round shows the right legend). Otherwise none.
- Size: small.

### S20-3 [stale-comment]

- Where: src/geometry.ts:158 (answerTier: "T152") vs :177-179 (sameAnswer: "T151" for the same rule); src/rules.ts:49 ("T152"); web/FallenCells.tsx:9, web/TargetInput.tsx:17, web/HeatLegend.tsx:8, web/heat.ts:11, web/heat.css:11 and web/Steer.tsx:9 all cite "T151" for different things (row-snapping list, unselectable tiles, legend steps, closeness colours, tier from rounded distance).
- Today: one task id stands for five unrelated changes and is mixed up with T152 for one rule; `T151`/`T152` are not in docs/DECISIONS.md (only reachable in the archive), so a reader cannot follow them.
- Simpler: say the rule in words in the comment, or cite one id per topic; fix the T151/T152 mix in geometry.ts.
- Owner sees a difference: no.
- Size: small.

### S20-4 [stale-comment]

- Where: web/GridLines.tsx:13 ("Moved out of ./PlayerPanel, which now draws the room"); web/heat.css:16-17 and web/loupe.css:8 ("Moved out of ./tiles.css to keep each file under the size limit"); src/leafFall.ts:8-12 (a "before, a shared target with `full` kept only cells ..." change history inside the responsibility text); web/st.css:6-7 ("the heat steps of ./tiles.css", they are in ./heat.css); web/room.css:195 (path `../../apps/web/src/round/roundScene.css` is wrong from games/seasonal-target/web; it is `../../../apps/web/src/round/roundScene.css`); web/ResultPanel.tsx:71-72 (comment above `Reveal` says "under the grid it lay on the room's floor band", a past layout, and does not describe the function); web/BoardFx.tsx:9 (header line far beyond the line width, a patched sentence); src/specials.test.ts:4-7 (header broken in the middle of a sentence); web/room.css:57-62 (a 6-line comment telling the history of the waiting-room floor strip).
- Today: headers carry the change history of the file instead of what it does now.
- Simpler: rewrite these headers/comments as present-tense descriptions; fix the path.
- Owner sees a difference: no.
- Size: small.

### S20-5 [two-mechanisms] [FOR THE KIT?]

- Where: web/measure.ts:31 (`COMPACT = '(max-width: 899px), (pointer: coarse)'`), :94 (`useCompact`), used web/TargetInput.tsx:148, :232; the CSS of the same game keys on `html[data-sk-view='phone'|'desktop']` (room.css:152, 171, 199 ...; fallen.css:64 ...); also e2e/flightProbe.ts:56 holds a third copy of the 899 px query.
- Today: "is this a phone" is decided twice: the kit's `data-sk-view` for the game's CSS, and the game's own media query in JS (the 899 px figure copied from the kit; `pointer: coarse` is an addition the kit's view does not have). On a large touch screen the CSS says desktop while the JS says compact (the loupe and the typed fields behave as a phone while the layout is the desktop's). Also `TOUCH_PX = 44` (measure.ts:27) copies `--sk-hit-target`, and `GAP_PX = 2` (measure.ts:29) copies `gap: 2px` of tiles.css:61 (a comment says so).
- Simpler: FOR THE KIT: a view hook (or a documented read of the current view) so the game does not carry its own breakpoint; the hit target in px from the kit; the tile gap as one CSS variable read by both.
- Owner sees a difference: only on a touch device wider than 899 px (one consistent behaviour); otherwise none.
- Size: small to medium.

### S20-6 [two-mechanisms] [FOR THE KIT?]

- Where: web/Loupe.tsx:65-78 (`standOnGrid`: `popover="manual"`, `showPopover()`, `el.style.bottom = innerHeight - board.bottom` written on every render), web/loupe.css:12-31; web/FallenCells.tsx + web/fallen.css:63-92 (a fixed-position bottom sheet by CSS).
- Today: two phone "sheets" in one game built two ways: the Fallen list is a fixed box opened by a data attribute; the loupe is a top-layer popover positioned by script from the grid's rectangle, because the scene's boxes scroll, clip and hold fixed children (comment loupe.css:12-15). Both use the kit's `useDisclosure` only for open/close.
- Simpler: FOR THE KIT: a sheet/popover part (anchored to an element, top layer, Escape, focus return) that both use; no `style.bottom` written from the game, no jsdom special case (`'showPopover' in el`).
- Owner sees a difference: no, if the kit part looks the same.
- Size: medium.

### S20-7 [patch-on-patch]

- Where: web/heat.css:20-69 (three palettes per theme: `--st-step-1..5`, `--st-text-1..5`, `--st-k-1..7`), :71-144 (one rule per step for tile and swatch, twelve rules), :146-173 and web/st.css:188-211 (a second set of `.round-row[data-tier='st-...'] .round-answer` rules, closeness and non-closeness, 14 rules); web/heat.ts:34-65 (`STEPS`, `NEARNESS`, `CLOSE_STEPS`, a 5-step and a 7-step mapping of the same 7 tiers) and web/HeatLegend.tsx:18-19 (`STEPS`, `CLOSE_STEPS` as string arrays again).
- Today: five-step colouring for `distance`/`direction` (two tiers share a step at each end, `wayOff`+`cold` and `burning`+`justMissed`) and a separate seven-step one for `closeness` came one after the other (T151); every place that knows the tiers (heat.ts, HeatLegend, heat.css, st.css, TIERS in the engine) lists them by hand.
- Simpler: colour by tier (`data-tier` on tile/swatch/row) with one variable per tier; the five-step mode just maps neighbouring tiers to the same variable in CSS; the text colours derive from the same variables (or one `--st-text-*` set); HeatLegend iterates the tier list.
- Owner sees a difference: no, if the palettes are kept.
- Size: medium.

### S20-8 [dead-code]

- Where: src/settings.ts:124-126 (`problem: () => null`, `halvingAllowed: () => true`), asserted in src/rules.test.ts:154-155.
- Today: two hooks that never decide anything; `halvingAllowed` is already optional in game-sdk (packages/game-sdk/src/module.ts:68), `problem` is required (module.ts:65).
- Simpler: drop `halvingAllowed` (if absent means allowed; I did not check how the platform treats absence, so unsure); make `problem` optional in game-sdk so a game without cross-key rules says nothing.
- Owner sees a difference: no.
- Size: small.

### S20-9 [duplication]

- Where: src/conformance.ts:22-32 and src/fakes.ts:24-34 (two full `StConfig` literals that differ in size and mode only); src/views.ts:190-191 (the "touching" test `Math.max(|dx|,|dy|) === 1`) repeats src/geometry.ts:154; src/geometry.ts:83 (`cellKey`, rows and columns "up to 1 000", a magic number next to the 30-cell limit `MAP_LIMIT` in rules.ts:35).
- Today: config defaults written in three places (settings defs, fakes, conformance); touching rule in two.
- Simpler: build both configs as `{ ...defaultConfig, width: 30, height: 30, feedback: 'direction' }`; export a `touching(g, s)` from geometry.ts; derive the `cellKey` factor from `MAP_LIMIT`.
- Owner sees a difference: no.
- Size: small.

### S20-10 [tests]

- Where: src/commentLines.ts:9-11 (header: "no compass word") vs line 'The compass spins politely and says nothing.' (:34); src/comments.test.ts:21 (`COMPASS_WORDS` lists north, south, east, west, above, below only).
- Today: the header promises "no compass word"; the test's word list does not contain "compass", and the catalogue has one line with it. The line leaks no direction, so it is harmless, but the rule as written and as tested differ.
- Simpler: say in the header what is actually tested (no direction word), or reword the line.
- Owner sees a difference: no (or one line of text).
- Size: small.

### S20-11 [tests]

- Where: `vi.setConfig({ testTimeout: 20_000 })` with its own T206 comment in src/leafFall.test.ts:28, src/specials.test.ts:28, web/input.test.tsx:44, web/owner.test.tsx:31, web/panels.test.tsx:42, web/room.test.tsx:27, web/sentinel.test.tsx:24, web/tags.test.tsx:27; the `tile(x, y)` finder in web/input.test.tsx:55, web/panels.test.tsx:49, web/quarters.test.tsx:24, web/tags.test.tsx:78, and `tileAt` in web/owner.test.tsx:37; the `motion()`/`matchMedia` stub in web/room.test.tsx:90 next to `screenOf` in web/fixtures.tsx:110.
- Today: eight copies of the same timeout, five of the same tile finder, two matchMedia stubs. The root cause of the long timeouts is that every test draws 400 tiles in jsdom.
- Simpler: one timeout in the vitest config for the web project (or the setup file), one `tileAt` and one media stub in fixtures.tsx; smaller grids in the tests that do not need 20 x 20.
- Owner sees a difference: no.
- Size: small.

### S20-12 [kit-overlap]

- Where: web/room.css:23-86 (the room's colours set on `.smg-scene` and `.smg-room`), :63-66 (`.match-waiting.smg-room.st-room`, a rule for the platform's waiting room with a border-bottom strip and a comment on the kit's `closeFrames`, wholeRowsRoom.js, O300), :197-201 (negative `margin-inline` on `.smg-scene-object`), :206-212 (phone board `max-height: 100cqw`, `min-height: 16 units`), :192-195 (comment pointing to roundScene.css in apps/web for the rest of the phone layout).
- Today: the game's stylesheet reaches into the platform's lobby (`.match-waiting`) and the shared scene frame (`.smg-scene-object`) and balances paddings against kit behaviour ("the kit halves the padding in place"). It is one of the three round-layout files' neighbours (round.css, roundSplit.css, roundScene.css confirmed as the platform side: apps/web/src/round/roundScene.css exists; the game's room.css is the fourth piece of the scene layout).
- Simpler: the waiting-room look belongs with the platform lobby (or a kit "room theme" slot); the scene frame should expose the object's inset instead of a game-side negative margin.
- Owner sees a difference: no.
- Size: medium.

### S20-13 [magic-number]

- Where: web/heat.css:21-68, web/room.css:23-86, web/boardFx.css:44-50 and others use `var(--art-2d5fa8)`, `var(--art-eadcc2)` ... (defined in packages/ui/src/tokens.css:107 as `--art-2d5fa8: #2d5fa8`).
- Today: the "colours come from tokens" rule is met by naming a token after its own hex value (and `--art-rgb-120-90-50-6` for alpha). That is a literal colour with a variable name around it; the name says nothing about use, and changing a colour means renaming every user.
- Simpler: semantic tokens (`--st-wall`, `--st-floor`, `--st-heat-1` ...) defined once in the game's CSS (or tokens.css) with the value inside.
- Owner sees a difference: no.
- Size: medium.
