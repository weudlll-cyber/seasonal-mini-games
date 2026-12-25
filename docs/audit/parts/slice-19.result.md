## LEDGER

games/mind-games/web/seats.test.ts | read | no finding
games/mind-games/web/seats.ts | read | no finding
games/mind-games/web/shownCounts.test.ts | read | no finding
games/mind-games/web/shownCounts.ts | read | S19-17
games/mind-games/web/standings.css | read | S19-10, S19-19
games/mind-games/web/standings.test.tsx | read | S19-10
games/mind-games/web/stripMoments.test.tsx | read | S19-13
games/mind-games/web/table.css | read | S19-9
games/mind-games/web/text.ts | read | no finding
games/mind-games/web/tsconfig.json | read | S19-18
games/mind-games/web/useSavedPrefs.ts | read | S19-20
games/mind-games/web/useScene.ts | read | no finding
games/mind-games/web/winners.css | read | S19-11
games/mind-games/web/winners.test.tsx | read | S19-12
games/registry/package.json | read | no finding
games/registry/src/conformance.test.ts | read | S19-14
games/registry/src/index.ts | read | no finding
games/registry/src/phased.conformance.test.ts | read | S19-14
games/registry/src/phasedFixture.ts | read | S19-3
games/registry/src/testing.ts | read | no finding
games/registry/tsconfig.json | read | no finding
games/registry/web/index.ts | read | S19-1, S19-2
games/registry/web/tsconfig.json | read | S19-18
games/safecracker/package.json | read | no finding
games/safecracker/src/closest.test.ts | read | no finding
games/safecracker/src/commentLines.ts | read | no finding
games/safecracker/src/comments.test.ts | read | no finding
games/safecracker/src/conformance.ts | read | S19-6
games/safecracker/src/devBot.test.ts | read | no finding
games/safecracker/src/devBot.ts | read | no finding
games/safecracker/src/fakes.ts | read | S19-6
games/safecracker/src/feedback.test.ts | read | no finding
games/safecracker/src/feedback.ts | read | no finding
games/safecracker/src/index.ts | read | S19-5
games/safecracker/src/leafFall.ts | read | no finding
games/safecracker/src/module.ts | read | no finding
games/safecracker/src/rules.test.ts | read | no finding
games/safecracker/src/rules.ts | read | S19-5
games/safecracker/src/settings.ts | read | no finding
games/safecracker/src/specials.test.ts | read | no finding
games/safecracker/src/specials.ts | read | no finding
games/safecracker/src/state.ts | read | no finding
games/safecracker/src/views.test.ts | read | no finding
games/safecracker/src/views.ts | read | S19-15
games/safecracker/tsconfig.json | read | no finding
games/safecracker/web/Board.tsx | read | S19-4
games/safecracker/web/CodeInput.tsx | read | S19-5
games/safecracker/web/Dial.tsx | read | no finding
games/safecracker/web/RankLine.tsx | read | no finding
games/safecracker/web/ResultPanel.tsx | read | no finding
games/safecracker/web/Vault.tsx | read | S19-16
games/safecracker/web/hint.test.tsx | read | no finding
games/safecracker/web/index.ts | read | S19-4
games/safecracker/web/input.test.tsx | read | no finding
games/safecracker/web/panels.test.tsx | read | S19-4
games/safecracker/web/safe.css | read | S19-7
games/safecracker/web/sc.css | read | S19-4, S19-7, S19-8
games/safecracker/web/sentinel.test.tsx | read | S19-4
games/safecracker/web/text.ts | read | S19-4, S19-15
games/safecracker/web/tsconfig.json | read | S19-18
games/safecracker/web/typedDigit.ts | read | no finding
games/safecracker/web/vault.css | read | S19-16
games/safecracker/web/vault.test.tsx | read | no finding
games/safecracker/web/vaultParts.css | read | no finding

## FINDINGS

### S19-1 [layouts] [two-mechanisms]

