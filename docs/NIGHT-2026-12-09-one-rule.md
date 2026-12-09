# Night sheet 2026-12-09: one rule for every size (game scenes, round 10)

Branch `feat/game-scenes`, draft PR #69. Owner decisions O214 N1 to N8 with the K155 addendum, and
O215 (the how-to-check sheet, added during the night). Round 10's commits start at `d9fda68`; the
branch also holds rounds 7 to 9, so the lines below compare it with master as a whole.

## What was done

| Item  | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Commits                            |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| N1–N3 | One composition at 1280 x 720 for every screen, zoomed as a whole (`@smg/ui` screenScale: CSS zoom on `#root`, the smaller of width / 1280 and height / 720, floor 0.6, cap 1 for the composition's inner fit); the only switch is desktop (900 px wide or more, landscape) or phone; every other size rule removed (list below). The chat strip is outside the zoom. K155: the kit's own strip height from 760 px of height, `--sk-dock-low-height: 100px` below it, no override above.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | d9fda68, 1b99d23                   |
| N4    | A name wraps, never "…"; seat names hold "Preview_Host" at the 14 px floor. Tonight also: in the placings and standings a long name keeps its longest word whole, and its Discord steps and "(you)" go under it, never one letter a line (seen on the exploded Bomb result at 1280 x 720).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | bd22e5e, 7d50b19                   |
| N5    | Guess, Safecracker, Bomb and Target results as the game's room (`RoomResult`): the stage with the podium and the object (the LED number, the safe with the open door and the code, the bomb defused or exploded, the board), the placings and "Closest to winning" as plain lists, the next-round panel at the right, the team result without bullets and a gap before the standings.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 4bfd87a, 7d50b19                   |
| N6    | "Before the round" without white boxes: the explanation as plain text in the room's ink on its ground, the teams as groups on the floor with a small caption.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 7c72eb3                            |
| N7    | `smg status` recorded in OPEN; Target's phone result board takes the height under the podium (its own phone rule `aspect-ratio: 1`, which made it as wide as the card and drew it over the placings, removed); the merge and PR #67 at the end.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | dc09020, c360617                   |
| N8    | The admin pages and the match summary frameless (`@smg/ui/frameless.css` in both apps; a modal dialog keeps its surface). The local preview now builds and serves the admin app under `/admin/` as the image does, so the owner can look at it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 7d983f2, 5998697, f2cec98, 8709939 |
| Sweep | `e2e/sweepLooks.ts`: the edges at switches that no longer exist (640, 480, 390 x 640, 844 x 480, 1599 x 950, 1600 x 949) removed, and the two from the object-whole floor; left: 899 x 700, 900 x 901, 1280 x 759.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 070637b                            |
| O215  | `docs/HOW-TO-CHECK.md`; CLAUDE.md links it and has the standing rule; its dead `OPERATIONS.md` reference now points to the sheet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 205437b                            |
| Deps  | Renovate #68's one new entry by hand: pnpm 12.27.0. The rest of its commit is older than this branch (kit v0.53.0 against v0.57.1, and so on) and was not taken. #12, #60 and #47 not taken, as asked. `pnpm audit --audit-level high`: no high finding (1 low, 4 moderate).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 5632b1b                            |
| Fixes | What CI and the sweep found under the zoom, in two rounds: the text tokens and floors on `html` (the probe read them unzoomed on `#root`); Mind Games' flight landings and Guess's "Just in" floor measured in the page's pixels; the result room's fixed parts (the head, the podium, the object, the placings, "Closest to winning"), its first part without a box of its own on a desktop, its phone fit against the area that scrolls; the scrolling boxes focusable (axe); the 44 px target kept under a fit below 1; Target's phone result (only the board gives way) and its ranking's own phone rule (T394); the Bomb result never wider than its stage; the lobby's welcome box one track wide; "Log (N)" never pulled into its line; from the pictures, the result tables' number columns in the table's own text size (em), as "Guesses" ran into "Points" at 1024 x 600. Tests: the chat's place under the waiting area, the sideways check, the flights' card frame and the result's first part measured as the page draws them. | c0b9e2c, 3097784                   |
| Docs  | Specs 02 §2, §9, §12, §12.1; 02b, 02c, 02d (§9, §11), 02e; 04 §4.6; OPEN; BACKLOG.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | dc09020                            |

## Scale per screen type at each sweep size

Measured on the preview at `3097784` (Guess The Number, Quick Test, 6 bots; `logs/r10-scales.mjs`). "Zoom" is
the whole page's (`--screen-zoom`); "fit" is the kit's `useFitScale` inside a screen where one is
used (round: the scene's object; result: the result's box). No size had a page scroll.

| Size                        | Start  | Lobby  | Round (zoom / fit) | Result (zoom / fit) |
| --------------------------- | ------ | ------ | ------------------ | ------------------- |
| 1920 x 950                  | 1.3193 | 1.3193 | 1.3193 / 0.868     | 1.3193 / 0.6        |
| 1280 x 720                  | 1      | 1      | 1 / 0.973          | 1 / 0.6             |
| 1024 x 600                  | 0.8    | 0.8    | 0.8 / 0.914        | 0.8 / 1             |
| 1280 x 759                  | 1      | 1      | 1 / 1              | 1 / 1               |
| 900 x 901 (portrait: phone) | 1      | 1      | 1 / 1              | 1 / 0.6             |
| 899 x 700 (phone)           | 1      | 1      | 1 / 0.6            | 1 / 0.6             |
| 390 x 844 (phone)           | 1      | 1      | 1 / 0.6            | 1 / 0.6             |
| 320 x 568 (phone)           | 1      | 1      | 1 / 0.6            | 1 / 0.6             |

The phone is never zoomed (N1: the switch). The result's fit follows what its fixed parts hold:
the bots' guesses differ from run to run, and with all ten rows of "Closest to winning" the
desktop result stands at the floor (1920 x 950, 1280 x 720); with fewer it needs no fit (1024 x 600,
1280 x 759). A phone's list result fits the area that scrolls around it (the head, the stage, the
placings and "Closest to winning" in one screen at the floor, journey 28). See question 1.

## Removed size rules, the remaining queries, the K155 findings, lines per file

Generated on the tip by `logs/r10-sheetdata.mjs` from the lists taken before the work
(`logs/r10-media-before.txt`, `logs/r10-media-games.txt`). The remaining queries are all at the
kit's values (desktop or phone: 900 px and landscape; the low strip: under 760 px of height) or
preference queries (motion, hover, forced colours). None is a finding. The one media query read in
code, `PHONE` in `apps/web/src/useMediaQuery.ts:17`, is the kit's phone switch.

K155 findings, game-own size rules that remain: no media or container query. The fixed px and rem
sizes listed below are measures inside the 1280 x 720 composition (the safe 9.5rem, the bomb
21 x 10rem, the board result's 28rem and 23rem, the seat name 8.25rem, and so on). The zoom scales
them, and none switches by window. The window and box measures in code are the zoom itself
(`screenScale.ts`), the kit-style fits (`useFit`, `useComposition`), the chat sheet's place under
its button (`RoundChat.tsx:32`) and `useSceneView`'s desktop test (the kit's switch).

### Removed or rewritten size rules (before, file:line at the branch's start of round 10)

