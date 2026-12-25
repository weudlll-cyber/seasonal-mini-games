## LEDGER

packages/game-sdk/package.json | read | no finding
packages/game-sdk/src/commitment.test.ts | read | no finding
packages/game-sdk/src/commitment.ts | read | no finding
packages/game-sdk/src/crypto.ts | read | no finding
packages/game-sdk/src/drbg.test.ts | read | no finding
packages/game-sdk/src/drbg.ts | read | no finding
packages/game-sdk/src/format.test.ts | read | no finding
packages/game-sdk/src/format.ts | read | S23-2
packages/game-sdk/src/index.ts | read | no finding
packages/game-sdk/src/marks.test.ts | read | no finding
packages/game-sdk/src/marks.ts | read | S23-15
packages/game-sdk/src/module.ts | read | S23-1
packages/game-sdk/src/names.test.ts | read | no finding
packages/game-sdk/src/names.ts | read | no finding
packages/game-sdk/src/phased.test.ts | read | no finding
packages/game-sdk/src/phased.ts | read | no finding
packages/game-sdk/src/phasedSettings.ts | read | S23-5, S23-19
packages/game-sdk/src/random.ts | read | no finding
packages/game-sdk/src/range.test.ts | read | no finding
packages/game-sdk/src/range.ts | read | no finding
packages/game-sdk/src/roundSettings.test.ts | read | S23-5
packages/game-sdk/src/roundSettings.ts | read | S23-19
packages/game-sdk/src/sentinel.ts | read | no finding
packages/game-sdk/src/settings.test.ts | read | no finding
packages/game-sdk/src/settings.ts | read | S23-5
packages/game-sdk/src/specialSettings.ts | read | S23-19
packages/game-sdk/src/web.ts | read | S23-1
packages/game-sdk/tsconfig.json | read | no finding
packages/guess-engine/package.json | read | no finding
packages/guess-engine/src/board.test.ts | read | no finding
packages/guess-engine/src/board.ts | read | S23-13
packages/guess-engine/src/candidates.ts | read | no finding
packages/guess-engine/src/closestMiss.ts | read | S23-20
packages/guess-engine/src/comments.ts | read | no finding
packages/guess-engine/src/engine.test.ts | read | no finding
packages/guess-engine/src/fakes.ts | read | no finding
packages/guess-engine/src/index.ts | read | no finding
packages/guess-engine/src/module.ts | read | no finding
packages/guess-engine/src/parts.test.ts | read | S23-20
packages/guess-engine/src/rules.ts | read | S23-13
packages/guess-engine/src/secrets.ts | read | no finding
packages/guess-engine/src/settings.ts | read | S23-5, S23-19
packages/guess-engine/src/state.ts | read | S23-13
packages/guess-engine/src/tiers.ts | read | S23-14
packages/guess-engine/src/views.ts | read | no finding
packages/guess-engine/tsconfig.json | read | no finding
packages/ui/package.json | read | S23-17
packages/ui/src/Bust.tsx | read | no finding
packages/ui/src/KeptName.tsx | read | S23-11
packages/ui/src/PlayerMark.tsx | read | no finding
packages/ui/src/RoomPanel.tsx | read | S23-9
packages/ui/src/SignToggle.tsx | read | no finding
packages/ui/src/base.css | read | S23-11
packages/ui/src/bust.css | read | S23-10
packages/ui/src/frameless.css | read | S23-12
packages/ui/src/highlight.ts | read | no finding
packages/ui/src/index.test.ts | read | S23-16
packages/ui/src/index.ts | read | S23-16
packages/ui/src/keptName.css | read | S23-11
packages/ui/src/marks.css | read | no finding
packages/ui/src/movingMark.ts | read | S23-4
packages/ui/src/roomPanel.css | read | S23-9
packages/ui/src/scene/CheerRow.tsx | read | S23-4, S23-8
packages/ui/src/scene/Figure.tsx | read | no finding
packages/ui/src/scene/FigureGroups.tsx | read | S23-4
packages/ui/src/scene/NameWords.tsx | read | S23-11
packages/ui/src/scene/PictureBox.tsx | read | no finding
packages/ui/src/scene/Podium.tsx | read | no finding
packages/ui/src/scene/SceneFrame.tsx | read | S23-2
packages/ui/src/scene/SceneRanking.tsx | read | S23-2, S23-3
packages/ui/src/scene/SceneTable.tsx | read | no finding
packages/ui/src/scene/SeatRing.tsx | read | S23-4, S23-6, S23-7
packages/ui/src/scene/figure.css | read | S23-8
packages/ui/src/scene/figureGroups.test.tsx | read | no finding
packages/ui/src/scene/nameWords.css | read | S23-11
packages/ui/src/scene/podium.css | read | no finding
packages/ui/src/scene/podium.test.tsx | read | no finding
packages/ui/src/scene/ringMath.test.ts | read | S23-6
packages/ui/src/scene/ringMath.ts | read | S23-6, S23-7
packages/ui/src/scene/room.css | read | S23-10
packages/ui/src/scene/scene.css | read | no finding
packages/ui/src/scene/sceneFrame.css | read | S23-10
(82 files read whole. The slice list has 82 lines; the file ends with an empty line 83.)