- Where: games/registry/web/index.ts:43-124 (interface `GameWeb`), :81 (`layout`), :85-92, :97-115; used by apps/web/src/round/RoundBody.tsx:206,224
- Today: CONFIRMS "one optional field per feature", but the interface lives here in the registry web half, not in game-sdk (I did not read game-sdk web.ts, it is outside this slice). `GameWeb` has a three-way `layout` ('board' | 'split' | 'scene') plus ten optional fields (phoneRanking, resultLayout, playerTags, ownResult, Prefs, room, darkRoom, Stage, kept, fieldState), each with a paragraph of owner-decision history. Verified at the code: of the five registered games four use 'scene' (guess-the-number registry/web/index.ts:136, safecracker, bomb-defusal, seasonal-target) and one uses 'split' (mind-games web/index.ts:60). No game uses 'board'. So the 'board' layout and `resultLayout: 'board'` (:88) have no user in the registered games; the platform branches for them (RoundBody non-scene path, `PhoneLine`) serve only 'split' today.
- Simpler: drop 'board' and `resultLayout` if no game is planned; fold the scene-only flags (room, darkRoom, Stage, phoneRanking) into one `scene?: {...}` object so a non-scene game cannot set them; keep `layout` as 'scene' | 'split'.
- Owner sees a difference: no.
- Size: medium (touches apps/web round code and layout tests).

### S19-2 [duplication] [other]

- Where: games/registry/web/index.ts:126-141 vs :142-145
- Today: guess-the-number's screens are spelled out inline in the registry (seven fields, imports of seven names), while the other four games export one ready object (`safecrackerWeb`, `bombDefusalWeb`, `seasonalTargetWeb`, `mindGamesWeb`). The registry therefore knows GTN's internals (room 'gtn-studio', darkRoom, Stage); and the game objects are `as const` literals, not checked against `GameWeb` at the game (safecracker/web/index.ts:28-42; the check is only a key-list test, panels.test.tsx:206-217, plus the assignment in the registry).
- Simpler: GTN exports `gtnWeb` like the others; each game writes `satisfies GameWeb`.
- Owner sees a difference: no.
- Size: small.

### S19-3 [stale-comment]

- Where: games/registry/src/phasedFixture.ts:12-13 vs :60-63; :5-7
- Today: the header says "a match is a series of two rounds 3 s apart" but `SIDES_SERIES` is `pauseMs: 10_000` and the comment at :60-62 explains why 3 s was too short. The header also says the fixture is used "until a real phased game is registered", but Mind Games is a registered phased game (phased.conformance.test.ts:171 runs it) and the fixture is still used as the cheap, short, controlled one. Spec reference "the fixture module 11 §4 names" is unclear (spec 11 not checked).
- Simpler: fix the two statements ("10 s apart"; drop "until ...").
- Owner sees a difference: no.
- Size: small.

### S19-4 [dead-code] [two-mechanisms]

- Where: games/safecracker/web/Board.tsx:23-52 (DigitStrip), :78-87 (InfoLine); web/index.ts:32; web/text.ts:45-47 (`shortHint`), :39 (ORDINALS shared with freeHint); web/sc.css:29-75 (`.sc-strip`, `.sc-chip`, `.sc-cross`); tests panels.test.tsx:224-238, sentinel.test.tsx:38-44
- Today: Safecracker is a 'scene' game. RoundBody.tsx:224-226 returns `SceneBody` for 'scene' before it reaches `PhoneLine` (RoundBody.tsx:231), which is the only place `game.Line` is rendered (InfoParts.tsx:103). So the digit strip, `shortHint`, the chip/cross CSS and their tests are never shown. The files themselves say it (Board.tsx:9-11 "stays the registry's contract, though the scene layout shows none"; index.ts:7-8). They are kept only because `GameWeb.Line` is required and layout.test.tsx:188 asserts it is a function for every game.
- Simpler: make `Line` optional (needed only for non-scene layouts, see S19-1) and delete the safecracker strip, ~60 CSS lines, `shortHint` and two test blocks.
- Owner sees a difference: no.
- Size: small (safecracker) plus small (GameWeb/test change).

### S19-5 [duplication] [dead-code] [stale-comment]

- Where: games/safecracker/src/index.ts:7-8,18 (export `wellFormed`); src/rules.ts:26,29-31; web/CodeInput.tsx:44-47; src/module.ts:53; src/views.ts:38
- Today: `index.ts` says it exports "the code's form check the input row repeats" and exports `wellFormed`, but nothing imports it (grep over _.ts/_.tsx: only rules.ts uses it; bomb-defusal has its own private `wellFormed`). The input row repeats the rule by hand instead (`/^[0-9]$/.test(ch) || Number(ch) >= v.digits` in `refusal`). The rule exists in four spellings: `CODE_PATTERN` (3-6 digits), module.ts `z.string().max(6).regex(CODE_PATTERN)`, `wellFormed` (`/^[0-9]*$/` again), and CodeInput `refusal`.
- Simpler: CodeInput uses the exported `wellFormed`/a per-character helper from the module (then the export is true and the comment is true), or drop the export and the comment. The `max(6)` duplicates the `{3,6}` in `CODE_PATTERN`.
- Owner sees a difference: no.
- Size: small.

