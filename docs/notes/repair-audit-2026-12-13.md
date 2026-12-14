# Repair audit 2026-12-13 (`fix/scene-faults`)

Night 2026-12-14, piece 7. Read "For the owner" first: those places are left as they are.

## Scope and method

- History: 2026-12-06 to 2026-12-14 on this branch, with what was merged into `master` (PR #69).
- `git log --since` per file; `git log -L` for every style rule of the sheets changed in four or
  more commits; `git grep` for patch marks; two scripts for declarations written twice and styled
  classes no code writes.
- 278 code files were touched in the period, 122 of them in three or more commits. 200 style rules
  were written by three or more commits (many by the refactor ea38b625, which removed the page zoom,
  so a count alone is not a fault).

## Counts per kind (tree at the start of this night)

| Kind                                                  | Found | Done this night             | Left |
| ----------------------------------------------------- | ----: | --------------------------- | ---: |
| `!important`                                          |     0 |                             |    0 |
| Media queries on a width or height (one-window sizes) |     0 |                             |    0 |
| A property declared twice for the same selector       |     1 | 1 (admin names)             |    0 |
| Styled classes no code writes                         |     0 |                             |    0 |
| Two fixed numbers that must agree and no longer do    |     3 | 3 (Mind's table)            |    0 |
| Second mechanism next to an existing one              |     3 | 2 (comparison, hidden text) |    1 |
| A layout made by overriding another layout's rules    |     2 |                             |    2 |
| Least heights written as numbers beside the kit's fit |     1 |                             |    1 |
| Comments saying what the code no longer does          |    12 | 12                          |    0 |
| Repairs made pointless by a new arrangement           |     4 | 4                           |    0 |

The one query on a container's height (apps/web/src/round/roundSplit.css:196) is a stop point
(a list without room for one line is not shown), not a size for one window.

## Places done this night, with their chains

- **Mind's table** (first at 1279x663 and 1280x630): names over the standings and the feed. Chain:
  5bbd6b58 (table), b19ead5a (one composition, side room 6.6), cc74e8b8 and 67059245 (standings
  wider, table start not), bd22e5eb and 57d2995c (names wider and wrapping, room not), ad486ad
  (tonight, one line). Cause: two fixed numbers beside the two widths they depend on. Solved.
- **Mind's feed column**: scrolled at a round's end. Chain: 1ebd01d9, b19ead5a (column narrowed),
  cc0abb5d (the dock stops shrinking, so the column scrolls instead of cutting). Solved.
- **Bomb's phone round**: 309f54da, 064fea01, 8eea0779 (drawing sized from the room left), 7eed646c
  (two ranking rows while a cut shows, to win the drawing height). Solved by O239.
- **Seat names**: cc74e8b8, bd22e5eb, fcd495cc, 57d2995c (room for wrapped names). Solved by O238.

## For the owner (left as they are)

Ordered by what is seen first. Each would change what the owner sees, so none was changed.

1. **The result rooms' least heights** (every game, desktop):
   apps/web/src/round/roomResult.css:260, roomResultBoard.css:21, roomResultSide.css:137.
   Chain: 4bfd87a4 (the rooms), 30977845, 058d7b2e, d5fac654, 050b75a7, 7d22be61, 316a44b8,
   d479c049, 7a8a22de, 153d593b, 7f14f77c, d10b6969, 8010d048, 6232c3e6, 24ec06f7: the most
   repaired rules of the period after Mind's table (up to 11 commits a rule).
   Cause, as far as the code shows: the lists' rows have least heights written as
   `calc(rem + rem * --fit)` for a hidden floor box, beside the kit's own whole-row floor, so every
   new game, size or kit version needed the numbers again.
   Proposal: let each list box state its floor in rows (kit) and drop `--room-floor` and the hidden
   floor boxes; one game first, with the played match as proof. Risk: rows shown and card heights
   change. Not proven: that one rule set serves all five games.
2. **Two phone layouts written as overrides**: games/mind-games/web/phoneScene.css over table.css
   (since 1ebd01d9) and apps/web/src/round/resultOwnPhone.css over resultOwn.css (b33af6fa
   split them for the line limit). Cause: the desktop rules are not scoped to the desktop, so the
   phone file has to undo them. Proposal: scope the desktop rules under `data-sk-view='desktop'` or
   the oval scene and delete the undoing declarations. Risk: a missed declaration changes a phone
   screen; needs its own played match. Not proven: which declarations only undo.
3. **Two kinds of pinned own row**: packages/ui/src/scene/SceneRanking.tsx:72 (shown unless first,
   O209) and packages/ui/src/useOwnPin.ts (shown only while the own row is out of sight, O229; the
   result and Mind's standings). Proposal: one rule, O229's, for the round's ranking too. Risk:
   during a round the own row is then not always above the list.

## Kit findings

- The kit's fit does not count what a scrolling frame hides, so a game states that air itself
  (apps/web/src/round/roomResult.css:185; round 22's arrangement, checked against v0.63.0 tonight).
- `.sk-visually-hidden` (kit css/shell.css:126) leaves the element's margins, so a hidden paragraph
  counts as content in a part that shows nothing (seen in the dock; worked at our element, a span).

## Changes of this night

Each: place (file:line) · earlier repairs removed · why it is at the cause. Count: 11 places
reworked at their cause, 13 earlier repairs removed (the version rows, the badge check and the
comment row are not counted).

| Place                                                                                                                                                                        | Earlier repairs removed                                                                            | Why at the cause                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Dependency versions: `package.json`, the packages' `package.json`, `Dockerfile:17` and `:50`, `.nvmrc`, `.github/workflows/codeql.yml`, `pnpm-lock.yaml` (Renovate #68, #12) | none: version numbers only                                                                         | the versions are named where they are used                                                 |
| `pnpm-workspace.yaml:44` override `ws@8.21.3`                                                                                                                                | the override's earlier target 8.23.1 is replaced, not added to                                     | the same override, its one target                                                          |
| Kit pins: every package.json, workflows, ops/lib/kitops.sh:25 (v0.63.0)                                                                                                      | none                                                                                               | the version is named where it is used                                                      |
| e2e/play/compare.ts and docs/runs/ removed; e2e/play.spec.ts, e2e/play/push.ts                                                                                               | the hand-made comparison (b2dfcd69, 82149551)                                                      | the kit compares runs itself; two mechanisms for one job ended                             |
| Play folder: e2e/play/folder.ts (new), e2e/play.spec.ts, e2e/play/push.ts                                                                                                    | the two copies of the default path (the third went with compare.ts)                                | one place names the folder, and it names the checkout                                      |
| Foreign server: e2e/play/badge.ts (new)                                                                                                                                      | none                                                                                               | every run and measurement proves whose build answers                                       |
| Mind seat names: packages/ui/src/ShortName.tsx (new), scene/SeatRing.tsx, scene/seats.css `.smg-seat-name`                                                                   | min-width: min-content and the wrapping overrides (cc74e8b8, bd22e5eb)                             | a seat's name has one line and a fixed room, so nothing grows over the table's parts       |
| Admin names: apps/admin/src/admin.css `.admin-name`                                                                                                                          | the nowrap that overrode the wrapping (bd22e5eb)                                                   | one declaration says how the name lays out                                                 |
| Phone round with the ranking below: games/registry/web/index.ts `phoneRanking`, apps/web/src/round/roundScene.css                                                            | the selector that guessed the game from the missing docked chat                                    | the game says it, and one rule serves both games                                           |
| Bomb's phone drawing: games/bomb-defusal/web/bombArt.css `.bd-art-draw`, bunker.css, e2e/sweepLooks.ts                                                                       | two ranking rows while a cut shows (7eed646c), Bomb's own phone floor                              | the drawing has a size of its own, so nothing else gives way to make it                    |
| Dock's hidden line: apps/web/src/round/InactivityLine.tsx                                                                                                                    | none; no style added                                                                               | the element has no paragraph margins to count                                              |
| Mind's table room: games/mind-games/web/table.css `.mg-composition`                                                                                                          | the fixed 6.6 (b19ead5a, 67059245) and 15.75 (67059245) that later widenings left behind           | the room is derived from the name box and the standings' width, so they cannot drift apart |
| Mind's feed column: games/mind-games/web/look.css `--game-column-width`                                                                                                      | the fixed 11.75 right inset beside it                                                              | the column holds its parts; the table's inset follows the column                           |
| Audit A1, hidden text: packages/ui/src/base.css and 18 files that used .smg-visually-hidden                                                                                  | our copy of the kit's .sk-visually-hidden (e9936aae)                                               | one mechanism; the declarations were identical, so nothing seen changes                    |
| Audit A2, comments on names: chat (3), ResultParts, RoundSide, RoundStandings, closest.css, result.css, roundLog.css, longNames.test, seats.css                              | the remains of the one-line ellipsis names replaced in bd22e5eb (comments only)                    | the comments say what the styles do; no code changes                                       |
| Bomb's result on the phone: games/bomb-defusal/web/bombArt.css, the width sizing scoped to `.bd-stage`                                                                       | 341ef6d8's two phone rules for every bomb drawing (they cut the drawing in the result's fixed box) | the sizing by width is the round's, so it is written for the round's stage only            |
