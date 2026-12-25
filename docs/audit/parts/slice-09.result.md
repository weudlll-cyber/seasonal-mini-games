## LEDGER

apps/web/src/round/RoundBody.tsx | read | S09-1, S09-6, S09-8, S09-15
apps/web/src/round/RoundChat.tsx | read | S09-5, S09-12, S09-15
apps/web/src/round/RoundIntro.tsx | read | S09-6
apps/web/src/round/RoundLog.tsx | read | S09-6
apps/web/src/round/RoundScreen.tsx | read | S09-5
apps/web/src/round/RoundSide.tsx | read | S09-6, S09-7
apps/web/src/round/RoundStandings.tsx | read | S09-7, S09-6
apps/web/src/round/SceneHead.tsx | read | S09-6
apps/web/src/round/SeasonPill.tsx | read | S09-6
apps/web/src/round/SpecialBanner.tsx | read | S09-6
apps/web/src/round/banner.test.tsx | read | S09-13
apps/web/src/round/closest.css | read | S09-4, S09-9, S09-12
apps/web/src/round/closest.test.tsx | read | S09-13
apps/web/src/round/composition.css | read | S09-4, S09-8
apps/web/src/round/cooldownRing.css | read | S09-10, S09-12
apps/web/src/round/dock.test.tsx | read | no finding
apps/web/src/round/fakes.ts | read | S09-1, S09-13
apps/web/src/round/focus.css | read | S09-4, S09-5, S09-9
apps/web/src/round/focus.test.tsx | read | no finding
apps/web/src/round/gameWords.test.tsx | read | S09-13
apps/web/src/round/highlight.test.tsx | read | no finding
apps/web/src/round/inactivity.test.tsx | read | no finding
apps/web/src/round/intro.test.tsx | read | no finding
apps/web/src/round/layout.test.tsx | read | S09-1, S09-5
apps/web/src/round/log.test.tsx | read | S09-13
apps/web/src/round/longNames.test.tsx | read | S09-13
apps/web/src/round/ownResult.test.tsx | read | S09-13
apps/web/src/round/owner.test.tsx | read | S09-13
apps/web/src/round/panels.ts | read | no finding
apps/web/src/round/phasedWords.test.tsx | read | no finding
apps/web/src/round/pinnedOwn.test.tsx | read | S09-7
apps/web/src/round/placings.test.tsx | read | no finding
apps/web/src/round/playerMarks.ts | read | no finding
apps/web/src/round/playerName.css | read | no finding
apps/web/src/round/players.css | read | S09-10, S09-12
apps/web/src/round/result.css | read | S09-1, S09-2, S09-3, S09-14
apps/web/src/round/result.test.tsx | read | no finding
apps/web/src/round/resultBoard.css | read | S09-2, S09-9, S09-10
apps/web/src/round/resultClosest.css | read | S09-1, S09-9, S09-12
apps/web/src/round/resultLines.css | read | S09-10, S09-11
apps/web/src/round/resultOwn.css | read | S09-1, S09-7, S09-12
apps/web/src/round/resultOwnPhone.css | read | S09-1, S09-10
apps/web/src/round/resultStage.css | read | no finding
apps/web/src/round/roomResult.css | read | S09-1, S09-12, S09-14
apps/web/src/round/roomResultBoard.css | read | S09-1, S09-12
apps/web/src/round/roomResultFit.css | read | no finding
apps/web/src/round/roomResultPhone.css | read | S09-10
apps/web/src/round/roomResultSide.css | read | S09-1, S09-2, S09-14
apps/web/src/round/roomResultTables.css | read | S09-1, S09-2, S09-3
apps/web/src/round/round.css | read | S09-1, S09-4, S09-5, S09-12
apps/web/src/round/round.test.tsx | read | S09-13
apps/web/src/round/roundChat.css | read | S09-3, S09-5
apps/web/src/round/roundChat.test.tsx | read | no finding
apps/web/src/round/roundDock.css | read | S09-10
apps/web/src/round/roundIntro.css | read | no finding
apps/web/src/round/roundLog.css | read | no finding

## FINDINGS

Security: no security finding in this slice (all text goes through React escaping; no URLs, HTML or secrets are built here).

### S09-1 [layouts]