### S19-6 [duplication] [tests]

- Where: games/safecracker/src/fakes.ts:23-31; src/conformance.ts:24,40-48; src/settings.ts:43-86
- Today: the default round config (codeDigits 10, digitsPerFall 1, 'full', comments true, trendPercent 33, repeatGuessRejected true) is written three times (settings defaults, fakes `defaultConfig`, conformance `input`). Only code length differs (4 vs 6). rules.test.ts:127-136 even asserts the settings defaults against a fourth copy.
- Simpler: `fakes.ts` builds its default from `scSettings.read(resolveSettings(scSettings.defs, {}))` (as rules.test.ts:127 already does) and conformance spreads it with `codeLength: 6`.
- Owner sees a difference: no.
- Size: small.

### S19-7 [patch-on-patch] [stale-comment]

- Where: games/safecracker/web/sc.css:148-171 vs safe.css:13-25,93-106; sc.css:1-20 (header)
- Today: the result's `.sc-result` is defined twice with different layouts (sc.css: `display:grid; gap; align-content:start`, safe.css: `display:flex; flex-wrap:wrap; centred`), and safe.css repeats `display:flex` again in the desktop rule (:22-25, which only adds `flex-wrap:nowrap`). `.sc-secret strong {display:block; font-size: title}` (sc.css:160-166) is overridden by `.sc-result .sc-secret strong {display:inline; font-size: lead}` (safe.css:94-97), and `.sc-secret` font size/margin by safe.css:99-106. The sc.css header (:15-17) still describes "the code large on a line of its own, the digits in use under it (O110)", which is the layout the safe replaced (O214 N5). Only `.sc-secret .sc-space {display:block}` still wins.
- Simpler: delete the superseded sc.css result rules, keep one `.sc-result`, update the header.
- Owner sees a difference: no.
- Size: small.

### S19-8 [two-mechanisms]

- Where: games/safecracker/web/Board.tsx:82 (`<span className="sc-line">`), Vault.tsx:97 (`<p className="sc-line">`), sc.css:22-27, vault.css:74-77
- Today: one class names two different things: the phone info line wrapper (dead, S19-4) and the vault's "4-digit code, digits 0-9" line. The rule in sc.css (clamp with `6.2cqi`) is then overridden by `.sc-facts .sc-line` in vault.css. sc.css:21 says "in the vault its size is the scene's".
- Simpler: after S19-4, give the code line one class and one size rule in vault.css.
- Owner sees a difference: no.
- Size: small.

### S19-9 [patch-on-patch] [duplication] [magic-number]

- Where: games/mind-games/web/table.css:76-102, :148-162, :190-194; cardText.css:58,143-145,171-175,272-274 (checked for the overlap, outside my slice); table.css:130-136, :84-95
- Today: the same selectors are set in several places. `.mg-composition` is declared twice (:76 and :100, the second only for `--smg-name-line`). `.mg-clock` has a size rule (:148), a second size rule for the composition (:158) and its placement in cardText.css:171. `.mg-counts--waiting` has three min-heights: 5.2rem (table.css:192), 2.6rem (cardText.css:143) and `var(--mg-counts-h)` (cardText.css:272), so which wins depends on window and file order. `.mg-hide` is styled in table.css:165-179 and cardText.css:58. The picture's size is hand-derived numbers: `--composition-width: 83.55`, `--composition-height: 29.1875`, and `--mg-open-width: 70.05` (the same width minus the feed column, kept by hand; table.css:127-132 comment), each with a paragraph of measurements.
- Simpler: one block per selector; derive `--mg-open-width` from the width and `--game-column-width` instead of a second hand-kept number.
- Owner sees a difference: no (unless one of the three min-heights currently loses; not verified).
- Size: medium.

### S19-10 [kit-overlap] [FOR THE KIT] [ranking] [duplication]

