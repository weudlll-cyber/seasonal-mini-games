# Where a part stops shrinking or growing

The kit's rule (HANDBOOK "Where a part stops shrinking or growing", K171): every rule that lets a
part shrink or grow states where it stops. A rule without a stop point is a defect of the rule.
This is the list of Mini Games' own rules; the kit's parts and their stops are in the kit's table.
A change that adds such a rule adds its line here.

## Parts with a stop point

| Part                                                                       | Where the rule is                                                                       | Shrinks or grows    | Stops at                                                                                       |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------- |
| A round's scene, the result screens                                        | the kit's `useFitScale` (RoundBody, SceneFrame, ResultScreen, RoomResult, Mind's Scene) | down and up         | the kit's 0.6 to 1.5; text never under 14 px                                                   |
| Guess The Number's range title                                             | `games/guess-the-number/web/gtn.css`                                                    | with its width      | 1.05 to 1.9 units                                                                              |
| Safecracker's code line                                                    | `games/safecracker/web/sc.css`                                                          | with its width      | 1.05 to 1.9 units                                                                              |
| Bomb Defusal's timer digits                                                | `games/bomb-defusal/web/bombArt.css`                                                    | with the drawing    | never under the kit's small text size; no upper stop but the drawing                           |
| Seasonal Target's tile tag                                                 | `games/seasonal-target/web/tiles.css`                                                   | with the tile       | never under 0.875 rem (14 px)                                                                  |
| Seasonal Target's direction on a tile                                      | `games/seasonal-target/web/tiles.css`                                                   | with the tile       | never under half a unit                                                                        |
| A round's info and ranking columns                                         | `apps/web/src/round/round.css`, `roomResult.css`                                        | with the window     | 15 to 340 px, 16 rem to 376 px                                                                 |
| The lobby's list box                                                       | `apps/web/src/lobby/lobby.css`                                                          | takes the rest      | at least 6 rem                                                                                 |
| A result's lists on a desktop (O241)                                       | `packages/ui/src/RoomPanel.tsx` (`floor`, the kit's `useLeastRows`)                     | takes the rest      | title or head and whole rows (three places, else one) with "More below"                        |
| Bomb Defusal's result drawing (O241)                                       | `games/bomb-defusal/web/result.css`                                                     | with the fit        | 17.6 units wide: a 9.6 rem drawing with its tags                                               |
| Mind Games' standings columns (O241)                                       | `apps/web/src/round/resultOwn.css`                                                      | fewer columns       | 21 rem a column                                                                                |
| Lists of names with "+N more"                                              | the kit's `useWholeItems` (Players panel, Others line, fallen numbers)                  | fewer items         | whole items only                                                                               |
| The result's cheering winners                                              | `games/mind-games/web/resultScene.css`                                                  | with the fit        | 2.4 rem × 0.6                                                                                  |
| A figure in a players' box                                                 | `apps/web/src/match/waiting.css`                                                        | with the fit        | 1.5 rem                                                                                        |
| A scene's object on a phone (O235)                                         | `apps/web/src/round/roundScene.css`                                                     | gives way           | 12 rem; below it the round scrolls inside itself                                               |
| The rows of a list box (kit v0.62.0)                                       | the kit's `useWholeRows` (RoomPanel, ranking, round log)                                | whole rows shown    | whole rows only; where not one row fits, nothing is cut                                        |
| A name at Mind’s table and in Guess’s "Just in" (K177)                     | games/mind-games/web/table.css, games/guess-the-number/web/studioLists.css              | ends in an ellipsis | 10 characters in sight: the seat box 8.4 table units; "Just in" measured 13 and more at 320 px |
| A name in a desktop result's placings box or Mind's standings (O241, K177) | apps/web/src/round/playerName.css                                                       | ends in an ellipsis | 10 characters in sight: measured 15 and more from 1024 × 600 on                                |
| Guess The Number's text in the object                                      | `packages/ui/src/scene/SceneFrame.tsx` (`objectWholeRows`)                              | scrolls             | whole lines and whole panels only above "More below"                                           |
| A scene round that scrolls itself on a phone                               | `apps/web/src/round/FocusShell.tsx`                                                     | scrolls             | whole rows only above "More below"                                                             |
| A list box with no least height of its own                                 | the kit's scroll box (`data-sk-floor`, v0.63.0)                                         | takes the rest      | one row and its "More below" strip                                                             |

## Parts without a stop point (not changed in round 22)

| Part                                         | Where the rule is                                    | What can happen                                                        |
| -------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------- |
| The seated figures round Mind Games' table   | `packages/ui/src/scene/ringMath.ts` (`figureScale`)  | the share goes down to 0 as the seats grow in number                   |
| The oval table                               | `games/mind-games/web/table.css`                     | follows its box in width and height, however small                     |
| A flying coin's size on a card               | `games/mind-games/web/flights.ts`                    | `min(1, …)`: shrinks with the number of coins on a card, no least size |
| Bomb Defusal's drawing                       | `games/bomb-defusal/web/bombArt.css`                 | the largest 400:230 box that fits, however small                       |
| Seasonal Target's board and its tiles' faces | `games/seasonal-target/web/tiles.css`, `boardFx.css` | the largest square that fits; a tile's face follows at 48 %            |
| Seasonal Target's board on a phone           | `games/seasonal-target/web/room.css`                 | round: never under 16 units; the result's is 16 units high             |
| A board game's square stage on a desktop     | `apps/web/src/round/round.css` (`--board-side`)      | the window's height or the width left of the columns, however small    |
| The round's players and log boxes            | `apps/web/src/round/players.css`, `round.css`        | a share of their column's height (40 %, 45 %), no least height         |