| Before (file:line)                           | Condition                                                                          | Now                                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| apps/web/src/boards/boards.css:27            | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/lobby/lobby.css:99              | `fits (min-width: 56rem)`                                                          | removed                                                                       |
| apps/web/src/match/docked.css:164            | `(min-width: 900px) and (orientation: landscape) and (max-height: 759px)`          | removed                                                                       |
| apps/web/src/match/docked.css:220            | `(max-height: 640px)`                                                              | removed                                                                       |
| apps/web/src/match/match.css:105             | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/match.css:128             | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/match.css:176             | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/matchWaiting.css:77       | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/matchWaiting.css:112      | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/summary.css:29            | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/summary.css:117           | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/match/waiting.css:73            | `fits (min-width: 56rem)`                                                          | removed                                                                       |
| apps/web/src/round/closest.css:50            | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/closest.css:72            | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/focus.css:34              | `(max-width: 640px)`                                                               | removed                                                                       |
| apps/web/src/round/largeText.css:46          | `(max-width: 16rem)`                                                               | removed                                                                       |
| apps/web/src/round/largeText.css:63          | `live ((max-width: 25rem) and (min-width: 401px)) or`                              | removed                                                                       |
| apps/web/src/round/largeText.css:74          | `live (max-width: 62rem) and (min-width: 801px)`                                   | removed                                                                       |
| apps/web/src/round/largeText.css:100         | `live ((max-height: 30rem) and (min-height: 481px)) or`                            | removed                                                                       |
| apps/web/src/round/largeText.css:179         | `(max-width: 16rem)`                                                               | removed                                                                       |
| apps/web/src/round/largeTextResult.css:22    | `result-page (max-width: 16rem) or ((max-width: 21rem) and (min-width: 340px)) or` | removed                                                                       |
| apps/web/src/round/largeTextResult.css:131   | `(max-width: 21rem) and (min-width: 340px)`                                        | removed                                                                       |
| apps/web/src/round/largeTextResult.css:149   | `(orientation: landscape) and (max-width: 899px)`                                  | removed                                                                       |
| apps/web/src/round/largeTextResult.css:150   | `(max-width: 28rem)`                                                               | removed                                                                       |
| apps/web/src/round/largeTextResult.css:160   | `result-page (max-width: 28rem)`                                                   | removed                                                                       |
| apps/web/src/round/largeTextResult.css:180   | `(max-width: 16rem)`                                                               | removed                                                                       |
| apps/web/src/round/largeTextResult.css:194   | `result-page (max-width: 62rem) and (min-width: 801px)`                            | removed                                                                       |
| apps/web/src/round/largeTextResult.css:212   | `(max-width: 16rem)`                                                               | removed                                                                       |
| apps/web/src/round/largeTextResult.css:242   | `result-page (max-width: 56rem)`                                                   | removed                                                                       |
| apps/web/src/round/players.css:134           | `(max-width: 899px) and (max-height: 480px)`                                       | removed                                                                       |
| apps/web/src/round/result.css:50             | `(max-width: 899px) and (max-height: 499px)`                                       | removed                                                                       |
| apps/web/src/round/result.css:112            | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/result.css:197            | `(max-width: 480px)`                                                               | removed                                                                       |
| apps/web/src/round/resultBoard.css:15        | `sk-result (width > 42rem)`                                                        | removed                                                                       |
| apps/web/src/round/resultBoard.css:16        | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/resultClosest.css:71      | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/resultClosest.css:83      | `sk-result (width > 42rem)`                                                        | removed                                                                       |
| apps/web/src/round/resultClosest.css:84      | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/resultOwn.css:198         | `(min-width: 900px) and (orientation: landscape) and (max-height: 759px)`          | removed                                                                       |
| apps/web/src/round/resultOwn.css:220         | `(min-width: 900px) and (orientation: landscape) and (max-height: 640px)`          | removed                                                                       |
| apps/web/src/round/resultStage.css:52        | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/roundChat.css:43          | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/roundDock.css:120         | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/roundLog.css:281          | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| apps/web/src/round/roundScene.css:56         | `(max-height: 680px)`                                                              | removed                                                                       |
| apps/web/src/round/roundScene.css:136        | `(max-height: 760px)`                                                              | removed                                                                       |
| apps/web/src/round/roundScene.css:174        | `(max-height: 700px)`                                                              | removed                                                                       |
| apps/web/src/round/roundSpecials.css:131     | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| packages/ui/src/scene/podium.css:82          | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| packages/ui/src/scene/scene.css:58           | `(max-height: 760px)`                                                              | removed                                                                       |
| packages/ui/src/scene/sceneFrame.css:185     | `smg-scene-box (max-width: 48rem)`                                                 | removed                                                                       |
| packages/ui/src/scene/sceneFrame.css:211     | `(min-width: 900px) and (orientation: landscape) and (max-height: 800px)`          | removed                                                                       |
| packages/ui/src/scene/sceneFrame.css:216     | `smg-scene-box (max-width: 48rem)`                                                 | removed                                                                       |
| games/bomb-defusal/web/bd.css:203            | `(max-width: 760px)`                                                               | removed                                                                       |
| games/bomb-defusal/web/bd.css:210            | `(max-width: 22rem)`                                                               | removed                                                                       |
| games/bomb-defusal/web/bd.css:261            | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| games/bomb-defusal/web/bd.css:283            | `bd-slot (max-width: 6rem)`                                                        | removed                                                                       |
| games/bomb-defusal/web/bunker.css:108        | `(min-width: 900px) and (orientation: landscape) and (max-height: 640px)`          | removed                                                                       |
| games/bomb-defusal/web/bunker.css:135        | `(max-width: 899px), (orientation: portrait), (max-height: 640px)`                 | removed                                                                       |
| games/bomb-defusal/web/bunker.css:136        | `bd-stage (max-width: 34rem)`                                                      | removed                                                                       |
| games/bomb-defusal/web/result.css:30         | `(min-width: 900px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| games/guess-the-number/web/gtn.css:132       | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| games/guess-the-number/web/studioFit.css:47  | `(min-width: 900px) and (orientation: landscape) and (max-height: 800px)`          | removed                                                                       |
| games/guess-the-number/web/studioFit.css:69  | `smg-scene-box (max-width: 48rem)`                                                 | removed                                                                       |
| games/guess-the-number/web/studioFit.css:127 | `(min-width: 900px) and (orientation: landscape) and (max-height: 680px)`          | removed                                                                       |
| games/guess-the-number/web/studioFit.css:128 | `smg-scene-box (min-width: 48rem)`                                                 | removed                                                                       |
| games/mind-games/web/result.css:180          | `(min-width: 900px) and (orientation: landscape) and (max-height: 759px)`          | removed                                                                       |
| games/mind-games/web/result.css:258          | `result-page (max-width: 62rem) and (min-width: 801px)`                            | removed                                                                       |
| games/mind-games/web/result.css:270          | `result-page (max-width: 16rem) or ((max-width: 50rem) and (min-width: 801px))`    | removed                                                                       |
| games/mind-games/web/resultScene.css:92      | `(min-width: 900px) and (orientation: landscape) and (max-height: 800px)`          | removed                                                                       |
| games/mind-games/web/resultScene.css:108     | `(min-width: 900px) and (orientation: landscape) and (max-height: 640px)`          | removed                                                                       |
| games/mind-games/web/winners.css:92          | `(min-width: 900px) and (orientation: landscape) and (max-height: 800px)`          | removed                                                                       |
| games/safecracker/web/sc.css:197             | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| games/safecracker/web/vault.css:211          | `(min-width: 900px) and (orientation: landscape) and (max-height: 640px)`          | removed                                                                       |
| games/safecracker/web/vault.css:212          | `smg-scene-box (max-width: 48rem)`                                                 | removed                                                                       |
| games/seasonal-target/web/fallen.css:64      | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| games/seasonal-target/web/hint.css:18        | `(max-height: 399px)`                                                              | removed                                                                       |
| games/seasonal-target/web/room.css:105       | `(max-height: 399px)`                                                              | removed                                                                       |
| games/seasonal-target/web/room.css:142       | `st-wall (min-aspect-ratio: 5 / 4)`                                                | removed                                                                       |
| games/seasonal-target/web/st.css:68          | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |
| games/seasonal-target/web/st.css:183         | `(max-width: 899px)`                                                               | rewritten to the kit's switch (900 px and landscape, or under it or portrait) |

### Remaining @media and @container conditions (git grep on the tip)

| File:line                                   | Condition                                         | Kind                  |
| ------------------------------------------- | ------------------------------------------------- | --------------------- |
| apps/web/src/boards/boards.css:27           | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/chat/chat.css:140              | `(max-height: 759px)`                             | kit: low strip        |
| apps/web/src/lobby/lobby.css:108            | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/match/docked.css:74            | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/match/docked.css:137           | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/match/docked.css:144           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/match/match.css:105            | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/match/match.css:128            | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/match/match.css:176            | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/match/matchWaiting.css:77      | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/match/matchWaiting.css:112     | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/match/nextRound.css:79         | `(prefers-reduced-motion: reduce)`                | preference            |
| apps/web/src/match/summary.css:29           | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/match/summary.css:118          | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/match/waiting.css:68           | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/closest.css:50           | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/closest.css:72           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/cooldownRing.css:43      | `(prefers-reduced-motion: reduce)`                | preference            |
| apps/web/src/round/focus.css:34             | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/focus.css:124            | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/result.css:62            | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/result.css:161           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/resultBoard.css:15       | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/resultClosest.css:70     | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/resultClosest.css:79     | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/resultLines.css:20       | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/resultLines.css:67       | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/resultOwn.css:198        | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/resultOwnPhone.css:14    | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/resultStage.css:26       | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/roomResult.css:139       | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/round/roomResult.css:263       | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/roundChat.css:43         | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/roundDock.css:120        | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/roundLog.css:282         | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/round/roundSpecials.css:43     | `(prefers-reduced-motion: reduce)`                | preference            |
| apps/web/src/round/roundSpecials.css:131    | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| apps/web/src/shell/pageFits.css:56          | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| apps/web/src/shell/shell.css:18             | `(hover: hover) and (pointer: fine)`              | preference            |
| games/bomb-defusal/web/bd.css:104           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/bomb-defusal/web/bd.css:237           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/bomb-defusal/web/bd.css:259           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/bomb-defusal/web/bombArt.css:189      | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/bomb-defusal/web/bombMotion.css:13    | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/bomb-defusal/web/bunker.css:110       | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/bomb-defusal/web/bunker.css:128       | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/bomb-defusal/web/bunkerRank.css:107   | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/bomb-defusal/web/explosion.css:75     | `(prefers-reduced-motion: reduce)`                | preference            |
| games/bomb-defusal/web/result.css:87        | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/bomb-defusal/web/result.css:115       | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/guess-the-number/web/gtn.css:131      | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/guess-the-number/web/studio.css:233   | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/guess-the-number/web/studio.css:253   | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/guess-the-number/web/studioFit.css:44 | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/mind-games/web/flights.css:280        | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/mind-games/web/mind.css:101           | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/mind-games/web/prefs.css:88           | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/mind-games/web/result.css:181         | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/mind-games/web/resultScene.css:32     | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/mind-games/web/resultScene.css:92     | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/mind-games/web/resultScene.css:108    | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/mind-games/web/winners.css:92         | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/mind-games/web/winners.css:107        | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/safecracker/web/sc.css:197            | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/safecracker/web/vault.css:211         | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/safecracker/web/vault.css:231         | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/safecracker/web/vaultParts.css:192    | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/seasonal-target/web/boardFx.css:35    | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/seasonal-target/web/fallen.css:64     | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/seasonal-target/web/room.css:129      | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/seasonal-target/web/room.css:151      | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| games/seasonal-target/web/room.css:223      | `(prefers-reduced-motion: no-preference)`         | preference            |
| games/seasonal-target/web/st.css:30         | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| games/seasonal-target/web/st.css:175        | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| packages/ui/src/frameless.css:32            | `(hover: hover) and (pointer: fine)`              | preference            |
| packages/ui/src/frameless.css:43            | `(forced-colors: active)`                         | preference            |
| packages/ui/src/scene/figure.css:99         | `(prefers-reduced-motion: reduce)`                | preference            |
| packages/ui/src/scene/podium.css:82         | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| packages/ui/src/scene/scene.css:58          | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| packages/ui/src/scene/sceneFrame.css:158    | `(min-width: 900px) and (orientation: landscape)` | kit: desktop or phone |
| packages/ui/src/scene/sceneFrame.css:211    | `(max-width: 899px), (orientation: portrait)`     | kit: desktop or phone |
| packages/ui/src/scene/sceneFrame.css:225    | `(prefers-reduced-motion: no-preference)`         | preference            |
| packages/ui/src/scene/seats.css:176         | `(prefers-reduced-motion: reduce)`                | preference            |

### K155 findings: fixed px or rem sizes in the games', rooms' and results' style sheets (139)

Borders and hairlines of 0 to 2 px are left out. Each is a size inside the 1280 x 720 composition, scaled with it by the screen zoom; none switches by window.

```
apps/web/src/match/docked.css:74:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/match/docked.css:137:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/match/docked.css:144:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/match/match.css:105:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/match/match.css:123: min-height: 12rem;
apps/web/src/match/match.css:128:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/match/match.css:162: min-width: 3rem;
apps/web/src/match/match.css:176:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/match/matchWaiting.css:56: width: 0.6rem;
apps/web/src/match/matchWaiting.css:57: height: 0.6rem;
apps/web/src/match/matchWaiting.css:77:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/match/matchWaiting.css:80: height: 20rem;
apps/web/src/match/matchWaiting.css:112:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/match/nextRound.css:66: height: 6px;
apps/web/src/match/summary.css:29:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/match/summary.css:118:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/match/waiting.css:68:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/closest.css:50:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/closest.css:72:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/closest.css:85: min-width: 1.25rem;
apps/web/src/round/cooldownRing.css:17: width: 52px;
apps/web/src/round/cooldownRing.css:18: height: 52px;
apps/web/src/round/focus.css:34:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/focus.css:50: min-height: 36px;
apps/web/src/round/focus.css:54: width: 1.6rem;
apps/web/src/round/focus.css:55: height: 1.6rem;
apps/web/src/round/focus.css:124:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/result.css:62:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/result.css:64: width: 3.5rem;
apps/web/src/round/result.css:68: width: 4.5rem;
apps/web/src/round/result.css:136: width: 1rem;
apps/web/src/round/result.css:161:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/result.css:167: width: 3.25rem;
apps/web/src/round/result.css:171: width: 2rem;
apps/web/src/round/result.css:175: width: 4.25rem;
apps/web/src/round/result.css:180: width: 2.25rem;
apps/web/src/round/result.css:184: width: 3rem;
apps/web/src/round/result.css:193: width: 3.25rem;
apps/web/src/round/resultBoard.css:15:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/resultBoard.css:26: width: 4.75rem;
apps/web/src/round/resultBoard.css:31: width: 4rem;
apps/web/src/round/resultClosest.css:70:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/resultClosest.css:79:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/resultLines.css:20:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/resultLines.css:57: max-height: 16rem;
apps/web/src/round/resultLines.css:67:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/resultOwn.css:151: width: 22px;
apps/web/src/round/resultOwn.css:165: width: 44px;
apps/web/src/round/resultOwn.css:172: width: 36px;
apps/web/src/round/resultOwn.css:198:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/resultOwnPhone.css:14:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/resultOwnPhone.css:58: width: 30px;
apps/web/src/round/resultOwnPhone.css:62: width: 26px;
apps/web/src/round/resultStage.css:26:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/roomResult.css:139:@media (min-width: 900px) and (orientation: landscape) {
apps/web/src/round/roomResult.css:237: height: 28rem;
apps/web/src/round/roomResult.css:263:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/roundChat.css:43:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/roundDock.css:120:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/roundLog.css:37: min-height: 2rem;
apps/web/src/round/roundLog.css:127: min-height: 24px;
apps/web/src/round/roundLog.css:149: min-width: 2.5rem;
apps/web/src/round/roundLog.css:247: width: 1.4rem;
apps/web/src/round/roundLog.css:248: height: 1.4rem;
apps/web/src/round/roundLog.css:255: width: 0.7rem;
apps/web/src/round/roundLog.css:256: height: 0.7rem;
apps/web/src/round/roundLog.css:282:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/roundLog.css:288: min-width: 2rem;
apps/web/src/round/roundMarks.css:23: width: 0.6rem;
apps/web/src/round/roundMarks.css:24: height: 0.6rem;
apps/web/src/round/roundMarks.css:50: width: 0.85rem;
apps/web/src/round/roundMarks.css:51: height: 0.85rem;
apps/web/src/round/roundSpecials.css:58: width: 1.15rem;
apps/web/src/round/roundSpecials.css:59: height: 1.15rem;
apps/web/src/round/roundSpecials.css:117: width: 2rem;
apps/web/src/round/roundSpecials.css:118: height: 2rem;
apps/web/src/round/roundSpecials.css:131:@media (max-width: 899px), (orientation: portrait) {
apps/web/src/round/roundSpecials.css:139: width: 1.75rem;
apps/web/src/round/roundSpecials.css:140: height: 1.75rem;
games/bomb-defusal/web/bd.css:104:@media (max-width: 899px), (orientation: portrait) {
games/bomb-defusal/web/bd.css:237:@media (max-width: 899px), (orientation: portrait) {
games/bomb-defusal/web/bd.css:259:@media (max-width: 899px), (orientation: portrait) {
games/bomb-defusal/web/bombArt.css:189:@media (max-width: 899px), (orientation: portrait) {
games/bomb-defusal/web/bunker.css:110:@media (max-width: 899px), (orientation: portrait) {
games/bomb-defusal/web/bunker.css:128:@media (max-width: 899px), (orientation: portrait) {
games/bomb-defusal/web/bunkerRank.css:107:@media (min-width: 900px) and (orientation: landscape) {
games/bomb-defusal/web/result.css:39: width: 21rem;
games/bomb-defusal/web/result.css:41: height: 10rem;
games/bomb-defusal/web/result.css:115:@media (min-width: 900px) and (orientation: landscape) {
games/guess-the-number/web/gtn.css:131:@media (max-width: 899px), (orientation: portrait) {
games/guess-the-number/web/stage.css:28: width: 4.5rem;
games/guess-the-number/web/studio.css:233:@media (max-width: 899px), (orientation: portrait) {
games/guess-the-number/web/studioFit.css:44:@media (max-width: 899px), (orientation: portrait) {
games/mind-games/web/cardText.css:68: width: 22px;
games/mind-games/web/cardText.css:69: height: 22px;
games/mind-games/web/cardText.css:108: width: 32px;
games/mind-games/web/cardText.css:133: min-height: 2.6rem;
games/mind-games/web/flights.css:280:@media (max-width: 899px), (orientation: portrait) {
games/mind-games/web/mind.css:140: min-height: 72px;
games/mind-games/web/prefs.css:74: width: 170px;
games/mind-games/web/prefs.css:88:@media (max-width: 899px), (orientation: portrait) {
games/mind-games/web/result.css:114: font-size: 16px;
games/mind-games/web/result.css:181:@media (max-width: 899px), (orientation: portrait) {
games/mind-games/web/resultScene.css:32:@media (min-width: 900px) and (orientation: landscape) {
games/mind-games/web/resultScene.css:92:@media (min-width: 900px) and (orientation: landscape) {
games/mind-games/web/resultScene.css:108:@media (max-width: 899px), (orientation: portrait) {
games/mind-games/web/table.css:255: min-height: 5.2rem;
games/mind-games/web/winners.css:74: max-height: 18rem;
games/mind-games/web/winners.css:92:@media (min-width: 900px) and (orientation: landscape) {
games/mind-games/web/winners.css:107:@media (max-width: 899px), (orientation: portrait) {
games/safecracker/web/safe.css:23: width: 9.5rem;
games/safecracker/web/safe.css:57: width: 1.75rem;
games/safecracker/web/sc.css:197:@media (max-width: 899px), (orientation: portrait) {
games/safecracker/web/vault.css:211:@media (max-width: 899px), (orientation: portrait) {
games/seasonal-target/web/boardFx.css:58: width: 3px;
games/seasonal-target/web/fallen.css:64:@media (max-width: 899px), (orientation: portrait) {
games/seasonal-target/web/room.css:129:@media (min-width: 900px) and (orientation: landscape) {
games/seasonal-target/web/room.css:151:@media (max-width: 899px), (orientation: portrait) {
games/seasonal-target/web/st.css:30:@media (min-width: 900px) and (orientation: landscape) {
games/seasonal-target/web/st.css:175:@media (max-width: 899px), (orientation: portrait) {
packages/ui/src/scene/podium.css:23: width: 5.5rem;
packages/ui/src/scene/podium.css:32: width: 2.75rem;
packages/ui/src/scene/podium.css:36: width: 3.25rem;
packages/ui/src/scene/podium.css:63: height: 2.5rem;
packages/ui/src/scene/podium.css:67: height: 1.75rem;
packages/ui/src/scene/podium.css:71: height: 1.25rem;
packages/ui/src/scene/podium.css:82:@media (max-width: 899px), (orientation: portrait) {
packages/ui/src/scene/podium.css:84: width: 4.5rem;
packages/ui/src/scene/podium.css:89: width: 2rem;
packages/ui/src/scene/podium.css:93: width: 2.25rem;
packages/ui/src/scene/podium.css:97: height: 1.6rem;
packages/ui/src/scene/podium.css:101: height: 1.2rem;
packages/ui/src/scene/podium.css:105: height: 0.9rem;
packages/ui/src/scene/room.css:76: min-width: 4.5rem;
packages/ui/src/scene/room.css:77: max-width: 9rem;
packages/ui/src/scene/room.css:86: width: 2.5rem;
packages/ui/src/scene/scene.css:58:@media (min-width: 900px) and (orientation: landscape) {
packages/ui/src/scene/sceneFrame.css:158:@media (min-width: 900px) and (orientation: landscape) {
packages/ui/src/scene/sceneFrame.css:211:@media (max-width: 899px), (orientation: portrait) {
```

### K155 findings: window and box measures in code (17)

```
apps/web/src/round/RoundChat.tsx:32: const below = (window.innerHeight - button.getBoundingClientRect().top) / zoom + gap;
apps/web/src/round/fakes.ts:153: Object.assign(window, { innerWidth: width, innerHeight: height });
apps/web/src/round/useComposition.ts:59: const fw = frame.clientWidth - px(box.paddingLeft) - px(box.paddingRight);
apps/web/src/round/useComposition.ts:60: const fh = frame.clientHeight - px(box.paddingTop) - px(box.paddingBottom);
apps/web/src/round/useFit.ts:25: const bottom = b.top + box.clientHeight * zoom + 0.5;
apps/web/src/round/useFit.ts:26: const right = b.left + box.clientWidth * zoom + 0.5;
apps/web/src/round/useFit.ts:37: box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1;
apps/web/src/round/useFit.ts:70: setSize(`${String(box.clientWidth)}x${String(box.clientHeight)}@${font}`);
apps/web/src/useMediaQuery.ts:6: * Responsibility: read a media query once and follow its `change` events; without matchMedia
apps/web/src/useMediaQuery.ts:20: typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
apps/web/src/useMediaQuery.ts:25: if (typeof window.matchMedia !== 'function') return undefined;
apps/web/src/useMediaQuery.ts:26: const media = window.matchMedia(query);
packages/ui/src/scene/FigureGroups.tsx:74: typeof window.matchMedia !== 'function' ||
packages/ui/src/scene/FigureGroups.tsx:75: window.matchMedia('(prefers-reduced-motion: reduce)').matches;
packages/ui/src/scene/useSceneView.ts:26: return { picture: isDesktop(window.innerWidth, window.innerHeight) };
packages/ui/src/screenScale.ts:58: const { innerWidth: width, innerHeight: height } = win;
packages/ui/src/useFit.ts:21: const limit = list.clientHeight;
```

### Lines per file (feat/game-scenes against the merge base 0628d58 with master)

| File                                                  | Before | After |
| ----------------------------------------------------- | -----: | ----: |
| .claude/hooks/command-guard.mjs                       |    300 |   368 |
| .github/actions/setup/action.yml                      |     21 |    21 |
| .github/workflows/ci.yml                              |    249 |   290 |
| .github/workflows/knip.yml                            |      - |    46 |
| .github/workflows/release.yml                         |     88 |    88 |
| .github/workflows/sweep.yml                           |     91 |    91 |
| CLAUDE.md                                             |    127 |   163 |
| Dockerfile                                            |     74 |    74 |
| apps/admin/package.json                               |     29 |    29 |
| apps/admin/src/abuse/AbusePage.tsx                    |    123 |   123 |
| apps/admin/src/admin.css                              |    154 |   154 |
| apps/admin/src/main.tsx                               |     33 |    42 |
| apps/admin/src/seasons/SeasonsPage.tsx                |    137 |   140 |
| apps/server/package.json                              |     46 |    46 |
| apps/server/src/auth/accountExport.test.ts            |    102 |   104 |
| apps/server/src/auth/accountExport.ts                 |    200 |   202 |
| apps/server/src/auth/websiteAccounts.ts               |    126 |   138 |
| apps/server/src/config/env.ts                         |    200 |   202 |
| apps/server/src/db/migrations/0024_account_figure.sql |      - |    11 |
| apps/server/src/http/routes/matchDetails.ts           |      - |   123 |
| apps/server/src/http/routes/matches.ts                |    300 |   207 |
| apps/server/src/http/routes/rounds.ts                 |    237 |   240 |
| apps/server/src/http/routes/websiteSignIn.ts          |    126 |   128 |
| apps/server/src/integration/webhookDelivery.ts        |    150 |   150 |
| apps/server/src/league/boards.ts                      |    212 |   260 |
| apps/server/src/league/openingStandings.test.ts       |      - |    36 |
| apps/server/src/league/standingsTies.test.ts          |      - |    50 |
| apps/server/src/match/playerFigures.ts                |      - |    43 |
| apps/server/src/match/playerSteps.ts                  |     37 |    37 |
| apps/server/src/match/publicIds.ts                    |     90 |    90 |
| apps/server/test/rounds.integration.test.ts           |    258 |   260 |
| apps/server/test/specials.integration.test.ts         |    280 |   284 |
| apps/server/test/websiteHelpers.ts                    |    124 |   131 |
| apps/server/test/websiteSecurity.integration.test.ts  |    266 |   300 |
| apps/server/test/websiteSignIn.integration.test.ts    |    224 |   269 |
| apps/server/tools/previewWebsite.ts                   |    165 |   171 |
| apps/web/buildBadge.ts                                |      - |    61 |
| apps/web/package.json                                 |     32 |    32 |
| apps/web/src/boards/boards.css                        |    113 |   113 |
| apps/web/src/chat/chat.css                            |    157 |   158 |
| apps/web/src/lobby/lobby.css                          |    116 |   125 |
| apps/web/src/main.tsx                                 |     63 |    72 |
| apps/web/src/match/DockedMatch.tsx                    |     94 |    94 |
| apps/web/src/match/MatchPage.tsx                      |    237 |   259 |
| apps/web/src/match/NextRound.tsx                      |     53 |    55 |
| apps/web/src/match/ResultBar.tsx                      |     60 |    61 |
| apps/web/src/match/WaitingArea.tsx                    |    176 |   219 |
| apps/web/src/match/WaitingPage.tsx                    |     76 |    77 |
| apps/web/src/match/docked.css                         |    285 |   188 |
| apps/web/src/match/dockedResult.test.ts               |     69 |    55 |
| apps/web/src/match/match.css                          |    196 |   220 |
| apps/web/src/match/matchWaiting.css                   |    139 |   126 |
| apps/web/src/match/nextRound.css                      |      - |    83 |
| apps/web/src/match/summary.css                        |    121 |   122 |
| apps/web/src/match/waiting.css                        |     90 |   121 |
| apps/web/src/match/waiting.test.tsx                   |    169 |   200 |
| apps/web/src/round/FocusPanel.tsx                     |     71 |    74 |
| apps/web/src/round/FocusShell.tsx                     |    159 |   160 |
| apps/web/src/round/GuessLine.tsx                      |    255 |   253 |
| apps/web/src/round/InfoParts.tsx                      |    137 |   145 |
| apps/web/src/round/InputRow.tsx                       |    164 |   170 |
| apps/web/src/round/MatchStandings.tsx                 |     70 |    81 |
| apps/web/src/round/PlayerName.tsx                     |     56 |    61 |
| apps/web/src/round/ResultParts.tsx                    |    250 |   259 |
| apps/web/src/round/ResultPieces.tsx                   |      - |   126 |
| apps/web/src/round/ResultScreen.tsx                   |    232 |   134 |
| apps/web/src/round/ResultStage.tsx                    |      - |    84 |
| apps/web/src/round/RoomResult.tsx                     |      - |   124 |
| apps/web/src/round/RoundBody.tsx                      |    205 |   238 |
| apps/web/src/round/RoundChat.tsx                      |     69 |    74 |
| apps/web/src/round/RoundLog.tsx                       |    207 |   204 |
| apps/web/src/round/RoundScreen.tsx                    |    127 |   132 |
| apps/web/src/round/RoundSide.tsx                      |    203 |   204 |
| apps/web/src/round/RoundStandings.tsx                 |    118 |   114 |
| apps/web/src/round/SceneHead.tsx                      |      - |    45 |
| apps/web/src/round/closest.css                        |    106 |   105 |
| apps/web/src/round/columns.test.tsx                   |    153 |     - |
| apps/web/src/round/composition.css                    |      - |    68 |
| apps/web/src/round/composition.test.ts                |      - |    35 |
| apps/web/src/round/dock.test.tsx                      |    107 |   114 |
| apps/web/src/round/fakes.ts                           |     94 |   155 |
| apps/web/src/round/focus.css                          |    138 |   138 |
| apps/web/src/round/largeText.css                      |    200 |     - |
| apps/web/src/round/largeTextResult.css                |    223 |     - |
| apps/web/src/round/layout.test.tsx                    |    173 |   192 |
| apps/web/src/round/log.test.tsx                       |    228 |   218 |
| apps/web/src/round/longNames.test.tsx                 |    131 |   145 |
| apps/web/src/round/ownResult.test.tsx                 |    150 |   145 |
| apps/web/src/round/placings.test.tsx                  |    120 |   121 |
| apps/web/src/round/playerName.css                     |     46 |    37 |
| apps/web/src/round/players.css                        |    151 |   141 |
| apps/web/src/round/result.css                         |    221 |   230 |
| apps/web/src/round/resultBoard.css                    |     41 |    39 |
| apps/web/src/round/resultClosest.css                  |     90 |    89 |
| apps/web/src/round/resultLines.css                    |      - |    71 |
| apps/web/src/round/resultOwn.css                      |    293 |   216 |
| apps/web/src/round/resultOwnPhone.css                 |      - |    76 |
| apps/web/src/round/resultStage.css                    |      - |    47 |
| apps/web/src/round/roomResult.css                     |      - |   291 |
| apps/web/src/round/round.css                          |    209 |   188 |
| apps/web/src/round/round.test.tsx                     |    230 |   236 |
| apps/web/src/round/roundChat.css                      |     83 |    83 |
| apps/web/src/round/roundColumns.css                   |     41 |     - |
| apps/web/src/round/roundDock.css                      |    130 |   130 |
| apps/web/src/round/roundLog.css                       |    300 |   290 |
| apps/web/src/round/roundScene.css                     |      - |   142 |
| apps/web/src/round/roundSpecials.css                  |    162 |   162 |
| apps/web/src/round/roundSplit.css                     |     64 |   249 |
| apps/web/src/round/rows.test.tsx                      |    155 |   145 |
| apps/web/src/round/steps.test.tsx                     |    123 |   130 |
| apps/web/src/round/useComposition.ts                  |      - |   130 |
| apps/web/src/round/useFit.ts                          |     78 |    81 |
| apps/web/src/shell/BuildBadge.tsx                     |     42 |    80 |
| apps/web/src/shell/buildBadge.css                     |     31 |    38 |
| apps/web/src/shell/buildBadge.test.tsx                |     36 |    56 |
| apps/web/src/shell/pageFits.css                       |     63 |    60 |
| apps/web/src/shell/shell.css                          |     64 |    65 |
| apps/web/src/useMediaQuery.ts                         |     34 |    38 |
| apps/web/tsconfig.json                                |     18 |    18 |
| apps/web/vite.config.ts                               |    128 |   104 |
| docs/BACKLOG.md                                       |    301 |   319 |
| docs/DECISIONS.md                                     |    729 |   749 |
| docs/HOW-TO-CHECK.md                                  |      - |   354 |
| docs/NIGHT-2026-12-06-mind-games-table.md             |      - |   117 |
| docs/NIGHT-2026-12-07-mind-games-scene.md             |      - |   382 |
| docs/NIGHT-2026-12-07b-scenes.md                      |      - |  2165 |
| docs/NIGHT-2026-12-08-every-screen.md                 |      - |   535 |
| docs/NIGHT-2026-12-09-one-rule.md                     |      - |   878 |
| docs/OPEN.md                                          |     46 |    57 |
| docs/PRIVACY-DATA.md                                  |     65 |    66 |
| docs/spec/02-game-guess-the-number.md                 |    307 |   337 |
| docs/spec/02b-game-safecracker.md                     |    151 |   161 |
| docs/spec/02c-game-bomb-defusal.md                    |    146 |   156 |
| docs/spec/02d-game-seasonal-target.md                 |    210 |   209 |
| docs/spec/02e-game-mind-games.md                      |    223 |   240 |
| docs/spec/04-software-architecture.md                 |    359 |   365 |
| docs/spec/05-security-threat-model.md                 |    198 |   198 |
| docs/spec/06-data-model-api-realtime.md               |    258 |   258 |
| docs/spec/07-integration.md                           |    198 |   203 |
| docs/spec/09-testing-strategy.md                      |    288 |   288 |
| docs/spec/10-repository-structure.md                  |    175 |   175 |
| e2e/bombDefusal.spec.ts                               |    107 |   142 |
| e2e/bombPicker.spec.ts                                |    109 |   116 |
| e2e/buildBadge.spec.ts                                |     97 |    98 |
| e2e/commandGuard.check.ts                             |    136 |   146 |
| e2e/contrast.ts                                       |    178 |   186 |
| e2e/fit.spec.ts                                       |    117 |   168 |
| e2e/flightChecks.ts                                   |    200 |   218 |
| e2e/flightProbe.ts                                    |    241 |   243 |
| e2e/focus.spec.ts                                     |    303 |   230 |
| e2e/focusPanels.ts                                    |      - |   112 |
| e2e/leafFall.spec.ts                                  |    182 |   191 |
| e2e/lobby.spec.ts                                     |    192 |   200 |
| e2e/mindGames.spec.ts                                 |    284 |   284 |
| e2e/mindGamesFlights.spec.ts                          |    113 |   117 |
| e2e/play.ts                                           |    263 |   279 |
| e2e/players.spec.ts                                   |    135 |   142 |
| e2e/range.spec.ts                                     |    142 |   146 |
| e2e/results.spec.ts                                   |    153 |   166 |
| e2e/rounds.spec.ts                                    |    153 |   169 |
| e2e/safecracker.spec.ts                               |     88 |    92 |
| e2e/seasons.spec.ts                                   |    218 |   218 |
| e2e/specials.spec.ts                                  |    144 |   146 |
| e2e/sweepLooks.ts                                     |     56 |   131 |
| e2e/sweepScreens.ts                                   |    294 |   256 |
| e2e/target.spec.ts                                    |    187 |   227 |
| e2e/targetTags.spec.ts                                |     97 |    97 |
| e2e/websiteStub.ts                                    |    183 |   188 |
| eslint.config.js                                      |    158 |   164 |
| games/bomb-defusal/package.json                       |     28 |    30 |
| games/bomb-defusal/src/views.ts                       |    114 |   128 |
| games/bomb-defusal/web/BombArt.tsx                    |      - |   143 |
| games/bomb-defusal/web/BombFacts.tsx                  |      - |    69 |
| games/bomb-defusal/web/BombSvg.tsx                    |      - |   232 |
| games/bomb-defusal/web/Bunker.tsx                     |      - |    81 |
| games/bomb-defusal/web/RankLine.tsx                   |      - |   110 |
| games/bomb-defusal/web/ResultPanel.tsx                |     75 |   105 |
| games/bomb-defusal/web/WireChip.tsx                   |     80 |    80 |
| games/bomb-defusal/web/WireInput.tsx                  |    186 |   190 |
| games/bomb-defusal/web/bd.css                         |    274 |   268 |
| games/bomb-defusal/web/bombArt.css                    |      - |   228 |
| games/bomb-defusal/web/bombClock.ts                   |      - |    51 |
| games/bomb-defusal/web/bombGeometry.test.ts           |      - |   118 |
| games/bomb-defusal/web/bombGeometry.ts                |      - |   170 |
| games/bomb-defusal/web/bombMotion.css                 |      - |    85 |
| games/bomb-defusal/web/bombSvg.css                    |      - |   100 |
| games/bomb-defusal/web/bunker.css                     |      - |   149 |
| games/bomb-defusal/web/bunker.test.tsx                |      - |   188 |
| games/bomb-defusal/web/bunkerRank.css                 |      - |   130 |
| games/bomb-defusal/web/index.ts                       |     31 |    45 |
| games/bomb-defusal/web/input.test.tsx                 |    192 |   194 |
| games/bomb-defusal/web/panels.test.tsx                |    234 |   240 |
| games/bomb-defusal/web/panels.tsx                     |     91 |    80 |
| games/bomb-defusal/web/result.css                     |     77 |   162 |
| games/bomb-defusal/web/swatch.css                     |     39 |    40 |
| games/bomb-defusal/web/text.ts                        |    207 |   207 |
| games/guess-the-number/package.json                   |     30 |    30 |
| games/guess-the-number/src/golden.recorded.txt        |  13730 | 14621 |
| games/guess-the-number/src/index.ts                   |     21 |    25 |
| games/guess-the-number/src/views.test.ts              |    243 |   250 |
| games/guess-the-number/src/views.ts                   |    117 |   141 |
| games/guess-the-number/web/FallenNumbers.tsx          |     82 |    82 |
| games/guess-the-number/web/JustIn.tsx                 |      - |    76 |
| games/guess-the-number/web/LedPanel.tsx               |      - |    71 |
| games/guess-the-number/web/PlayerPanel.tsx            |    141 |   144 |
| games/guess-the-number/web/RangeBar.tsx               |     43 |    43 |
| games/guess-the-number/web/RankLine.tsx               |      - |    61 |
| games/guess-the-number/web/ResultPanel.tsx            |     53 |    60 |
| games/guess-the-number/web/SpectatorPanel.tsx         |     39 |    41 |
| games/guess-the-number/web/Stage.tsx                  |      - |    30 |
| games/guess-the-number/web/Studio.tsx                 |      - |   130 |
| games/guess-the-number/web/fallen.test.tsx            |    129 |   130 |
| games/guess-the-number/web/fixtures.ts                |     28 |    50 |
| games/guess-the-number/web/gtn.css                    |    224 |   203 |
| games/guess-the-number/web/index.ts                   |     25 |    32 |
| games/guess-the-number/web/panels.test.tsx            |    194 |   200 |
| games/guess-the-number/web/stage.css                  |      - |    44 |
| games/guess-the-number/web/studio.css                 |      - |   297 |
| games/guess-the-number/web/studio.test.tsx            |      - |   142 |
| games/guess-the-number/web/studioFit.css              |      - |    70 |
| games/guess-the-number/web/studioLists.css            |      - |   133 |
| games/guess-the-number/web/studioParts.tsx            |      - |    72 |
| games/guess-the-number/web/text.ts                    |    161 |   161 |
| games/guess-the-number/web/useRowsFloor.ts            |      - |    66 |
| games/mind-games/package.json                         |     30 |    31 |
| games/mind-games/src/choices.ts                       |     57 |    61 |
| games/mind-games/src/views.test.ts                    |     99 |   135 |
| games/mind-games/src/views.ts                         |    164 |   191 |
| games/mind-games/web/ChoiceButtons.tsx                |    164 |   197 |
| games/mind-games/web/FeedPanels.tsx                   |     87 |    84 |
| games/mind-games/web/FlightBand.test.tsx              |    167 |   168 |
| games/mind-games/web/FlightBand.tsx                   |    268 |   288 |
| games/mind-games/web/MindInput.tsx                    |    133 |   136 |
| games/mind-games/web/PrefsPanel.tsx                   |    134 |   140 |
| games/mind-games/web/ResultPanel.tsx                  |    145 |   145 |
| games/mind-games/web/Scene.tsx                        |      - |   107 |
| games/mind-games/web/Standings.tsx                    |      - |    55 |
| games/mind-games/web/Table.tsx                        |      - |    74 |
| games/mind-games/web/WinnersPanel.tsx                 |    199 |   102 |
| games/mind-games/web/bandLayout.ts                    |      - |   123 |
| games/mind-games/web/cardText.css                     |      - |   258 |
| games/mind-games/web/chipOrigins.test.ts              |      - |   109 |
| games/mind-games/web/chipOrigins.ts                   |      - |    89 |
| games/mind-games/web/flightTimes.ts                   |      - |    61 |
| games/mind-games/web/flights.css                      |    226 |   290 |
| games/mind-games/web/flights.test.ts                  |    238 |   230 |
| games/mind-games/web/flights.ts                       |    264 |   268 |
| games/mind-games/web/index.ts                         |     55 |    62 |
| games/mind-games/web/input.test.tsx                   |    115 |   118 |
| games/mind-games/web/look.css                         |      - |    32 |
| games/mind-games/web/mind.css                         |    300 |   224 |
| games/mind-games/web/panels.test.tsx                  |    132 |   132 |
| games/mind-games/web/phases.ts                        |     87 |    94 |
| games/mind-games/web/phoneScene.css                   |      - |    71 |
| games/mind-games/web/prefs.css                        |    100 |   107 |
| games/mind-games/web/result.css                       |    275 |   244 |
| games/mind-games/web/resultScene.css                  |      - |   113 |
| games/mind-games/web/seats.test.ts                    |      - |   141 |
| games/mind-games/web/seats.ts                         |      - |    86 |
| games/mind-games/web/standings.test.tsx               |      - |    42 |
| games/mind-games/web/table.css                        |      - |   256 |
| games/mind-games/web/useScene.ts                      |      - |    25 |
| games/mind-games/web/winners.css                      |    123 |   117 |
| games/mind-games/web/winners.test.tsx                 |    128 |    73 |
| games/registry/package.json                           |     30 |    30 |
| games/registry/web/index.ts                           |    113 |   137 |
| games/safecracker/package.json                        |     28 |    29 |
| games/safecracker/src/devBot.test.ts                  |    120 |   120 |
| games/safecracker/src/views.ts                        |     98 |   114 |
| games/safecracker/web/Board.tsx                       |    106 |    87 |
| games/safecracker/web/CodeInput.tsx                   |    209 |   225 |
| games/safecracker/web/Dial.tsx                        |      - |    71 |
| games/safecracker/web/RankLine.tsx                    |      - |   112 |
| games/safecracker/web/ResultPanel.tsx                 |     67 |    76 |
| games/safecracker/web/Vault.tsx                       |      - |   149 |
| games/safecracker/web/index.ts                        |     32 |    41 |
| games/safecracker/web/panels.test.tsx                 |    223 |   237 |
| games/safecracker/web/safe.css                        |      - |    77 |
| games/safecracker/web/sc.css                          |    259 |   212 |
| games/safecracker/web/text.ts                         |    172 |   172 |
| games/safecracker/web/typedDigit.ts                   |      - |    40 |
| games/safecracker/web/vault.css                       |      - |   270 |
| games/safecracker/web/vault.test.tsx                  |      - |   175 |
| games/safecracker/web/vaultParts.css                  |      - |   196 |
| games/seasonal-target/package.json                    |     32 |    32 |
| games/seasonal-target/src/devBot.test.ts              |     79 |    80 |
| games/seasonal-target/src/geometry.ts                 |    186 |   190 |
| games/seasonal-target/src/index.ts                    |     34 |    35 |
| games/seasonal-target/src/leafFall.test.ts            |    208 |   131 |
| games/seasonal-target/src/leafFall.ts                 |     69 |    54 |
| games/seasonal-target/src/rules.test.ts               |    223 |   224 |
| games/seasonal-target/src/rules.ts                    |     42 |    53 |
| games/seasonal-target/src/views.test.ts               |    201 |   259 |
| games/seasonal-target/src/views.ts                    |    187 |   255 |
| games/seasonal-target/web/BoardFx.tsx                 |      - |    88 |
| games/seasonal-target/web/FallenCells.tsx             |     80 |    80 |
| games/seasonal-target/web/GridLines.tsx               |      - |    74 |
| games/seasonal-target/web/HeatLegend.tsx              |     32 |    32 |
| games/seasonal-target/web/PlayerPanel.tsx             |     85 |    56 |
| games/seasonal-target/web/RankLine.tsx                |      - |    66 |
| games/seasonal-target/web/Room.tsx                    |      - |   101 |
| games/seasonal-target/web/SpectatorPanel.tsx          |     63 |    55 |
| games/seasonal-target/web/TargetInput.tsx             |    248 |   236 |
| games/seasonal-target/web/TileGrid.tsx                |    285 |   285 |
| games/seasonal-target/web/boardFx.css                 |      - |    80 |
| games/seasonal-target/web/fallen.css                  |     93 |    93 |
| games/seasonal-target/web/fixtures.tsx                |    114 |   117 |
| games/seasonal-target/web/heat.css                    |    184 |   190 |
| games/seasonal-target/web/heat.ts                     |    170 |   174 |
| games/seasonal-target/web/index.ts                    |     39 |    45 |
| games/seasonal-target/web/input.test.tsx              |    238 |   250 |
| games/seasonal-target/web/line.test.tsx               |     43 |    43 |
| games/seasonal-target/web/measure.ts                  |     78 |    89 |
| games/seasonal-target/web/owner.test.tsx              |    111 |   113 |
| games/seasonal-target/web/panels.test.tsx             |    278 |   261 |
| games/seasonal-target/web/players.ts                  |     25 |    25 |
| games/seasonal-target/web/room.css                    |      - |   237 |
| games/seasonal-target/web/room.test.tsx               |      - |   131 |
| games/seasonal-target/web/slot.ts                     |      - |    62 |
| games/seasonal-target/web/st.css                      |    191 |   206 |
| games/seasonal-target/web/tags.test.tsx               |    148 |   166 |
| games/seasonal-target/web/text.test.ts                |    169 |   171 |
| games/seasonal-target/web/text.ts                     |    154 |   180 |
| games/seasonal-target/web/tiles.css                   |    248 |   247 |
| games/seasonal-target/web/words.ts                    |    125 |   145 |
| knip.json                                             |      - |    28 |
| load/package.json                                     |     15 |    15 |
| ops/compose.dev.yml                                   |     45 |    45 |
| ops/lib/kitops.sh                                     |     57 |    57 |
| ops/lib/website.sh                                    |    294 |   298 |
| ops/test/release-image.test.sh                        |    136 |   175 |
| ops/test/stub-app.py                                  |    114 |   123 |
| ops/test/stub-website.py                              |     93 |   101 |
| ops/test/website-cases.sh                             |    218 |   239 |
| package.json                                          |     45 |    45 |
| packages/contracts/src/http/accountExport.ts          |    145 |   147 |
| packages/contracts/src/http/boards.ts                 |    115 |   118 |
| packages/contracts/src/http/play.ts                   |    254 |   259 |
| packages/game-sdk/src/index.ts                        |    108 |   110 |
| packages/game-sdk/src/web.ts                          |    247 |   278 |
| packages/guess-engine/src/board.test.ts               |      - |   100 |
| packages/guess-engine/src/board.ts                    |      - |   162 |
| packages/guess-engine/src/index.ts                    |     42 |    44 |
| packages/guess-engine/src/rules.ts                    |    129 |   138 |
| packages/guess-engine/src/state.ts                    |    126 |   130 |
| packages/guess-engine/src/tiers.ts                    |     53 |    66 |
| packages/ui/package.json                              |     21 |    28 |
| packages/ui/src/Bust.tsx                              |      - |    37 |
| packages/ui/src/base.css                              |    191 |   191 |
| packages/ui/src/bust.css                              |      - |    21 |
| packages/ui/src/frameless.css                         |      - |    47 |
| packages/ui/src/index.ts                              |     24 |    58 |
| packages/ui/src/scene/CheerRow.tsx                    |      - |    94 |
| packages/ui/src/scene/Figure.tsx                      |      - |    66 |
| packages/ui/src/scene/FigureGroups.tsx                |      - |   118 |
| packages/ui/src/scene/Podium.tsx                      |      - |    62 |
| packages/ui/src/scene/SceneFrame.tsx                  |      - |   139 |
| packages/ui/src/scene/SceneRanking.tsx                |      - |   106 |
| packages/ui/src/scene/SceneTable.tsx                  |      - |    34 |
| packages/ui/src/scene/SeatRing.tsx                    |      - |   218 |
| packages/ui/src/scene/figure.css                      |      - |   107 |
| packages/ui/src/scene/figureGroups.test.tsx           |      - |    80 |
| packages/ui/src/scene/podium.css                      |      - |   111 |
| packages/ui/src/scene/podium.test.tsx                 |      - |    58 |
| packages/ui/src/scene/ringMath.test.ts                |      - |   114 |
| packages/ui/src/scene/ringMath.ts                     |      - |   131 |
| packages/ui/src/scene/room.css                        |      - |    88 |
| packages/ui/src/scene/scene.css                       |      - |   113 |
| packages/ui/src/scene/sceneFrame.css                  |      - |   241 |
| packages/ui/src/scene/sceneFrame.test.tsx             |      - |   172 |
| packages/ui/src/scene/seats.css                       |      - |   188 |
| packages/ui/src/scene/useBox.ts                       |      - |    67 |
| packages/ui/src/scene/useFlash.ts                     |      - |    47 |
| packages/ui/src/scene/useSceneView.ts                 |      - |    45 |
| packages/ui/src/screenScale.css                       |      - |    76 |
| packages/ui/src/screenScale.test.ts                   |      - |    44 |
| packages/ui/src/screenScale.ts                        |      - |    88 |
| packages/ui/src/tokens.css                            |     58 |    58 |

## Checks

- Locally, between the items: the typecheck, the lint of the touched files, and the unit tests of
  the touched packages (Seasonal Target 116 green on 2026-12-09); the dependency audit.
- The pictures and the probes on the preview found four defects, all fixed: Target's phone board
  drawn over the placings; the host's name one letter a line in a narrow placings cell; no gap
  between the team result and the standings; and, before that, the admin app missing from the
  preview.
- CI on the draft PR: run 48188242430 (`b48fbce`) red, six journeys (axe on the result's
  scrolling box; Target's ranking at 667 px; Mind Games' landings at 1440 x 900; the chat under
  the waiting area; Bomb's picker name box; the phone result's fit); run 48193723532
  (`c0b9e2c`) red, three (the phone result's fit; Safecracker's ranking floor on a phone, which
  the first fix had taken from every game; the flights' card frame measured in mixed pixels by
  the test). Both rounds fixed; the result of the last push is in the final report.
- The sweep: run 48188249249 (`b48fbce`) red, nine tests, about 7,000 findings, nearly all one
  cause (the tokens on `#root`); run 48193722107 (`c0b9e2c`) red, 540 findings: the kit
  probe's text sizes and clipped fits under the zoom (kit findings), the chat strip at a 32 px
  font (exempt below), "All guesses" inside the first part's box and "Log (0)" pulled into its line
  (fixed in `3097784`), and Safecracker's ranking on a phone (fixed in `3097784`). The full run
  on the final tip is in the final report.
- The full sweep on the final tip `139306f`: run 48199891617, red on the exempt groups only (the
  kit probe's text sizes at 1024 x 600 and clipped fits at 1920 x 950, the chat strip at a 32 px
  font) and on one more: Seasonal Target's ranking at 390 x 844 shows 0 of the frame's 3 rows
  (O208). That one is question 5.
- The pictures then showed "Guesses" running into "Points" in a narrow placings table at
  1024 x 600; fixed in `2dfb24b` and `c33e60a` (the columns in em, the room's tables laid out
  by their content). Each fix re-checked once with the probe and the floors (runs 48202926079 and
  48205923297): the same groups as the full run, nothing new. CI on the last code push `c33e60a`:
  run 48205922476, green (48202922611 on `2dfb24b` and 48199891999 on `139306f` green too).
- sk-compare once, on `c33e60a`: "Changed screens: 74 (not comparable: 14, unchanged: 0)", images
  kept in `C:UsersweudlSeasonalComparemini-games�.57.1index.md` (the first try stopped
  at its old capture; the capture list needs `e2e/sweepLooks.ts`, now in HOW-TO-CHECK).
- Pictures: `shots/2026-12-08-e` (62 pictures, `INDEX.md`, `play-through.txt`), all from the
  preview at `c33e60a`, badge without "*"; taken in two batches with a preview restart between,
  as the preview refuses a new round past `match.maxConcurrentRounds` (SERVER_BUSY).
- Full sweep runs: one (48199891617, on `139306f`, the code then final); two narrowed re-checks
  after the two table fixes, as the rules ask for a spacing fix.
- Exempt, with its reason: the chat strip's input and Send over the page and the build badge at
  1024 x 600 with a 32 px root font: the strip is 100 px below 760 px of height by the owner's
  K155 addendum, and at a 32 px font its content needs more. Kit finding below.
- Exempt as the kit probe's (kit findings below): "text size outside the tokens" at 1024 x 600,
  and "clipped fitted root" at 1920 x 950.

## Owner's questions, each with a proposal

1. **The result's fit at the floor when "Closest to winning" holds ten rows.** The cause of the
   constant 0.6 was found: every child was a fixed part, the scrolling right column included.
   Now only the first part and "Closest to winning" are, and the fit is 1 where they fit. With
   ten rows at 1280 x 720 they do not, and the text stands at the kit's floors. Proposal: keep
   it. The alternative, "Closest to winning" scrolling inside its box at a scale of 1, would
   hide rows, which journey 28 forbids (O111).
2. **A long name beside three Discord steps in the narrow placings cell (1280 x 720, docked):**
   the name stays whole now, the steps and "(you)" go under it, and the bust sits above the name.
   Proposal: keep it. The alternative, the steps always on a line of their own, costs a line on
   every row.
3. **K155's remaining fixed sizes (list above):** proposal to keep them as the composition's
   measures, since the zoom scales them and none switches by window.
4. **`feat/mind-games-table` / PR #67:** it holds nothing that is not on this branch. Proposal,
   as N7 says: close it at the merge.
5. **Seasonal Target's ranking on a tall phone (390 x 844).** T394 (journey 22): on a phone the
   ranking gives its rows first, and only then does the board get narrower than the screen. That
   was a rule for short phones; under N2 (no height rules) it holds at every phone height. So at
   390 x 844 the board takes the full width and the ranking keeps its caption and own row but
   none of the frame's 3 rows, which the sweep's floor asks for (O208). Before round 10 a height
   rule gave both. Proposal: keep the one rule (the board first, as T394 wants), and declare
   Target's phone ranking floor as 0 in `e2e/sweepLooks.ts` under this decision. The
   alternative, a height switch for Target alone, is what N2 removed.

## Kit findings

- **A whole-page zoom in the kit:** `@smg/ui` screenScale (CSS zoom on the root, the smaller of
  width / 1280 and height / 720, floor 0.6, the kit's floors kept in window px, the chat dock
  counter-zoomed) is a shared mechanism every game of the family could use. Proposal: the kit
  takes it.
- **A shared strip-height setting for tall windows (K155):** the kit has `--sk-dock-low-height`
  for under 760 px of height only. A game that wants a lower strip on tall windows has no shared
  setting and would need a rule of its own, which K155 forbids.
- **The sweep probe under a page zoom:** (1) `probeText` resolves the text tokens in a box it
  adds to `<body>`, outside the zoomed root, while the page's text reports its zoomed size, so
  every text at 1024 x 600 (zoom 0.8) is "outside the tokens"; (2) the clipped-fit check compares
  `getBoundingClientRect` (window px) with `clientHeight` (page px), so every fitted root at
  1920 x 950 (zoom 1.32) is "clipped"; (3) the cut-text check took a screen-reader-only box under
  1 window px for hidden content (worked round: `.smg-visually-hidden` is 1 window px). Proposal:
  the probe measures in one unit (divide by `rect.width / offsetWidth`) and resolves the tokens
  inside the root.
- **The low strip at a large root font:** `--sk-dock-low-height` is a fixed height (100 px by
  K155); at a 32 px root font the strip's input and Send reach out of it. Proposal: the kit's
  strip takes `max(var(--sk-dock-low-height), its content's height)`.
- **`useFitScale` under CSS zoom:** confirmed as no defect: its measures are in window px on both
  sides. The desktop result's constant 0.6 was the game's own choice of fixed parts.
- **The kit's preview and an admin app:** `startPreview` serves what the game's server serves.
  The game's preview script had to build the admin app itself. Others may want this in the kit's
  preview template.

## The how-to-check sheet (O215)

`docs/HOW-TO-CHECK.md`: 20 entries in 9 sections, 24 commands. Entries written from what round 10 had to find
out tonight: the preview's admin app and the host's admin rights in `smg_preview`
(`promote-super` run against the preview's database), stopping the preview's child processes,
creating matches through `dev/quicktest` (lobby, seed, bots, bot delay), ending a round and a
match from the host menu, the screenshot steps with the orphan branch made by git plumbing, and
sk-compare's command with `--capture`; after the sweep's findings, how to read many findings and
how to reproduce one on the preview (the 32 px font set by script, the page zoom's two units).