- Where: apps/web/src/round/round.css:71-141 (board layout), apps/web/src/round/RoundBody.tsx:217-264, apps/web/src/round/fakes.ts:141-148, apps/web/src/round/layout.test.tsx:32-38, apps/web/src/round/RoundScreen.tsx:104; result side: result.css, resultOwn.css, resultOwnPhone.css, resultLines.css, roomResult.css, roomResultBoard/Fit/Phone/Side/Tables.css, resultStage.css, closest.css, resultClosest.css, resultBoard.css (about 1,550 lines of CSS)
- Today: Round layouts CONFIRMED as three (round.css `data-layout='board'` plus desktop/phone, roundSplit.css, roundScene.css; the last two are outside this slice). Correction: no real game uses `layout: 'board'` any more. grep of games/*/web shows bomb-defusal, safecracker, seasonal-target and the registry default use 'scene' and mind-games 'split'. Board is reached only by the fallback `game?.layout ?? 'board'` (RoundScreen:104, a game this build does not know) and by the test fixture `boardFixture` (fakes.ts:144), which turns Safecracker into a board game just to keep the branch tested. So the board branch in RoundBody (stage/`inStage` logic, `PhoneLine`, `panel`, Others column, `.round-column`, phone info line) and about 70 lines of round.css (`--board-side`, four phone grid templates, `:has(.round-log-others)` min-height calc at 119-130) serve a layout no shipped game draws. Result layouts CONFIRMED as four, in this slice: (a) the kit ResultFrame plus result.css/resultClosest.css/closest.css/resultBoard.css patches, (b) own result (resultOwn.css + resultOwnPhone.css + resultLines.css), (c) the room (roomResult.css + Board + Fit + Phone + Side + Tables + resultStage.css), (d) the closest/compact variant of (a) switched on by `.sk-result:has([data-closest])`. They exclude each other by selectors: `:not(.round-result--room *)` at result.css:64,70,97,101, and `html[data-sk-view] ...` used only to win specificity at roomResultTables.css:61,74.
- Simpler: decide whether 'board' is still a supported layout. If not, delete the board branch (RoundBody, round.css 71-141, boardFixture and the board tests, `.round-stage` aspect-ratio rules) and make the unknown-game fallback 'scene'. For results: one result layout with a per-game `part` slot (list / board / own) instead of four stylesheets that each undo the others (no `:not(.round-result--room *)`).
- Owner sees a difference: board removal no (unless a game is added with it); result unification yes, probably small pixel shifts at the owner's windows, needs a screen check.
- Size: board removal medium; result unification large.

### S09-2 [magic-number] [duplication]

- Where: result.css:62-72 (3.5rem/4.5rem desktop), 97-103 (5.5em/5em), 177-179 (3em), 192-202 (3.25/2/4.25rem phone), 205-215 (match-standings 2.25/3rem, 2px), 218-220 (3.25rem); resultBoard.css:24-31 (4.75rem/4rem); roomResultSide.css:152-174 (2.5em/3.5em, 2px 4px); roomResultTables.css:28-34 (4px)
- Today: the widths of the same two number columns (`.round-col-place`, `.round-col-num`) are set in about 15 rules across five files, in em and rem mixed, each added for one screen (comments cite T211, O214 N1, round 14). Later rules win only by specificity, and the room opts out of the first two with `:not()`.
- Simpler: one rule per table kind (placings, standings) with a container query or `table-layout: auto` plus `width: 1%`/`white-space: nowrap` on number columns, so the columns are as wide as their content in every layout. Delete the per-view and per-layout overrides.
- Owner sees a difference: possibly (column widths shift by a few px); needs the 390 / 1280x630 / 1279x663 check.
- Size: medium.

### S09-3 [duplication]

- Where: result.css:222-229 (`.round-long`), roomResultTables.css:108-115 and 123-130 (same block twice), roundChat.css:51-58 (`.round-chat-head h2`); compare RoundSide.tsx:198 and result.test.tsx:46 which use the kit's `sk-visually-hidden`
- Today: the visually-hidden block (position absolute, 1px, clip-path inset(50%)) is hand-copied four times although the kit class `sk-visually-hidden` is already used in this folder. The room copies it twice, once for a 21 rem and once for a 28 rem container query.
- Simpler: use the class `sk-visually-hidden` on `.round-long` / the chat h2 (or apply it by `:is(...)` once). In the room, one container rule `@container (max-width: 28rem)` with `:has(.sk-steps)` folded into one threshold variable.
- Owner sees a difference: no.
- Size: small.

### S09-4 [two-mechanisms]

- Where: FocusShell.tsx:141 (`data-view={p.view}` on `.round-live`), round.css:54-119, focus.css:126-134, composition.css:28,57,62, roundSplit.css/roundScene.css (not in this slice), versus `html[data-sk-view='desktop'|'phone']` in closest.css:50,73, focus.css:34,122, result*.css, roomResult*.css, resultOwn*.css, roundChat.css, roundLog.css
- Today: the same desktop/phone fact is written two ways. The round view copies the kit's `useDockView()` result (RoundScreen:78 passes `view`) into its own `data-view` attribute and the round CSS keys on that, while every other stylesheet in the same folder, sometimes in the same file (focus.css), keys on the kit's `html[data-sk-view]`.
- Simpler: use `html[data-sk-view]` everywhere and drop `data-view`/the `view` prop to FocusShell where it is only used for the attribute (JS still needs `phone` for layout choice).
- Owner sees a difference: no.
- Size: small to medium (selectors in 4-6 files, one attribute).

### S09-5 [stale-comment]

- Where: round.css:8 and focus.css:126 name `./useRoundView`, which does not exist (grep: only these two comments; the layout comes from the kit's `useDockView`); round.css:8 and RoundScreen.tsx:4 say "one of two layouts" but there are three arrangements (board, split, scene, RoundBody:224); layout.test.tsx:5 "The round's two layouts"; roundChat.css:7 says "below 900 px a Chat button", but the switch is the kit's dock view (layout.test:64-79: 1024x1366 is a phone, 900x700 a desktop); RoundChat.tsx:23-34 comments match the button.
- Today: comments describe an earlier hook and an earlier layout count.
- Simpler: correct the four comments.
- Owner sees a difference: no.
- Size: small.

### S09-6 [duplication]

- Where: RoundLog.tsx:128-139 and SceneHead.tsx:33-43 (the same "Log (N)" button, same classes, same testid `list-all`); RoundLog.tsx:52-56 `lineOf` and SpecialBanner.tsx:33-37 `textOf` (same `e.type === 'Game'` dispatch, each casting the event); SeasonPill.tsx:30 `ruleOf` (a text helper exported from a pill component and imported by RoundIntro.tsx:34, RoundScreen.tsx:38, gameWords.test.tsx:23); RoundBody.tsx:188-202 `SceneBody` (a Fragment that only orders four props, used once); RoundSide.tsx (colour helpers, team tiles, Players panel and Others panel in one file whose header takes 25 lines); RoundStandings.tsx:38 local `roundText` shadows the name of the sibling module `./roundText`
- Today: small copies and misplacements that grew as the scene head was added next to the list head.
- Simpler: one `LogButton` used by both heads; one `gameEventOf(event)` helper that splits platform and game events for both text and banner; move `ruleOf` to roundText.ts; inline `SceneBody`; rename the local to `pointsText`.
- Owner sees a difference: no.
- Size: small.

### S09-7 [ranking]

- Where: RoundStandings.tsx:41-62, 79-97, 132 (`<ol data-testid="match-standings">`), resultOwn.css:94-227 (about 130 lines), pinnedOwn.test.tsx:27-45 (MatchStandings as a `<table>` with a hand-made hidden copy row), result.css `.round-table` rules, RoundSide.tsx:132-174 (OthersPanel rows), RoundSide.tsx:90-124 (PlayersPanelBody rows)
- Today: Ranking components CONFIRMED in this slice: the same `MatchStandingView[]` is drawn as a list of `li` flex rows in RoundStandings and as a table in MatchStandings, with separate CSS (resultOwn.css vs result.css/roomResultSide.css), and both carry the testid `match-standings` (tests find them by the same id, result.test.tsx:66 vs ownResult.test.tsx:61). The viewer's own pinned copy exists twice with different markup: RoundStandings OwnLine sets `data-sk-own-pin` on a `<p>` (RoundStandings.tsx:89), MatchStandings renders a hidden `<tr data-sk-own-pin aria-hidden>` row (pinnedOwn.test.tsx:34-46). OthersPanel and PlayersPanelBody are two more player-row lists with their own subgrid CSS (players.css:50-80). FOR THE KIT: the app has to render a duplicate, aria-hidden copy of the viewer's row for the kit to pin; the kit should pin the row marked `data-sk-own` itself (clone or sticky) so no component renders its own copy.
- Simpler: one standings component with a table or list variant, one place for the own-row rule, and the kit doing the pin from `data-sk-own`.
- Owner sees a difference: no for the kit part; yes (small) if the list and table are unified.
- Size: large (component), small for removing copy rows once the kit pins.

### S09-8 [kit-overlap] [FOR THE KIT]

- Where: composition.css:28-52 (writes `--sk-space-1..4`, `--sk-font-size-small/body/lead/title`, `--sk-fit-font-size-*` on every `[data-composition]`), 57-59 (`--fit: 1` on its children); RoundBody.tsx:170-178 and 249 (writes `--fit` and `data-smg-scale` on the column)
- Today: our CSS overwrites the kit's tokens inside the picture and resets the kit's `--fit` on children so the game's pictures are not scaled twice. CLAUDE.md says our code does not write `--sk-*` or kit state. The comment itself says the tokens are repeated because "the picture is already scaled".
- Simpler: FOR THE KIT: a fitted root that holds a fixed-design picture (design size in rem, scaled as a whole) should scale its own tokens and not apply `--fit` twice, e.g. a documented picture mode of `useFitScale` that sets the `--u` unit and the token overrides. Then composition.css reduces to sizing the frame.
- Owner sees a difference: no.
- Size: medium.

### S09-9 [kit-overlap] [FOR THE KIT]

- Where: closest.css:18-20 (`.sk-result-middle:has(> .round-closest)` padding), resultClosest.css:22-85 (about ten rules on `.sk-result:has([data-closest])` that change the kit frame's gap, font size, `.sk-result-first` padding and grid columns, h1 size, `.sk-result-head > .sk-result-proof` grid-row), resultBoard.css:15-37 (`.sk-result[data-sk-layout='board'] .sk-result-first` columns), focus.css:23-36 (hides `.sk-header` by `#root:has(.focus-mode)`; `#root` prefix to beat the shell's padding), focus.css:47-53 and 122-124 (`.sk-game-bar .round-season` min-height 36px, then the kit's hit target on a phone)
- Today: the result frame, header and game bar belong to the kit, but the page re-lays them out by reaching into kit class names with `:has()` and raised specificity (`#root`, doubled selectors). Same pattern as the known docked.css item.
- Simpler: FOR THE KIT: a compact density option of `ResultFrame` (columns, paddings, `--fit`-scaled gaps), a documented "hide header" focus mode (or slot), and a pill slot height token in the bar. Our CSS would then set only documented attributes.
- Owner sees a difference: no.
- Size: large (kit work first), then medium here.

### S09-10 [patch-on-patch] [config/ops]

- Where: cooldownRing.css:7-10 ("moved out of round.css to keep each file under the size limit"), roundDock.css:6-9 ("the second half of round.css ... rules unchanged, same order, imported right after"), players.css:11 ("moved out of round.css"), resultBoard.css:10, resultLines.css:9-10 ("taken out of resultOwn.css, its 300-line limit"), resultOwnPhone.css, roomResultPhone.css:6 and roomResultTables.css:7-8 ("split from roomResult.css, its line limit"); RoundScreen.tsx:40-44 imports five round stylesheets in a fixed order
- Today: stylesheets were cut at the 300-line limit, not by concern. roundDock.css holds the special line, the phone info line, the dock and the refusal line, and relies on being loaded right after round.css. roomResultPhone.css is 22 lines (two rules) that belong with roomResultBoard.css. The result and room CSS together are about 1,450 lines in 13 files.
- Simpler: group by part (stage, column, dock, log, result-frame, room, own result), one file per part, with the order dependency removed; or fewer, shorter rules after S09-1/S09-2.
- Owner sees a difference: no.
- Size: medium.

### S09-11 [dead-code]

- Where: resultLines.css:36-43 vs 32-34 and 64-67
- Today: the base rule `.round-result-lines > summary { margin-block: 0 -8px }` is overridden to `margin-block: 0` by both `html[data-sk-view='desktop']` and `html[data-sk-view='phone']`, and the kit sets one of those two values on `<html>` always (useDockView has only these two views). Not verified in the kit source; unsure.
- Simpler: delete the `-8px` margin and the two overrides, keep `margin-block: 0`.
- Owner sees a difference: no.
- Size: small.

### S09-12 [magic-number]

- Where: round.css:55,65,78,81,88 (340px, 360px, 700px, a hard-coded 44px kit bar height in `--board-side`), roomResult.css:189 (clamp 16rem, 30%, 376px), resultOwn.css:29 (376px), 98 and roomResult.css:56 (18px radius, no token), closest.css:54 and resultOwn.css:142 (28px column gap), cooldownRing.css:17,34,41 (52px, stroke 6, 45%), roomResultBoard.css:17-19 (1.15fr/0.85fr/0.94fr/1.06fr), roomResultTables.css:107,122 (21rem, 28rem container widths), roomResultSide.css:101 (10ch), RoundChat.tsx:27 (gap 8); the 340/360/376 column widths each appear in two or three files
- Today: layout constants are literals repeated across files, and `--board-side` hard-codes the kit bar's height and the column width a second time in its `calc`.
- Simpler: named custom properties on `.round-live` (`--column-width`, `--panel-width`, `--next-width`) and `--sk-radius-card` for the 18px radius; the bar height read from the kit's token, not 44px.
- Owner sees a difference: no.
- Size: small.

### S09-13 [tests]

- Where: closest.test.tsx:34 and 157-164, longNames.test.tsx:35-45 and 79-106, owner.test.tsx:35-37, 102-107, 163-167 (read CSS files as text and regex them, with the same `HERE` path workaround copied three times); banner.test.tsx:54, round.test.tsx:65, owner.test.tsx:53, log.test.tsx:38, gameWords.test.tsx:45 (five different `gameWith` stubs); log.test.tsx:121-147 (three roster rows written out although fakes.ts has `ended.roster`); ownResult.test.tsx:96-97 comment says "their row stuck to its foot" while the test asserts the pinned copy at the top and scrollTop 0; fakes.ts:141-148
- Today: some behaviour is pinned by matching CSS text (`min-height: 24px`, `repeat(5, auto)`, the exact `grid-template-columns` string), which fails on a harmless rewrite and passes when the rule is overridden elsewhere. The `GameWeb` stub is rebuilt in five files.
- Simpler: one `readCss()` helper (or drop these tests, covered better by the screen check); one `stubGame()` in fakes.ts; fix the comment.
- Owner sees a difference: no.
- Size: small.

### S09-14 [stale-comment]

- Where: result.css:84-87, 117-119, roomResult.css:107-116, 142-153, 187-193, roomResultSide.css:62-74, resultClosest.css:55-58, roomResultFit.css:31-34, RoundStandings.tsx:6-19, RoundLog.tsx:104-107
- Today: comments narrate how each rule was reached (round numbers, "sweep run 48302106309", "audit D8", "journey 19", "owner decision of 2026-12-18") instead of stating the present rule. Several refer to numbers of a state that no longer exists (e.g. "the page zoom of N1 is gone"). They cannot be checked against the code and they hide which rules are still needed.
- Simpler: one line per rule saying what it does now; keep history in DECISIONS.
- Owner sees a difference: no.
- Size: medium (many files), mechanical.

### S09-15 [kit-overlap] [FOR THE KIT]

- Where: RoundChat.tsx:23-34 and 40-43 (reads `document.querySelector('.sk-header')`, `getBoundingClientRect` and `window.innerHeight`, writes inline top/bottom) with roundChat.css:70-81 (position fixed); RoundBody.tsx:113-125 (`stageRef` assigns the kit's `fit.current = fitted ? el : null` by hand so the fit is on only for a desktop scene)
- Today: the phone chat panel is placed by measuring the kit's header and the button in JS at open time (it does not follow a rotation or the keyboard while open), and the kit's fit ref is steered by hand with a mode flag.
- Simpler: FOR THE KIT: an anchored panel/sheet part (`useDisclosure` with `placement: between header and button`) and an `enabled` option for `useFitScale`.
- Owner sees a difference: no (possibly a fix while the chat is open and the window changes).
- Size: medium.