## FINDINGS

No security finding in this slice (DRBG, commitment with timingSafeEqual, seed hidden behind RoundRng, labels cannot collide, `new RegExp(def.pattern)` only from static definitions: all checked, nothing to report).

Not in my list but in packages/ui/src (so possibly in no slice, caller please check): scene/seats.css, scene/sceneFrame.test.tsx, scene/useBox.ts, scene/useFlash.ts, scene/useSceneView.ts, tokens.css. Several of my files import or name them; I did not read them.

### S23-1 [patch-on-patch] [two-mechanisms] (known item "web.ts grew one optional field per feature": CONFIRMED)

- Where: packages/game-sdk/src/web.ts:84-139 (PlayerPanelProps, SpectatorPanelProps), :240-268 (GameText), :1-26 (header); packages/game-sdk/src/module.ts:30-57 (GameMeta)
- Today: web.ts is 282 lines and every feature added one optional field. PlayerPanelProps has 9 optional fields (standings, figures, marks, viewerKey, timing, own, endsAt, inactivityShown plus required ones), each with its own T/O number comment. SpectatorPanelProps repeats the same fields by hand (standings, timing, endsAt, now, names, colors, figures, marks, viewerKey, season, specialOn), and ResultPanelProps repeats names/colors/figures/viewerKey/marks a third time. `endsAt` is in both Player and Spectator next to `timing.endsAt`; `PhasedTiming.endsAt` and the panel `endsAt` say nearly the same (the first for phased, the second "for Bomb Defusal's timer"). GameText has 8 optional hooks (runnerUp, banner, intro, specialRule, best, found + 2 required), `found` is a string among function hooks and is duplicated by `GameModule.found` in module.ts:180. The file header is a list of features in the order they were added ("runnerUp O22, best O110, swatches T143, specialRule T119, T327, endsAt ...") and one sentence ("every panel the open round's end by its time limit (`endsAt`) and the server's time. The") is broken. GameMeta (module.ts) has the same shape: `seasons?`, `chatDock?`, `chatBar?`, `standingsTies?` each a one-feature switch with an owner-decision number.
- Simpler: one `RoundContext` object (names, colors, figures, marks, viewerKey, season, specialOn, now, endsAt, timing) shared by Player/Spectator/Result panels, each panel adds only its own (view, act, canAct, ...). Group the guess-only parts (frostDelayMs, waitS, canAct) separately. Merge `endsAt`/`timing.endsAt`. Rewrite the header as a description, not a history.
- Owner sees a difference: no
- Size: medium (every game's web panels pass these props; types only, no behaviour)

### S23-2 [ranking] [duplication] (known item "six ranking components": CONFIRMED for packages/ui SceneRanking, and a seventh found inside SceneFrame)

- Where: packages/ui/src/scene/SceneFrame.tsx:43-51 (SceneStanding), :68-76 (standingsShown), :78-103 (SceneStandings), :96-97; packages/ui/src/scene/SceneRanking.tsx:55-114; packages/game-sdk/src/web.ts:70-77 (StandingRow); packages/game-sdk/src/format.ts
- Today: SceneFrame holds a small standings list of its own (first three plus the viewer's own row, "K138") beside SceneRanking. `SceneStanding` is a field-for-field copy of game-sdk `StandingRow` (playerKey, name, rank, points, figure). Points are written with `s.points.toLocaleString('en-US')`, with a comment that says this is what `formatNumber` does (T114): a copy of game-sdk/format.ts because packages/ui does not depend on game-sdk. `standingsShown` (top 3 + own) is a hand-written version of what K138 says the kit does for the result's first rows (the comment says "the result's first rows, kit K138"); I could not confirm whether the kit offers a helper for it, the kit docs mention K138 only in CSS/DELIVERY.
- Simpler: one standings/ranking row component for the scene, the app and Mind Games (same place + bust + name + points row; the list shows "first three + own" by one rule). Take `StandingRow` and `formatNumber` from one place (move `formatNumber` and the row type into a package both can import, or let ui take the already-formatted text).
- Owner sees a difference: no (if the row looks stay the same)
- Size: medium (touches apps/web MatchStandings/RoundStandings and mind-games Standings, not read in this slice)

### S23-3 [kit-overlap] [duplication] FOR THE KIT (known item "data-sk-own-pin copies": CONFIRMED)

- Where: packages/ui/src/scene/SceneRanking.tsx:83-94 and :100-110 (RowBody twice); packages/ui/src/RoomPanel.tsx:7-16 (header); packages/ui/src/roomPanel.css:44-52; packages/ui/src/scene/sceneFrame.css:142-156
- Today: the viewer's own row is rendered twice by our code: once in the list (`data-sk-own`) and once above the list as a copy (`data-sk-own-pin="top"`), which the kit shows only while the list row is out of sight. The caller must build the copy, keep it a direct child of the scroll body (kit v0.65.2 rule, which is why RoomPanel has the `head` prop and why a head stays outside the body), give both the same content, and give both the same gold tint (`background-image` trick so the copy keeps the tint, sceneFrame.css:145). A second copy means duplicated test ids (`ranking-own`) and a second flash.
- Simpler: FOR THE KIT: pin the row itself (sticky own row, or the kit clones `data-sk-own` rows into the pin place) so a list renders each row once and the kit decides where the own row stands. Until then nothing to do here but not to plan a workaround.
- Owner sees a difference: no
- Size: medium (kit change, then removal of the copy in each list)

### S23-4 [kit-overlap] [duplication] FOR THE KIT

- Where: packages/ui/src/movingMark.ts:16-32; packages/ui/src/scene/FigureGroups.tsx:83-91; packages/ui/src/scene/CheerRow.tsx:77-78; packages/ui/src/scene/SeatRing.tsx:150-157
- Today: `data-sk-motion` (a kit state mark, K171) is written by our code in four different ways: through `movingOnTransition` (SeatRing figure), through `stillAfterAnimation` plus a literal `data-sk-motion=""` (CheerRow), as a literal `data-sk-motion={leave ? '' : undefined}` (SeatRing seat), and with `setAttribute`/`removeAttribute` by hand around `element.animate` (FigureGroups, which does not use movingMark.ts at all). That is two mechanisms for one job, and our code writes kit state (CLAUDE.md: a game may only set what the kit documents; K171 documents the mark, so this is allowed, but it is the game doing a kit part's work).
- Simpler: FOR THE KIT: a hook or prop (`useMotionMark(ref)` / `animate()` wrapper) that sets and clears the mark around a transition or animation. Until it exists, FigureGroups should at least use the same helper as the others (small).
- Owner sees a difference: no
- Size: small for the FigureGroups alignment; medium with the kit part

### S23-5 [stale-comment] [docs]

- Where: packages/game-sdk/src/roundSettings.test.ts:7-9; packages/game-sdk/src/phasedSettings.ts:3-11 and :31; packages/game-sdk/src/settings.ts:19; packages/guess-engine/src/settings.ts:56
- Today: (a) roundSettings.test.ts header says "(10 s cooldown, 5 s countdown, ...)" but the default in roundSettings.ts:86 is 10 s ("was 5 s, owner decision O118") and the test expects `countdownMs: 10_000`. (b) phasedSettings.ts header says "owner 2026-11-18, T384" but the definition has `status: 'proposal'` (no `decision`), the only round key whose comment and status disagree; `TREND_DEF` in guess-engine is also `'proposal'` with T71. (c) settings.ts:19 says `proposal = listed in OPEN.md`; CLAUDE.md says the one open list is docs/BACKLOG.md (docs/OPEN.md still exists, and I did not read it, so I am unsure whether it is still live).
- Simpler: correct the three comments; set the hold's status to match its decision (or say why it stays a proposal).
- Owner sees a difference: no (the settings catalogue may list status; I did not check where `status` is displayed)
- Size: small

### S23-6 [stale-comment] [duplication] [tests]

- Where: packages/ui/src/scene/ringMath.ts:18 (header "Used by ... ./CheerRow (the fit is its own)"); packages/ui/src/scene/ringMath.test.ts:131-137 and :4-5; packages/ui/src/scene/CheerRow.tsx:45; packages/ui/src/scene/SeatRing.tsx:70; packages/ui/src/scene/ringMath.ts:140-145
- Today: CheerRow does not use ringMath, yet ringMath.ts names it as a user; `cheerFit` lives in CheerRow.tsx but its only test is in ringMath.test.ts (no CheerRow test of its own). The unmeasured box "5:2, 500 x 200" is written twice: `UNMEASURED` in SeatRing.tsx and the default parameters of `placeOf` in ringMath.ts.
- Simpler: move the `cheerFit` test next to CheerRow (or `cheerFit` into its own small file), drop the false "Used by", and export one `UNMEASURED_BOX` constant from ringMath.
- Owner sees a difference: no
- Size: small

### S23-7 [patch-on-patch] [magic-number]

- Where: packages/ui/src/scene/SeatRing.tsx:93-226 (useStableSeats, useLeavers, useEntering, useShown, useSettled), :129-134 (onEnd), :152-153; packages/ui/src/scene/ringMath.ts:47-116 (MAX_SEATS, CHIP_PLACES, capacity, unnamed)
- Today: the seat ring is a state machine of five small hooks that all re-derive "what changed since the last render" with refs, `setState` during render (`useStableSeats`, `useShown`) and two nested `requestAnimationFrame`s (`useEntering`, `useSettled`); LEAVE_MS = 600 must stay a little over a CSS transition in seats.css (not read) and the header says "400-700 ms". Placement thresholds are bare numbers: 0.7 of the radius in `onEnd`, 49.5 for left/right, 60 for top/bottom. `ringOf` layers three caps (30 seats, a measured capacity from the names, "unnamed" players) so `folds`/`sitting`/`slots` read as added one after another.
- Simpler: keep the previous placement in one ref and compute entering/leaving seats from it in one effect; name the thresholds; compute `ringOf` as: seats = min(30, capacity - chipPlaces if folding), without the three-step arithmetic. If seats animate only through CSS (view-transition or `@starting-style`), `useEntering`/`useSettled` could go. I did not run it, unsure how much the browser alone can do here.
- Owner sees a difference: no, if timing is kept
- Size: medium

### S23-8 [magic-number] [stale-comment]

- Where: packages/ui/src/scene/CheerRow.tsx:38-40, :61-66; packages/ui/src/scene/figure.css:57, :60-66
- Today: the row measures a winner's width and adds a literal `+ 4` for the gap, which is `gap: 0.25rem` in figure.css (only equal at a 16 px root; wrong when text is zoomed); `CHEER_PX = 64` is "the figure's and a little air" while the CSS width of `.smg-cheerer` is `10rem` (160 px) by default; the layout effect has no dependency list and runs on every render. The header warns "A game's CSS must not make a winner's width follow the number drawn: the measure would loop" which is a limit this design creates.
- Simpler: let CSS lay the row out (`flex-wrap: nowrap; overflow: hidden`) and count the hidden ones, or read the gap with `getComputedStyle` instead of 4.
- Owner sees a difference: no (maybe slightly different number of winners shown at zoom)
- Size: small

### S23-9 [patch-on-patch] [two-mechanisms] [stale-comment]

- Where: packages/ui/src/RoomPanel.tsx:1-27 (header), :34-51 (props), :54-75 (Body), :90-96; packages/ui/src/roomPanel.css:18-34, :40-42
- Today: one component serving three behaviours chosen by `area`/`rest`/`floor`, where `floor` means "least rows via `useLeastRows`" in the plain case, "`leastRows` of the ScrollBox" when `rest`, and nothing when `area` (and `rest` also adds `sk-list-area` to the shell). `.room-panel-body.sk-list-area` is a doubled selector to win over `.room-panel-body`'s `overflow-y:auto`; the header is a diary (round 11 piece 2, round 15 rule a, v0.65.0, v0.65.2, v0.66.2, v0.67.0, round 16 Q5, O295) that is longer than the code (about 25 lines of header for 40 lines of logic). `data-floor`, `contain: size` on desktop and `useLeastRows` are three ways to say "at least N rows".
- Simpler: two components or one prop `mode: 'list' | 'area' | 'rest'`; drop `.room-panel-body` `overflow-y: auto` when the ScrollBox already sets it (if so; I did not verify the kit CSS) so the doubled selector goes; rewrite the header as three sentences.
- Owner sees a difference: no
- Size: small to medium

### S23-10 [two-mechanisms] [stale-comment] [magic-number]

- Where: packages/ui/src/scene/sceneFrame.css:26-35, :91, :105-107, :163, :188-190; packages/ui/src/scene/room.css:19-25; packages/ui/src/bust.css:17-21
- Today: `.smg-scene` and `.smg-room` each declare the same token defaults (`--smg-scene-bg/-panel/-ink/-muted`, `-gold` only in scene), so the tokens have two homes (room.css header says "the same tokens ... on both"); `--smg-scene-on-bg` and `--smg-scene-ground` appear in sceneFrame.css/room.css but not in sceneFrame.css's own token list in the header. `.smg-scene .smg-scene-object.smg-scene-object::after` is a doubled class for specificity (known item pattern). `.smg-scene .sk-plain-list > li.smg-scene-row` overrides a kit rule. Literals: fallback `22px`, `+ 2px` per row, `--composition-width: 76.5`, `62`, `25.625`, `calc(12 * var(--u))`, `26`, each tied by comments to apps/web composition.css (not read). bust.css:19 reaches into `.smg-scene-row > .smg-bust` (the bust file knows the ranking row, "re-check 48065551769" is a ticket number in a comment).
- Simpler: one `.smg-scene, .smg-room` token block; give the object's "More below" colour its own token instead of a doubled selector; the bust margin through a custom property the row sets.
- Owner sees a difference: no
- Size: small

### S23-11 [two-mechanisms] [duplication] FOR THE KIT (the name rule)

- Where: packages/ui/src/KeptName.tsx:1-41 and keptName.css; packages/ui/src/scene/NameWords.tsx and nameWords.css; packages/ui/src/base.css:166-182 (`.smg-one-line`, `.smg-ellipsis`); packages/ui/src/scene/SeatRing.tsx:160 (own `.smg-seat-name` with ellipsis)
- Today: four ways to show a player name: `KeptName` (first ten characters kept, two hidden pseudo-element copies measure the widths), `NameWords` (never break inside a word, `<wbr>` after underscores, switched by a `.smg-name-fit` class on an outer box), `.smg-one-line` (max 50 %, wraps), `.smg-ellipsis` (a zero-width space before so the ellipsis is never first), plus the seat's own ellipsis. Which is used depends on the screen; the header of keptName says it follows "the kit's name rule K177", so the rule is the kit's and we rebuild it with a CSS trick (`::before`/`::after` hidden copies).
- Simpler: one name component with the kit's rule (FOR THE KIT: a `Name` / `sk-name` that keeps the first N characters and wraps between words), and `.smg-one-line`/`.smg-ellipsis` removed where unused (grep showed 15 files using them, 8 of them in base.css itself; I did not check each).
- Owner sees a difference: no, if the rule stays the same
- Size: medium

### S23-12 [kit-overlap] FOR THE KIT

- Where: packages/ui/src/frameless.css:20-26, :28-47
- Today: our CSS removes padding, border, radius, background and shadow from every kit `.sk-panel` (except `.smg-room` and modals), and sets thin hover-only scrollbars on `*` (a copy of the kit's K141 box rule, for every element). The header says the panel "is the kit's `.sk-panel--bare`" but the code does not use that class; it restyles the kit's panel globally and relies on load order ("Loaded after the kit's components ... wins at the same specificity").
- Simpler: FOR THE KIT: a frameless mode (an attribute on the root or a token set) so all panels and scrollbars follow it; not a global override here.
- Owner sees a difference: no
- Size: small (here), the kit part unknown

### S23-13 [duplication] [patch-on-patch]

- Where: packages/guess-engine/src/board.ts:37-48 and :142-162; packages/guess-engine/src/rules.ts:72-95 (`fed`), :40-45; packages/guess-engine/src/state.ts:64-75
- Today: the board row shape is written twice by hand, as the `Row` interface and as the zod `row` object in `boardSchema`; they must be changed together. In `rules.ts`, the room's line `fed` decides by mode, visibility `own`, then `heat` (added for Seasonal Target, O213 M5), then `numbers`, then the full case, so the `heat` branch sits in the middle with its own visibility test; `GuessFed` in state.ts accumulated optional fields `value?`, `feedback?`, `comment?`, `heat?` that are only valid in some combinations (heat excludes the rest).
- Simpler: derive `Row` from the schema (`z.infer`) or the other way round; make `GuessFed` a union of four shapes (own / numbers / full / heat) and make `fed` a switch on a computed `room` kind.
- Owner sees a difference: no
- Size: small to medium (stored events must keep their shape; replay of old logs, T86)

### S23-14 [other]

- Where: packages/guess-engine/src/tiers.ts:29-39
- Today: `TIER_WORDS` (English display text for the scenes' heat bars, "Way off", "Found") lives in the pure engine package that otherwise has no wording for screens; the header says it is used by `games/guess-the-number/web`.
- Simpler: move the words next to the web code that draws them (engine keeps ids).
- Owner sees a difference: no
- Size: small

### S23-15 [duplication]

- Where: packages/game-sdk/src/marks.ts:28-31 and :49-56
- Today: `MARK_COLORS` is built from `var(--mark-N)`, and `markAt` builds the colour string again with the same template instead of reading `MARK_COLORS`; the shape is chosen with a nested ternary although `MARK_SHAPES` exists two lines above.
- Simpler: `color: MARK_COLORS[i % 8]`, `shape: MARK_SHAPES[turn]`.
- Owner sees a difference: no
- Size: small

### S23-16 [dead-code]

- Where: packages/ui/src/index.ts:26-27; packages/ui/src/index.test.ts:1-18
- Today: `PACKAGE_NAME` exists only so a smoke test has something to import ("so the shell is importable and the test runner has something to check"); the package now has real tests in scene/, and the header of index.test.ts cites "Spec: Bingo 12". The `index.ts` header is also a long feature list (and mentions `./scene/SceneFrame` and `./scene/SceneRanking` as exports, but `SceneFrame` is exported and `standingsShown`/`SceneStanding` are not).
- Simpler: delete `PACKAGE_NAME` and the smoke test.
- Owner sees a difference: no
- Size: small

### S23-17 [config/ops]

- Where: packages/ui/package.json:16-26
- Today: `@seasonal/kit` is only a `devDependency` of @smg/ui, but the source imports it at run time (`@seasonal/kit/react`, `scroll-box.css`, `plain.css` in Bust, RoomPanel, SceneFrame, SceneRanking, SeatRing, Figure). It works because the apps declare it too; the package.json does not say what the package needs. `react-dom` is in devDependencies while `react` is a dependency (a peer dependency would say the same thing for both).
- Simpler: `peerDependencies` for react and the kit.
- Owner sees a difference: no
- Size: small

### S23-19 [duplication] [magic-number]

- Where: packages/game-sdk/src/roundSettings.ts:22-28; packages/game-sdk/src/specialSettings.ts:17-42; packages/game-sdk/src/phasedSettings.ts:31-35; packages/guess-engine/src/settings.ts:19-22 and :54-58
- Today: the "who edits / host chooses / frozen / owner decision" bundle is written four times (`host`, `admin`, `owner` in roundSettings and again in guess-engine settings; `admin` with different content in specialSettings; the same fields spelled out in phasedSettings), and the string `'settings.game.edit'` appears in each (`GAME_ADMIN`, an inline literal in specialSettings and phasedSettings). `readPlatformRound` casts every value (`as number`) and re-multiplies by 1_000 / 60_000 in two files (`readSpecialTiming` has its own `s()`).
- Simpler: export `host`, `admin`, `owner` and `GAME_ADMIN` once from settings.ts; one `seconds()` reader.
- Owner sees a difference: no
- Size: small

### S23-20 [two-mechanisms] [tests]

- Where: packages/guess-engine/src/closestMiss.ts:30-55 and :59-76; packages/guess-engine/src/parts.test.ts:157-182
- Today: two near-identical "smallest distance, the earlier on a tie" selections: `closestMissBy` (explicit `receiveSeq` comparison) and `bestGuessesBy` (relies on the array being in receive order, "first of equal ones is kept"). `bestGuessesBy` has no test in parts.test.ts (its header lists "closest miss" only); the tie rule it depends on (array order) is a comment, not a check. In the "time up" test `closestMissBy(..., () => 0)` returns `distance: 0` for a wrong guess, which reads as a solved guess (the test works around the missing winner with a zero distance).
- Simpler: one `minBy(distance, receiveSeq)` helper used by both; add a `bestGuessesBy` test with a tie.
- Owner sees a difference: no
- Size: small