- Where: games/mind-games/web/standings.css:24-31, :47-49 (scroll box of whole rows with `round(down, ...)`), :106-116 (pinned copy), :73 (comment); standings.test.tsx:38-45 (`data-sk-own-pin`)
- Today: (a) CONFIRMS the "data-sk-own-pin copies": Standings renders a hidden `aria-hidden` copy of the viewer's row carrying `data-sk-own-pin` for the kit's pin, and the CSS keeps the tint as a `background-image` "so the kit's pinned copy keeps the tint over its own ground (v0.65.2)" (:110): our row styling is shaped around how the kit paints its copy. (b) The column's scroll box, whole-row height and veil are hand-computed here with `round(down, calc(100% - 3 * var(--u) - 2.75rem - var(--sk-space-1)), calc(2.5 * var(--mg-t)))`. CLAUDE.md says the kit owns scroll boxes and strips. (c) :73 says "The client's thin scrollbar, shown on hover (K141, apps/web/src/shell/frameless.css)" but the rule below it is only `overflow-y:auto`; the comment describes behaviour set elsewhere. (d) :87-89 holds two stacked comment blocks, the first ("The name gives way ...") belongs to a rule that is not there.
- Simpler: FOR THE KIT: a ranking/scroll list that shows whole rows and pins the viewer's own row without the game rendering a copy and computing the box. Locally: delete the dead comment blocks.
- Owner sees a difference: no.
- Size: large (kit item); small (comments).

### S19-11 [magic-number] [patch-on-patch]

- Where: games/mind-games/web/winners.css:20-23, :58-59, :89-115
- Today: literal sizes (`10px`, `16px`, `2.4rem`, `border-radius: 999px`, `28rem`, `18rem`, `12px`, `7.4rem`, `2.6rem`) where table.css uses `var(--sk-radius-pill)` for the same pill (table.css:177). The panel's gap/padding are set in the base rule, then again in the desktop rule (:92-97) and the phone rule (:105-108), so three places decide the same two properties. `.smg-cheer-more` is restyled as a button here although it is a shared @smg/ui class.
- Simpler: use the pill token; make `.smg-cheer-more` button styling part of the shared cheer component (@smg/ui) so Mind Games does not restyle it.
- Owner sees a difference: no.
- Size: small.

### S19-12 [stale-comment] [tests]

- Where: games/mind-games/web/winners.test.tsx:10 vs :29-30
- Today: the header says "the cheering row measures its default slot width in a 400 px box"; the `beforeEach` comment says "in the default 500 px box" (60 px winners, seven places). One of the two is wrong.
- Simpler: correct the header (or the comment) to the real value.
- Owner sees a difference: no.
- Size: small.

### S19-13 [duplication] [tests]

- Where: games/mind-games/web/stripMoments.test.tsx:43-48
- Today: the test re-implements the platform's `barTime` (apps/web roundText) as `barAt` "which the game cannot import", plus `HOLD_MS = 5_000` copied. If the platform text changes, this test still passes against its own copy and only the strip is checked against a stale rule.
- Simpler: the platform exports `barTime` through the game SDK (or the test lives in apps/web where it can import it).
- Owner sees a difference: no.
- Size: small.

### S19-14 [duplication] [tests]

- Where: games/registry/src/conformance.test.ts:31-33,76-115,153-161; phased.conformance.test.ts:25-26,51-83
- Today: three hand-written copies of "validate, decide, fold events, check refusal changes nothing" (`play`, `step` in `solvedPlayer`, and `playOut`), each with its own `PLAYERS` and fixed-seed `RNG` constants (`fill(9)` vs `fill(7)`) and its own `structuredClone(state)` P4 check.
- Simpler: one shared `drive(entry, action, ctx)` helper in the registry test folder; the two suites differ only in what they assert around it.
- Owner sees a difference: no.
- Size: medium.

### S19-15 [two-mechanisms] [magic-number]

- Where: games/safecracker/src/views.ts:46-51 (`RANK.score = exact*100 + near`) and :73-76 (`codeDistance`); web/text.ts:80-83 (`2 * f.exact >= length`); src/feedback.ts:46-62 (tier `BOUNDS`)
- Today: "how close is this code" is encoded three times: the ranking's score (100 weight, "a code has at most 6 digits"), `codeDistance` for "Closest to winning" (`(length - exact) * (length + 1) + ...`, same order, different arithmetic), and the tier/tone thresholds (tier by 25/45/60/75 percent of score; tone 'close' at half the digits). Each is a different magic constant for a related idea; they agree today only by construction.
- Simpler: one ordering function (e.g. `codeDistance`) feeds both `distance` and the board's `score`; the answer tone derives from the tier already on the guess.
- Owner sees a difference: maybe (the tone green-from-half rule could differ from the tier boundaries; not verified).
- Size: small to medium.

