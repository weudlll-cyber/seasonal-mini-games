## LEDGER

games/guess-the-number/src/golden.test.ts | read | no finding
games/guess-the-number/src/index.ts | read | S17-3
games/guess-the-number/src/leafFall.test.ts | read | no finding
games/guess-the-number/src/leafFall.ts | read | S17-5
games/guess-the-number/src/module.ts | read | no finding
games/guess-the-number/src/rules.test.ts | read | no finding
games/guess-the-number/src/rules.ts | read | no finding
games/guess-the-number/src/secrets.test.ts | read | no finding
games/guess-the-number/src/secrets.ts | read | no finding
games/guess-the-number/src/settings.ts | read | no finding
games/guess-the-number/src/specials.properties.test.ts | read | S17-1
games/guess-the-number/src/specials.ts | read | no finding
games/guess-the-number/src/state.ts | read | S17-4
games/guess-the-number/src/views.test.ts | read | no finding
games/guess-the-number/src/views.ts | read | S17-4
games/guess-the-number/tsconfig.json | read | no finding
games/guess-the-number/web/FallenNumbers.tsx | read | S17-6
games/guess-the-number/web/InfoLine.tsx | read | no finding
games/guess-the-number/web/JustIn.tsx | read | S17-7
games/guess-the-number/web/LedPanel.tsx | read | no finding
games/guess-the-number/web/PlayerPanel.tsx | read | no finding
games/guess-the-number/web/RangeBar.tsx | read | no finding
games/guess-the-number/web/RankLine.tsx | read | no finding
games/guess-the-number/web/ResultPanel.tsx | read | no finding
games/guess-the-number/web/SpectatorPanel.tsx | read | no finding
games/guess-the-number/web/Stage.tsx | read | S17-9
games/guess-the-number/web/Studio.tsx | read | no finding
games/guess-the-number/web/fallen.test.tsx | read | S17-2, S17-6
games/guess-the-number/web/fixtures.ts | read | S17-2
games/guess-the-number/web/gtn.css | read | S17-6
games/guess-the-number/web/index.ts | read | S17-9
games/guess-the-number/web/input.test.tsx | read | no finding
games/guess-the-number/web/line.test.tsx | read | S17-2
games/guess-the-number/web/panels.test.tsx | read | S17-8
games/guess-the-number/web/sentinel.test.tsx | read | no finding
games/guess-the-number/web/stage.css | read | S17-9, S17-10
games/guess-the-number/web/studio.css | read | S17-9, S17-10, S17-11
games/guess-the-number/web/studio.test.tsx | read | no finding
games/guess-the-number/web/studioFit.css | read | S17-11
games/guess-the-number/web/studioLists.css | read | S17-10
games/guess-the-number/web/studioParts.tsx | read | S17-8
games/guess-the-number/web/text.ts | read | S17-8
games/guess-the-number/web/tsconfig.json | read | no finding

## FINDINGS

Security: no finding in this slice. The views carry no secret before the result (`views.ts` result is the only taker of secrets), `sentinel.test.tsx` and the conformance suite cover the screens, and hidden-range handling is consistent (state, views, settings.halvingAllowed).

### S17-1 [duplication]

- Where: games/guess-the-number/src/specials.properties.test.ts:92-94
- Today: the test defines its own `allSecrets(s)`; the same helper is exported by @smg/guess-engine (packages/guess-engine/src/secrets.ts:41) and used by src/leafFall.ts:21.
- Simpler: import `allSecrets` from `@smg/guess-engine`.
- Owner sees a difference: no.
- Size: small

### S17-2 [duplication] [tests]

- Where: games/guess-the-number/web/fallen.test.tsx:30-43 (own `view`, `who`), web/line.test.tsx:21 (`at`), web/sentinel.test.tsx:26-31 (`at`), web/fixtures.ts:1-13 (header says "night 7")
- Today: web/fixtures.ts exports `who` and `view` for the panel tests; fallen.test.tsx rebuilds a second, smaller `view` and a second `who`, line.test.tsx and sentinel.test.tsx each have another `at`/props object. The fixtures header refers to "night 7", a work-session note that tells a reader nothing now.
- Simpler: one fixtures module (with a `bare` view variant) used by all web tests; drop the "night 7" remark.
- Owner sees a difference: no.
- Size: small

### S17-3 [stale-comment]

- Where: games/guess-the-number/src/index.ts:4-9
- Today: the Responsibility sentence is garbled by patching ("export the GameModule, its conformance kit and its development bot for the registry, and the types its screens and tests name, and the guess engine's tiers..."). The end of the file also re-exports `TIER_WORDS, TIERS` from the guess engine only because the screens may not import the engine (04 §3), a second export line added later with its own comment block.
- Simpler: rewrite the header as one sentence per export group.
- Owner sees a difference: no.
- Size: small

