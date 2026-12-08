# Night sheet 2026-12-08: every screen in the new look (scenes round 9)

Round 9 of the game scenes on branch `feat/game-scenes` (draft PR #69), after the owner played round 8
(O212) on a window of about 1900 x 1000. Nothing merged into `master`. Order of the task: S0 (the kit's
security fix), then M5, M1, M6, M3, M4 and the rest of M2 by the inventory. The owner's decisions M1 to
M7 of 2026-12-08 are DECISIONS O213.

## S0: the kit's route fix (kit v0.57.1, K154)

Read first: the kit's CHANGELOG and ADOPTION sections "The player figure (every game, since v0.57.0)"
and "The identity headers in the route (every game, since v0.57.1)" (kit `fe3aca2`, tag v0.57.1 on
`9d028fa`).

| Part | Done                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a    | The kit pinned at v0.57.1 in all ten `package.json` files and the lockfile; the kit's reusable workflows (`changes.yml`, `scan.yml`, `release-image.yml`) at its commit `9d028fa`; the ops bundle's tag at v0.57.1 (`ops/lib/kitops.sh`; its checksum is unchanged since v0.55.0, the release asset's digest `69701f77…3dc8`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| b    | Mini Games' own list (`SMG_IDENTITY_HEADERS`, round 8) is removed: `route_settings` unsets `SK_ROUTE_IDENTITY_HEADERS`, so the kit's default, all ten headers `identityFrom` reads, is the route's list. Mini Games needs no header beyond the ten. Aligned: `e2e/websiteStub.ts` (the stand-in route's ten), `ops/test/stub-website.py` (the member's answer carries Can-Test and Testers-Only), `ops/test/stub-app.py` (names every identity header it got), specs 05 §1 and 07 §2. The server's header names (`apps/server/src/config/env.ts`) are unchanged: Can-Test and Testers-Only are read under the kit's own names and give no right here.                                                                                                                                                                                                                                                                                                   |
| c    | `ops/test/release-image.test.sh`: the route's headers are the ten, written out in the test; a game list without Can-Test, Figure and Testers-Only is refused by name. Sabotage proof: the old seven in `route_settings` turns it red ("route_settings passes a list of its own"), restored. `ops/test/website-cases.sh`: the browser forges all ten (value `f0rged`) on the sign-in route, on the login hop and on `/api/v1/session`; the sign-in's app sees each of the website's values and no forged one, no X-Acting-Guest for a member. `apps/server/test/websiteSecurity.integration.test.ts`: Figure, Can-Test and Testers-Only forged from an untrusted peer or without the secret sign nobody in (403), on another route they sign nobody in, the stored figure is unchanged, and passed by the proxy Can-Test and Testers-Only give no permission. Sabotage proof: an untrusted peer let through turns it red (500 instead of 403), restored. |
| d    | Mini Games is not on the owner's server yet: no route file exists there to rewrite, so no server step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| e    | DECISIONS S13; BACKLOG part two; OPEN.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Checks for S0: `bash ops/test/release-image.test.sh` passed; the server's website integration tests
(`websiteSecurity`, `websiteSignIn`: 27 tests) passed; typecheck of the server. The installer's website
cases (`bash ops/test/installer-test.sh nginx`, then `caddy`, in local throw-away containers, one run
each): every route check passed in both proxies, the ten forged headers included (nginx 25 checks,
Caddy 24, among them "the app got the website's x-acting-user-can-test" and "… x-game-testers-only"
and "forged identity headers and secrets reach the app on no other route"). Both runs then stopped at
the next step, `smg status` on the stand-in (it exits non-zero after the route checks, before its own
checks; its output is not captured by the test). That step is outside S0 and was not reached by any run
since T431/T437 (BACKLOG: the installer test belongs to the server rehearsal); listed under the owner's
questions.

## M5: Seasonal Target without others' guesses

| Part         | Done                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server views | `games/seasonal-target/src/views.ts`: the player's and the spectator's `log` carry of another player's guess only `receiveSeq`, `receivedAt`, `playerId`, `heat` (the tier, `heatOf`, null where the visibility hides answers or Frost holds it) and `held`; the `ranking` rows carry `best: { receiveSeq, heat }`, never a tile (the viewer's own row too). The filter is the server's; the client gets nothing to hide.                                                          |
| Room line    | `packages/guess-engine/src/rules.ts`: an optional `GuessRules.heat`; with it `GuessFed` carries `heat` under `full` and nothing else about the guess. Target sets it (`rules.ts`). The other three games are unchanged (their tests green).                                                                                                                                                                                                                                        |
| Leaf Fall    | With no public answer left, `candidatesOf` uses no answer in any visibility (the old `full` rule would have made the fallen tiles tell others' answers). Recorded in O213 M5 as a consequence; spec 02d §8.3 rule 3 marked removed.                                                                                                                                                                                                                                                |
| Client       | The board shows the viewer's own tiles only (`shotsOf(own)`); the spectator's board none (`NO_TILES`); the "pop" for another player's new tile is removed (`BoardFx`, `boardFx.css`); a list row of another player: name, time, the heat in words and colour (`heatWord`, `heatTier`); a ranking row: the heat swatch in its mode's steps (`heatStep`) and its word. The tags and the row↔tile highlight stay on the result's grid.                                                |
| Tests        | `views.test.ts`: per visibility the keys of another's guess are exactly the five, the room line exactly `{type, playerId, guesses[, heat]}`; a property test (100 runs, every visibility): no player view, spectator view, ranking or room line of a running round holds `"x":`; the ranking by heat. `leafFall.test.ts`: `full` joins the "uses no answer" cases. Web tests moved to heat; journey 34 checks no other tile in the round and the tags and highlight on the result. |
| Reused       | `othersGuesses` and `boardOf` from the engine (reduced, not copied); `TIERS`, `BOARD_LIMIT`; the existing result grid with its tags.                                                                                                                                                                                                                                                                                                                                               |
| Removed      | The pop (component part, CSS, keyframes), `shotsOf`'s others branch, Leaf Fall's answer test and its two test blocks that only held for public answers.                                                                                                                                                                                                                                                                                                                            |

Checks: typecheck of Target and the engine; lint; the unit tests of Target, the guess engine, the
registry's conformance and the other three guessing games (all green). Journey 34 runs in the
browser pass at the end.

## M1: the text cap on big windows

One shared mechanism in the picture (`apps/web/src/round/composition.css`, and the split layout's
column in `roundSplit.css`): `--t` = min(`--fit`, 1.25) rem is the text's unit beside the picture's
`--u`; `--scene-text` is 1.25 `--t` (never under the kit's floor), and the kit's body, lead and title
font tokens inside the picture follow `--t`. Boxes stay in `--u`. Mind Games' clock and card counts
(text set in `--u` of their own) moved to `--t`. Left at the picture's scale on purpose, as they are
pictures, not text: the objects' glyphs (Guess's digits, the studio's, the safe's dial numbers, the
board's tile marks). Mind Games' seat name box (`--smg-name-max`) grows above the cap by six times the
width the capped text gives back (12 `--u` − 6 `--t`), so up to a scale of 1.25 it is the 6 rem it was.

Measurements (the preview, Quick Test seed "look", 30 bots, the host as a player):

| Window      | Game             | Picture scale | Scene text | "Preview_Host" at its seat (text / box) | In the standings |
| ----------- | ---------------- | ------------- | ---------- | --------------------------------------- | ---------------- |
| 1920 × 1000 | Mind Games       | 1.522         | 25 px      | 166 / 166 px, whole (146 px box before) | 261 / 261, whole |
| 1920 × 1000 | Guess The Number | 1.522         | 25 px      | (no seats)                              | 240 / 240, whole |
| 1280 × 720  | Mind Games       | 1             | 20 px      | 133 / 96 px, unchanged (owner question) | 169 / 169, whole |

Without the cap the text at 1920 × 1000 would be 30.4 px. No page scroll at either size.

## M6: Mind Games' result at about 1900 × 1000

Found (1900 × 1000 and 1900 × 900): the standings box held two columns of 12 rows and scrolled inside
(169 px over at 1000, 250 px at 900), so its last visible row was cut under "More below"; its own
scrollbar rule (thin, `--sk-color-border-strong` on hover) stood in for the kit's K141 rule. The grid
itself did not overflow at either size; its fallback scroll (only at a 32 px root font) had the system
scrollbar.

| Part       | Done                                                                                                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Columns    | `apps/web/src/round/resultOwn.css`: the standings take as many columns of at least 15 rem as the box holds, filled row by row: five at 1900 × 1000 (25 players whole, no scroll), three at 1280 × 720. |
| Scrollbars | Mind Games' own standings scrollbar rule removed (`resultScene.css`), so the kit's K141 rule applies; the grid's fallback scroll is thin and unseen until hovered.                                     |
| Spec       | 02e §9.                                                                                                                                                                                                |

Measured after: 1900 × 1000 no element scrolls but the closed "Round history" list; 1280 × 720 the
standings scroll inside as before (three columns, first three places whole).

Branch: the Mind Games lines of M1 and M6 (`table.css`, `cardText.css`, `resultScene.css`) use the
platform's new `--t` and the platform's standings columns, so they are committed with them on
`feat/game-scenes` rather than first on `feat/mind-games-table`, which would not build them alone;
`feat/mind-games-table` is left as it was (a fork kept and noted, not asked).

## M3: "Before the round" in each game's room

| Part    | Done                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Room    | A game names its room in the registry's web half (`room`: `gtn-studio`, `sc-vault-room`, `bd-bunker`, `st-room`, Mind Games `smg-room--casino`); each game's room tokens now apply to `:is(.smg-scene, .smg-room)`, so the lobby and the round share one room. `@smg/ui` `room.css`: `.smg-room` (the backdrop, the kit's colours by default) and `.smg-room-panel` (the scene's solid panel and ink, the contrast the scene already has). No game's id in platform code. |
| Figures | `@smg/ui` `FigureGroups`: one panel per group, its title and count, the members as the kit's figures (the viewer's crowned) over the whole name (wrapping, never cut; the Discord steps under it), the team icon and "online"/"away". A member whose group changes walks over (a transform animated from the old place, 0.9 s), not under reduced motion.                                                                                                                 |
| Teams   | The four buttons in one row on every width: icon over the season's name, the check in the corner; their accessible names keep the season ("Summer"), the group "Season team".                                                                                                                                                                                                                                                                                             |
| Text    | Two short lines: "Pick a season team: in shared rounds the winner's team gets a point. You keep it all match; without a pick you join the smallest team."                                                                                                                                                                                                                                                                                                                 |
| Layout  | Wide: the player's part the narrow column (24 rem), the figures the wide one, each scrolling inside with the kit's fade; one column on a phone, the player's part a panel there too. Beside a result the area is a frameless column without the room.                                                                                                                                                                                                                     |
| Removed | The players' grid list (its columns, its head row "Team", the docked row gap, the large-text container rule), the long explanation.                                                                                                                                                                                                                                                                                                                                       |
| Reused  | The kit's figure (through @smg/ui `Figure`), `ScrollBox`, `SeasonIcon`; `TeamIcon`, `PlayerName`; the scenes' room tokens.                                                                                                                                                                                                                                                                                                                                                |
| Tests   | `figureGroups.test.tsx` (groups, crown, the walk, reduced motion); `waiting.test.tsx` and `longNames.test.tsx` moved to the groups.                                                                                                                                                                                                                                                                                                                                       |

Looked at on the preview (seed "look", 30 bots, the host picking Summer): Guess at 1280 × 720, Mind
Games (no teams, its pre-picks) at 1280 × 720, Safecracker at 1920 × 1000, Target at 390 × 844: no
page scroll, no part cutting its content, the four buttons on one line.

## M4: the results of Guess, Safecracker, Bomb and Target in their rooms

| Part      | Done                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Podium    | `@smg/ui` `Podium`: the placed players only (the server's places, at most three), second / first / third from the left on steps of three heights, the kit's full figure laughing (`cheer`: the `laugh` expression and one jump, still under reduced motion), the viewer crowned, the whole name and the place. One placed player: one figure on one step.                                                                                                                      |
| Room      | `apps/web/src/round/ResultStage.tsx`: the frame's reveal box is the game's room (`room`, as M3) with the podium over the game's reveal on the room's solid panel; the result is the kit's `frameless` frame (K144).                                                                                                                                                                                                                                                            |
| Backdrops | The registry's optional `Stage` (the result panel's props and the podium): Guess two spotlights on the winner; Safecracker the lit safe with its round door open at the right (shut without a podium); Bomb the timer dark behind the podium, or, nobody placed (it exploded), no podium, three smoke clouds and 0:00 in red (the digits drawn by CSS, decoration). Target names none: its reveal is the board with the target and every guess, the winning hit on the target. |
| Tests     | `podium.test.tsx` (one alone, the order, laughing, the crown, a fourth left out); the bomb's and the vault's registry lines list `room` and `Stage`; `steps.test.tsx` finds the placings' name (the podium's has no steps).                                                                                                                                                                                                                                                    |

Looked at on the preview: Guess at 1920 × 1000 (one winner, the spotlights), Safecracker at 1280 ×
720 (the open safe), Bomb at 1920 × 1000 and 1280 × 720 ended by the host after 3 s (no podium, smoke,
0:00): no page scroll. At 1280 × 720 the fitted "Closest to winning" card reaches the box's edge at
its fifth row: left to the sweep's floors (one full run at the end).

## M2: every screen in the frameless look (the inventory)

One shared mechanism (`apps/web/src/shell/frameless.css`, loaded after the kit): every kit panel
of the client (`.sk-panel`, 33 uses in 19 files) is the kit's `.sk-panel--bare` (K149), no white
card; every scrollbar is thin and shows on hover or focus only (K141), which replaces the two own
scrollbar rules (Mind Games' table standings and result grid) and the one of round 9's M6; the
kit's plain look (`plain.css`: `.sk-caption`, `.sk-plain-list`) is loaded. Lists longer than
their box keep the kit's ScrollBox with its fade and "More below" where they had it.

| Screen (desktop and phone)                              | State after round 9                                                                                                                |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Start page: "Open a match", the match list              | ✓ frameless (the shared rule); its list rows unchanged                                                                             |
| Leaderboard, a player's profile                         | ✓ frameless (the shared rule); the rows have the bust (O212 K2)                                                                    |
| Sign-in, register, account, account deleted, export     | ✓ frameless (the shared rule)                                                                                                      |
| Quick Test form                                         | ✓ frameless (the shared rule)                                                                                                      |
| "Before the round" / lobby                              | ✓ M3: the game's room, figures by team                                                                                             |
| Each round (five scenes)                                | ✓ approved and unchanged (O211, O212); the text cap M1                                                                             |
| Each result (Guess, Safecracker, Bomb, Target)          | ✓ M4: the room, the podium, the kit's `frameless` frame                                                                            |
| Mind Games' result                                      | ✓ its room (O204), M6: the standings whole at 1900 × 1000                                                                          |
| All placings, All guesses, the next-round panel, Teams  | ✓ inside the frameless frame and the waiting column (no card)                                                                      |
| Fairness proof (disclosure), Verify page                | ✓ frameless (the frame's, the shared rule)                                                                                         |
| Round history (Mind Games)                              | ✓ unchanged list in the result's head cell (O186), thin scrollbar                                                                  |
| Players panel, Log, Pre-picks (round's side panels)     | ✓ frameless panels (the shared rule); the Players rows have the bust                                                               |
| Host menu and its forms; the round's sheets and dialogs | Exemption: a menu or dialog over the page keeps its opaque ground, so the page under it does not show through (as the kit's menus) |
| Match summary (closing page)                            | ✓ frameless (the shared rule)                                                                                                      |
| Error and not-found pages                               | None of their own: an unknown route opens the start page, a refusal is a line on its screen                                        |
| Admin pages (`apps/admin`)                              | Moved to the next round, as the task allows (admin last)                                                                           |

A bust wherever a player is named was done in round 8 (O212 K2) for the lists; the lobby now shows
the full figure and the result's podium the laughing one.