### S19-16 [kit-overlap] [FOR THE KIT?] [patch-on-patch]

- Where: games/safecracker/web/vault.css:21-22 (`:is(.smg-scene, .smg-room).sc-vault-room`), games/safecracker/web/Vault.tsx:133-134,150 (`fitKey`), :147-148 (`phoneRows: 1` with a 190-character comment)
- Today: the game sets the room tokens with a doubled class selector so they "win over the defaults in any order" (specificity tuning against the shared scene CSS), and passes a hand-built `fitKey` string ("the object fits anew when its parts change in number") so the frame re-measures; the game has to know which of its changes alter the object's size. `phoneRows: 1` carries two decision numbers in an over-long comment.
- Simpler: the frame (if @smg/ui, ours) observes its object's size itself so no `fitKey`; token overrides should not need specificity, since `@layer` or a documented hook in the shared scene CSS would do. If the fit is the kit's, report FOR THE KIT; unsure which side owns it (SceneFrame is in packages/ui, not read here).
- Owner sees a difference: no.
- Size: medium.

### S19-17 [magic-number] [duplication]

- Where: games/mind-games/web/shownCounts.ts:32-38
- Today: the five choice keys are written out twice, once to copy the clamp for each key; `Counts` already knows its keys.
- Simpler: `Object.fromEntries(Object.entries(shown).map(([k, n]) => [k, Math.max(0, n)]))` typed as `Counts`; a new choice no longer needs a line here.
- Owner sees a difference: no.
- Size: small.

### S19-18 [config/ops] [duplication]

- Where: games/mind-games/web/tsconfig.json, games/registry/web/tsconfig.json, games/safecracker/web/tsconfig.json (identical bodies, each 19 lines with the same header)
- Today: three (and likely more per game) byte-identical `web/tsconfig.json` files (`jsx: react-jsx`, `noEmit`, `types: ["vite/client"]`, `include: ["."]`) on top of `tsconfig.bundler.json`.
- Simpler: put `jsx`, `noEmit` and `types` in `tsconfig.bundler.json` (or a `tsconfig.web.json`), each game extends it with only `include`. (Other games' copies not read here.)
- Owner sees a difference: no.
- Size: small.

### S19-19 [ranking]

- Where: games/mind-games/web/standings.css (117 lines) + web/Standings (test standings.test.tsx); games/safecracker/web/Vault.tsx:136-151 (`SceneFrame` with `standings`/`ranking`)
- Today: CONFIRMS the six-ranking-components item for these two: Safecracker gets its match standings and its ranking from the shared `SceneFrame` (@smg/ui) with only a row renderer (`RankLine`), while Mind Games has its own `Standings` column, its own veil/scroll-box/own-row CSS and the hidden pin copy (S19-10), plus `seats.ts` `rosterOf`/`figuresOf` that merge standings into the round (seats.ts:37-57). Same job (match standings with the viewer's row pinned), two implementations.
- Simpler: Mind Games' desktop picture takes the shared standings list (variant "text on the room") instead of its own component and CSS. I did not read the shared component's code, so whether it can express the veil/whole-row look is unverified.
- Owner sees a difference: possibly a small visual one (row spacing, veil).
- Size: large.

### S19-20 [magic-number]

- Where: games/mind-games/web/useSavedPrefs.ts:22-23
- Today: `SAVE_AFTER_MS = 2_100` is tied to "the server takes one save per 2 s" by a comment only; the 2 s is a server constant elsewhere (not found in this slice) and the 100 ms margin is a second hand-kept number. The draft is also resynced by comparing `JSON.stringify(initial ?? null)` (:56) because the prop identity is not stable.
- Simpler: export the rate (2 000 ms) from the contract or game-sdk and derive the delay; make the saved value referentially stable at the source.
- Owner sees a difference: no.
- Size: small.

Security findings in this slice: none. Checked: no secret reaches any view in the conformance suites (P2 sentinels in conformance.test.ts and safecracker views.test.ts), the client code check in CodeInput is advisory only and the server validates again (rules.test.ts:49-56), no raw HTML, no `dangerouslySetInnerHTML`, no env or key use in the 64 files.