### S17-4 [magic-number] [duplication]

- Where: games/guess-the-number/src/state.ts:57-59 and :119 (`slice(-3)`), src/views.ts:65 and :77 (`.max(3)`), web/InfoLine.tsx header/`fallenText`
- Today: "the newest three fallen numbers" is a bare 3 in the state fold, repeated as `.max(3)` in two view schemas; the phone text depends on it silently. Also the player and spectator view schemas in views.ts:60-82 repeat the same five fields (`range`, `removed`, `newest`, `hint`, `log`, `ranking`).
- Simpler: one exported `NEWEST_FALLEN = 3` used by state and schemas; one shared `common` schema object spread into both views.
- Owner sees a difference: no.
- Size: small

### S17-5 [two-mechanisms] [magic-number]

- Where: games/guess-the-number/src/leafFall.ts:64-86
- Today: a fall draws numbers by two methods: list every candidate and `pickDistinct` (when range <= LIST_LIMIT 20 000 or `removable < 4 * n`), else rejection sampling `rejectFrom`. The `4 * n` has no name or reason in a comment, and LIST_LIMIT is a second threshold deciding the same thing. Both paths need their own tests (the properties test has a dedicated "draws by rejection" case).
- Simpler: one method. The list path on a 2-million-wide range (settings allow +-1 000 000) is at most 2M pushes, which is acceptable once per fall; or rejection with a fall-back only when `removable < 4n`. Would change the drawn numbers for a seed, so the golden file (golden.recorded.txt) would be re-recorded: not "no difference" for replayed matches. Unsure whether the fairness story (revealed seed recomputes everything, 02 §10) forbids this for old rounds.
- Owner sees a difference: no on screen; replays of stored rounds may differ.
- Size: medium

### S17-6 [two-mechanisms] [patch-on-patch]

- Where: games/guess-the-number/web/gtn.css:62-72 and :129-132, web/FallenNumbers.tsx:9-12/:61-79, web/fallen.test.tsx:45-63, :77
- Today: the "three rows" limit exists twice: a CSS `max-height: 3 rows + gaps; overflow: hidden` on `.gtn-fallen-list` (reset on phone by an `html[data-sk-view='phone']` rule) AND the kit's `useWholeItems` that hides whole chips and writes "+N more". The CSS cap is the older mechanism the kit hook should now make unnecessary, or the hook relies on it as its measuring box; the code does not say which. The sheet (`.gtn-fallen-body`) is hand-built with `position: fixed`, `z-index: 30`, a magic `22 rem` width and `0.6 * visible-height`. The test fakes `clientHeight` and `getBoundingClientRect` to reproduce the kit hook's internals, so it breaks with any kit change. fallen.test.tsx:77 asserts `queryByTestId('fallen-toggle')` is null; no such test id exists in this game (it belongs to games/seasonal-target/web/FallenCells.tsx), so the assertion is vacuous (leftover).
- Simpler: let the kit's whole-items box own the height (state in the comment which of the two is the rule), delete the vacuous assertion, and test through the kit's own test helper if one exists. Also FOR THE KIT (unsure, check): a ready "list with +N more and full-list sheet" part; seasonal-target has a second copy of the same idea (FallenCells + fallen.css), so a shared kit or @smg/ui part would serve both.
- Owner sees a difference: no.
- Size: medium

### S17-7 [kit-overlap] [FOR THE KIT?]

- Where: games/guess-the-number/web/JustIn.tsx:46-65
- Today: to make one scroll box the game wires three kit hooks by hand (`useScrollTabStop`, `useLeastRows(1)`, `useScrollHint`) and merges them in a hand-written callback ref with a combined cleanup.
- Simpler: FOR THE KIT: one hook or a `<ScrollBox leastRows={1}>` that does mark, Tab stop, least row and sign together ("a box with the kit's mark always carries its sign" is the kit's own rule per the comment at lines 13-17), so a game cannot wire three and miss one. No workaround here.
- Owner sees a difference: no.
- Size: small (here), medium (kit)

### S17-8 [duplication] [two-mechanisms]

- Where: games/guess-the-number/web/text.ts:37-39 vs src/state.ts:34-36; web/studioParts.tsx:20-21 vs src/feedback.ts; web/text.ts:74-107 (`eventText` and `banner`), tests web/panels.test.tsx:131-200
- Today: (a) `HintView` re-declares the engine's `Hint` union because index.ts does not export `Hint`; `Feedback` ('higher'|'lower'|'correct') is re-declared in studioParts.tsx for the same reason (`Tier` is derived from `TIERS`). (b) Leaf Fall and halving each have two wordings built by two functions: the list row ("Leaf Fall: 3 and 9 fell." / "Halving: the range is now 1-500.") and the banner ("Leaf Fall: 2 numbers fell." / "Range halved: ..."); the same event is phrased twice with different verbs and the tests pin both.
- Simpler: export `Hint` and `Feedback` from the game's index and import them; one phrase per event kind, with the banner a shortened form of the same sentence (or the same text when short).
- Owner sees a difference: yes for (b) if the two wordings are merged (banner and row text change); no for (a).
- Size: small

### S17-9 [config/ops] [two-mechanisms]

- Where: games/guess-the-number/web/Stage.tsx:16 (`import './stage.css'`), web/index.ts:19-22 (imports the other four css files), web/stage.css:1-48, web/studio.css:77-98
- Today: css is loaded by two mechanisms: index.ts imports four stylesheets for the game, while Stage.tsx imports its own stage.css; the index header lists "./gtn.css, ./studio.css, ./studioLists.css, ./studioFit.css" but not stage.css. Two different spotlight implementations exist: the round scene draws two swaying beams as `::before/::after` on the scene root (studio.css), the result stage draws two static beams as `.gtn-spot` spans plus a second `--art-rgb-255-240-200-*` gradient and a skew/clip-path recipe (stage.css). The header of Stage.tsx also names "games/registry/web" as user, the other files name ./index.
- Simpler: import all css in one place (index.ts) and have one beam definition (a shared custom-property set or one class) used by both.
- Owner sees a difference: no (result beams could stay static).
- Size: small

### S17-10 [magic-number] [stale-comment]

- Where: games/guess-the-number/web/stage.css:25-34 and :38-47, web/studio.css:81-98, web/studioLists.css:126-128
- Today: literal sizes and angles in the rules (`4.5rem`, `2rem`, `18deg`, `45% 0, 55% 0`, `18%`, `24deg/-8deg`, `7s/9s`, `0.45s`) with no token and, in stage.css, rem instead of the `--u` unit used everywhere else in the game's css (gtn.css, studio.css use `calc(n * var(--u, 1rem))`). studioLists.css:110-111 has two back-to-back comment blocks for one rule group ("A ranking row's parts" then "The name keeps...").
- Simpler: use `--u` in stage.css; merge the comment blocks.
- Owner sees a difference: no at the reference size; stage.css would scale with the unit.
- Size: small

### S17-11 [patch-on-patch] [kit-overlap]

- Where: games/guess-the-number/web/studioFit.css:41-67, web/studio.css:236-253, web/studioLists.css:124-128, :155-160
- Today: the phone LED panel layout is rebuilt in a later file: studioFit.css turns `.gtn-led:has(.gtn-led-heat)` into a 2-column grid, makes `.gtn-led-body` `display: contents`, then places `.gtn-led-heat` by `grid-area: 1 / 2` and every other child by `grid-column: 1 / -1`, undoing what studio.css set for the body (flex column). Phone rules for the same box sit in three files (studio.css, studioFit.css, studioLists.css `:has(.gtn-rank-name)` with `align-items: flex-start`, `order: 0` overriding the later `order: 1` of `.gtn-rank-comment` defined 20 lines further down in the same file). The `.gtn-rank-comment` rule is first generic, then overridden for phone, then redeclared with `order: 1; flex: 1 1 100%` after, so the cascade (source order) decides, not the selectors. It also reads kit/frame state attributes (`data-composition`, `data-sk-view`, `data-scene-row`) in three files, so a rename in the frame breaks them silently.
- Simpler: one phone block per component, the base rule written once with its phone variant, no overrides of earlier overrides. FOR THE KIT (unsure): the frame could offer a "compact" LED/heat layout hook or documented state names instead of games reading `data-composition` and `data-scene-row`.
- Owner sees a difference: no.
- Size: medium

### Confirmations of known items (this slice)

- "game-sdk web.ts grew one optional field per feature": visible from this side only as the long props this game passes (PlayerPanel/SpectatorPanel pass `standings`, `figures`, `frostDelayMs`, `viewerKey`, `ring` as an extra type `GtnPlayerProps = PlayerPanelProps & { ring? }` in PlayerPanel.tsx:37, i.e. `ring` is not in the SDK type and is added per game; seasonal games likely repeat it). Not a finding in this slice by itself.
- "six ranking components": this game uses the `@smg/ui` SceneFrame ranking with its own `RankLine` (one of the six); RankLine/rankSignature are game code but the order and pin are the frame's, so no further copy here. ResultPanel has a plain list of guesses (not a ranking).
- Layout and ops items (four result layouts, three round layouts, docked.css, own-pin, account, ops, command-guard): not met in this slice.
