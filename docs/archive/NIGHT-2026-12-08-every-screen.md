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

## Findings of the first full check (CI 48121461741, sweep 48121476222, both on 7cf24cb)

| Finding                                                                                                                                                                                                     | Cause                                                                                                                                                                                                                                                                              | Fix                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every round smaller: Guess's ranking 0 of 3 rows on a phone, Bomb's wire picker out of sight at five sizes, journeys 26 and 27 (ranking 2 < 3 rows, a Target tile 16.8 < 18 px), Mind Games' seat names cut | M4's result stage was called `.round-stage`, the live round's own box (`round.css`): its rule gave every round 16 px of padding and a grid instead of the flex column. Bomb's result stage likewise reused the round's `.bd-stage` (`bunker.css`), so each took the other's rules. | Renamed to `.result-stage*` (`ResultStage.tsx`, `resultStage.css`) and `.bd-result-stage*` (`Stage.tsx`, `stage.css`); each header names why. Measured on the preview: Bomb at 1280 × 720 back from scale 0.906 to 1, no padding. |
| Lobby team buttons 18 to 35 px wide at 32 px text (390 × 844, 390 × 640, 320 × 568)                                                                                                                         | M3's four fixed columns squeezed a season's name to a letter a line.                                                                                                                                                                                                               | `match.css`: as many columns of 4.5 em as fit: four in a row at normal text, two or one at large text.                                                                                                                            |
| "All placings" over the placings at 1280 × 720 and 1280 × 759                                                                                                                                               | The button's pull (a full target in a line's height) grew past the 8 px gap above it once the room's podium lowered the fit.                                                                                                                                                       | `resultClosest.css`: above, the pull reaches no further than the gap; the rest of it is below, so the height is unchanged.                                                                                                        |
| Journey 34 ran into its timeout (since M5's push)                                                                                                                                                           | A test defect: it read the first guessed tile's tag with no timeout, and a tile under 20 px draws none.                                                                                                                                                                            | `targetTags.spec.ts`: the tag is read only where there is one.                                                                                                                                                                    |
| `resultOwn.css` 305 lines                                                                                                                                                                                   | The branch's M6 lines (293 on master).                                                                                                                                                                                                                                             | Its phone block moved unchanged to `resultOwnPhone.css`, loaded right after it.                                                                                                                                                   |

The result at 899 × 700 ran 6 px past the screen; the stage's padding from the round's rules (`.round-stage > *`) was part of it, so it is left to the second sweep.

## Findings in the pictures (M7, looked at one by one)

| Picture                      | Finding                                                                                                                          | Fix                                                                                                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bomb's result, every size    | After the rename the timer broke "--:--" one character a line (a dark column behind the figure).                                 | `stage.css`: the timer does not wrap (absolute at the half, its width had shrunk to the rest of the box).                                                                                  |
| Target's result, 1920 × 1000 | The board 176 px in a wide panel: the stage cut the chain of free height a board game's grid takes.                              | `resultStage.css`: the stage and its reveal panel are flex columns that pass the kit's free height on (as `.sk-result-reveal > *`), so `.st-board` gets the height under the podium again. |
| Bomb's result, phone         | The podium left the sequence's fourth wire cut.                                                                                  | `podium.css` and `resultStage.css`: on a phone the figures, steps, gaps and the backdrop's floor (`--smg-stage-min`, used by the three games' stages) are lower. The sequence shows whole. |
| Every result, desktop        | The area under the result bar scrolls, and with the thin scrollbars (M2) nothing showed that more lay below.                     | `MatchPage.tsx`: the area is the kit's `ScrollBox` with "More below" and a Tab stop while it scrolls (`useScrollTabStop`, named "Round result").                                           |
| Target's result, phone       | The square board (spec 02d §11: "a square as wide as the card", T195, T211) is cut under the podium; it scrolls inside the room. | Left as the spec has it; an owner question (proposal below).                                                                                                                               |

The hover rule of the thin scrollbars (`apps/web/src/shell/frameless.css`) had the specificity of
`:hover`, not 0 as its comment says; it is now `:where(:hover, :focus-within)`, so a box's own
scrollbar colours win under the pointer too. Hover only, which the sweep does not look at; no re-run.

## Checks

| Check                            | Run           | On             | Result                                                                                                                       |
| -------------------------------- | ------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Draft PR #69's CI                | 48121461741   | 7cf24cb        | red: journeys 26, 27, 34 (above)                                                                                             |
| Sweep, full run 1                | 48121476222   | 7cf24cb        | red: 89 findings in five groups (above)                                                                                      |
| Draft PR #69's CI                | 48135639811   | fff8b06        | green                                                                                                                        |
| Sweep, full run 2                | 48135633868   | fff8b06        | red: one finding, Guess's result at 899 × 700 6 px past the screen (K138)                                                    |
| Draft PR #69's CI                | 48140855592   | 8e1f2be        | green                                                                                                                        |
| Sweep, full run 3                | 48141363697   | 8e1f2be        | green                                                                                                                        |
| sk-compare (kit, against master) | local, once   | 8e1f2be        | 76 screens changed, 1 unchanged, 11 not comparable; `C:\Users\weudl\SeasonalCompare\mini-games\0.57.1\index.md`, images kept |
| Pictures (M7)                    | local preview | 8e1f2be's tree | 28, branch `shots/2026-12-08-d` with `INDEX.md` and `play-through.txt`                                                       |

Three full sweep runs, where the handbook asks for one: run 1 found that M4's result stage shared
the live round's class names, so every round of every game changed size and the per-screen re-check
would have been the whole sweep; run 2 then found the 6 px at 899 × 700, and the fix for it and for
the pictures' findings changed shared result parts (the podium, the result stage, the area under
the result bar) on every game's result, the one full run the task asks on the final tip. A first
sk-compare was stopped half-way because the tree changed under its "new" capture; it ran again once,
on the clean final tip. The CI watch of run 1 also stopped on GitHub's API limit (two watchers at
the default interval); the later watchers poll once a minute.

## Owner questions (with proposals)

1. **Installer website cases stop at `smg status`** (S0): every route check passes in nginx and
   Caddy, then the stand-in's status step exits non-zero. Proposal: look at it with the server
   rehearsal, where the installer test belongs (BACKLOG).
2. **A long name at a Mind Games seat at scale 1**: "Preview_Host" shows 96 of 133 px at
   1280 × 720 and 1280 × 759 (bot names fit). Proposal: a seat's name wraps to a second line
   instead of its ellipsis.
3. **Branch for the Mind Games lines**: they need the platform's `--t`, so they are on
   `feat/game-scenes`; `feat/mind-games-table` is unchanged. Proposal: merge `feat/game-scenes`
   first and close `feat/mind-games-table` if it holds nothing else.
4. **Seasonal Target's result on a phone**: the spec's square board "as wide as the card" (02d §11,
   T195, T211) does not fit under the podium above the first three placings; it scrolls inside the
   room. Proposal: on a phone the board takes the height left under the podium, as on a desktop.
5. **Not pictured**: the match summary (a closed match) and the admin pages (next round, BACKLOG).

## Kit findings

- No cheering pose in the kit's figure (from M4): the podium uses the laughing expression with
  `cheer`; a raised-arms pose would suit a podium.
- `ScrollBox` on a grid: its "More below" sign (`::after`) becomes a grid item of its own row in the
  first column. It works for Mini Games' result area (the first column is the one that scrolls), but
  the kit's docs do not say how the sign behaves on a grid box.

## Lines per file against master (the whole branch, 8e1f2be)

| File                                                  | master |  HEAD |
| ----------------------------------------------------- | -----: | ----: |
| .claude/hooks/command-guard.mjs                       |    300 |   368 |
| .github/workflows/ci.yml                              |    249 |   290 |
| .github/workflows/knip.yml                            |      0 |    46 |
| CLAUDE.md                                             |    127 |   157 |
| apps/admin/src/seasons/SeasonsPage.tsx                |    137 |   140 |
| apps/server/src/auth/accountExport.test.ts            |    102 |   104 |
| apps/server/src/auth/accountExport.ts                 |    200 |   202 |
| apps/server/src/auth/websiteAccounts.ts               |    126 |   138 |
| apps/server/src/config/env.ts                         |    200 |   202 |
| apps/server/src/db/migrations/0024_account_figure.sql |      0 |    11 |
| apps/server/src/http/routes/matchDetails.ts           |      0 |   123 |
| apps/server/src/http/routes/matches.ts                |    300 |   207 |
| apps/server/src/http/routes/rounds.ts                 |    237 |   240 |
| apps/server/src/http/routes/websiteSignIn.ts          |    126 |   128 |
| apps/server/src/league/boards.ts                      |    212 |   260 |
| apps/server/src/league/openingStandings.test.ts       |      0 |    36 |
| apps/server/src/league/standingsTies.test.ts          |      0 |    50 |
| apps/server/src/match/playerFigures.ts                |      0 |    43 |
| apps/server/test/rounds.integration.test.ts           |    258 |   260 |
| apps/server/test/specials.integration.test.ts         |    280 |   284 |
| apps/server/test/websiteHelpers.ts                    |    124 |   131 |
| apps/server/test/websiteSecurity.integration.test.ts  |    266 |   300 |
| apps/server/test/websiteSignIn.integration.test.ts    |    224 |   269 |
| apps/web/buildBadge.ts                                |      0 |    61 |
| apps/web/src/main.tsx                                 |     63 |    67 |
| apps/web/src/match/MatchPage.tsx                      |    237 |   245 |
| apps/web/src/match/NextRound.tsx                      |     53 |    55 |
| apps/web/src/match/ResultBar.tsx                      |     60 |    61 |
| apps/web/src/match/WaitingArea.tsx                    |    176 |   219 |
| apps/web/src/match/docked.css                         |    285 |   231 |
| apps/web/src/match/dockedResult.test.ts               |     69 |    55 |
| apps/web/src/match/match.css                          |    196 |   220 |
| apps/web/src/match/matchWaiting.css                   |    139 |   126 |
| apps/web/src/match/nextRound.css                      |      0 |    83 |
| apps/web/src/match/waiting.css                        |     90 |   126 |
| apps/web/src/match/waiting.test.tsx                   |    169 |   200 |
| apps/web/src/round/FocusShell.tsx                     |    159 |   163 |
| apps/web/src/round/GuessLine.tsx                      |    255 |   253 |
| apps/web/src/round/InfoParts.tsx                      |    137 |   145 |
| apps/web/src/round/InputRow.tsx                       |    164 |   170 |
| apps/web/src/round/MatchStandings.tsx                 |     70 |    75 |
| apps/web/src/round/PlayerName.tsx                     |     56 |    75 |
| apps/web/src/round/ResultParts.tsx                    |    250 |   274 |
| apps/web/src/round/ResultScreen.tsx                   |    232 |   243 |
| apps/web/src/round/ResultStage.tsx                    |      0 |    76 |
| apps/web/src/round/RoundBody.tsx                      |    205 |   238 |
| apps/web/src/round/RoundLog.tsx                       |    207 |   204 |
| apps/web/src/round/RoundScreen.tsx                    |    127 |   133 |
| apps/web/src/round/RoundSide.tsx                      |    203 |   204 |
| apps/web/src/round/RoundStandings.tsx                 |    118 |   114 |
| apps/web/src/round/SceneHead.tsx                      |      0 |    45 |
| apps/web/src/round/closest.css                        |    106 |   105 |
| apps/web/src/round/columns.test.tsx                   |    153 |     0 |
| apps/web/src/round/composition.css                    |      0 |    72 |
| apps/web/src/round/composition.test.ts                |      0 |    34 |
| apps/web/src/round/dock.test.tsx                      |    107 |   114 |
| apps/web/src/round/fakes.ts                           |     94 |   155 |
| apps/web/src/round/largeTextResult.css                |    223 |   248 |
| apps/web/src/round/layout.test.tsx                    |    173 |   198 |
| apps/web/src/round/log.test.tsx                       |    228 |   218 |
| apps/web/src/round/longNames.test.tsx                 |    131 |   145 |
| apps/web/src/round/ownResult.test.tsx                 |    150 |   145 |
| apps/web/src/round/placings.test.tsx                  |    120 |   124 |
| apps/web/src/round/result.css                         |    221 |   271 |
| apps/web/src/round/resultClosest.css                  |     90 |    95 |
| apps/web/src/round/resultLines.css                    |      0 |    71 |
| apps/web/src/round/resultOwn.css                      |    293 |   239 |
| apps/web/src/round/resultOwnPhone.css                 |      0 |    76 |
| apps/web/src/round/resultStage.css                    |      0 |    59 |
| apps/web/src/round/round.css                          |    209 |   188 |
| apps/web/src/round/round.test.tsx                     |    230 |   240 |
| apps/web/src/round/roundColumns.css                   |     41 |     0 |
| apps/web/src/round/roundLog.css                       |    300 |   293 |
| apps/web/src/round/roundScene.css                     |      0 |   212 |
| apps/web/src/round/roundSplit.css                     |     64 |   252 |
| apps/web/src/round/rows.test.tsx                      |    155 |   145 |
| apps/web/src/round/steps.test.tsx                     |    123 |   132 |
| apps/web/src/round/useComposition.ts                  |      0 |   128 |
| apps/web/src/shell/BuildBadge.tsx                     |     42 |    80 |
| apps/web/src/shell/buildBadge.css                     |     31 |    38 |
| apps/web/src/shell/buildBadge.test.tsx                |     36 |    56 |
| apps/web/src/shell/frameless.css                      |      0 |    45 |
| apps/web/src/shell/pageFits.css                       |     63 |    64 |
| apps/web/vite.config.ts                               |    128 |   104 |
| docs/BACKLOG.md                                       |    301 |   318 |
| docs/DECISIONS.md                                     |    729 |   747 |
| docs/NIGHT-2026-12-06-mind-games-table.md             |      0 |   117 |
| docs/NIGHT-2026-12-07-mind-games-scene.md             |      0 |   382 |
| docs/NIGHT-2026-12-07b-scenes.md                      |      0 |  2165 |
| docs/NIGHT-2026-12-08-every-screen.md                 |      0 |   174 |
| docs/OPEN.md                                          |     46 |    54 |
| docs/PRIVACY-DATA.md                                  |     65 |    66 |
| docs/spec/02-game-guess-the-number.md                 |    307 |   328 |
| docs/spec/02b-game-safecracker.md                     |    151 |   161 |
| docs/spec/02c-game-bomb-defusal.md                    |    146 |   156 |
| docs/spec/02d-game-seasonal-target.md                 |    210 |   209 |
| docs/spec/02e-game-mind-games.md                      |    223 |   240 |
| docs/spec/04-software-architecture.md                 |    359 |   365 |
| docs/spec/07-integration.md                           |    198 |   203 |
| e2e/bombDefusal.spec.ts                               |    107 |   142 |
| e2e/bombPicker.spec.ts                                |    109 |   111 |
| e2e/buildBadge.spec.ts                                |     97 |    98 |
| e2e/commandGuard.check.ts                             |    136 |   146 |
| e2e/contrast.ts                                       |    178 |   186 |
| e2e/fit.spec.ts                                       |    117 |   168 |
| e2e/flightChecks.ts                                   |    200 |   215 |
| e2e/flightProbe.ts                                    |    241 |   243 |
| e2e/focus.spec.ts                                     |    303 |   230 |
| e2e/focusPanels.ts                                    |      0 |   112 |
| e2e/leafFall.spec.ts                                  |    182 |   191 |
| e2e/mindGamesFlights.spec.ts                          |    113 |   117 |
| e2e/play.ts                                           |    263 |   279 |
| e2e/players.spec.ts                                   |    135 |   142 |
| e2e/range.spec.ts                                     |    142 |   146 |
| e2e/results.spec.ts                                   |    153 |   157 |
| e2e/rounds.spec.ts                                    |    153 |   169 |
| e2e/safecracker.spec.ts                               |     88 |    92 |
| e2e/specials.spec.ts                                  |    144 |   146 |
| e2e/sweepLooks.ts                                     |     56 |   156 |
| e2e/sweepScreens.ts                                   |    294 |   256 |
| e2e/target.spec.ts                                    |    187 |   227 |
| e2e/websiteStub.ts                                    |    183 |   188 |
| eslint.config.js                                      |    158 |   164 |
| games/bomb-defusal/package.json                       |     28 |    30 |
| games/bomb-defusal/src/views.ts                       |    114 |   128 |
| games/bomb-defusal/web/BombArt.tsx                    |      0 |   133 |
| games/bomb-defusal/web/BombFacts.tsx                  |      0 |    69 |
| games/bomb-defusal/web/BombSvg.tsx                    |      0 |   232 |
| games/bomb-defusal/web/Bunker.tsx                     |      0 |    81 |
| games/bomb-defusal/web/RankLine.tsx                   |      0 |   110 |
| games/bomb-defusal/web/Stage.tsx                      |      0 |    41 |
| games/bomb-defusal/web/WireInput.tsx                  |    186 |   190 |
| games/bomb-defusal/web/bd.css                         |    274 |   292 |
| games/bomb-defusal/web/bombArt.css                    |      0 |   228 |
| games/bomb-defusal/web/bombClock.ts                   |      0 |    51 |
| games/bomb-defusal/web/bombGeometry.test.ts           |      0 |   118 |
| games/bomb-defusal/web/bombGeometry.ts                |      0 |   170 |
| games/bomb-defusal/web/bombMotion.css                 |      0 |    85 |
| games/bomb-defusal/web/bombSvg.css                    |      0 |   100 |
| games/bomb-defusal/web/bunker.css                     |      0 |   176 |
| games/bomb-defusal/web/bunker.test.tsx                |      0 |   188 |
| games/bomb-defusal/web/bunkerRank.css                 |      0 |   130 |
| games/bomb-defusal/web/index.ts                       |     31 |    48 |
| games/bomb-defusal/web/input.test.tsx                 |    192 |   194 |
| games/bomb-defusal/web/panels.test.tsx                |    234 |   241 |
| games/bomb-defusal/web/panels.tsx                     |     91 |    80 |
| games/bomb-defusal/web/stage.css                      |      0 |    96 |
| games/bomb-defusal/web/swatch.css                     |     39 |    40 |
| games/guess-the-number/src/golden.recorded.txt        |  13730 | 14621 |
| games/guess-the-number/src/index.ts                   |     21 |    25 |
| games/guess-the-number/src/views.test.ts              |    243 |   250 |
| games/guess-the-number/src/views.ts                   |    117 |   141 |
| games/guess-the-number/web/JustIn.tsx                 |      0 |    76 |
| games/guess-the-number/web/LedPanel.tsx               |      0 |    71 |
| games/guess-the-number/web/PlayerPanel.tsx            |    141 |   144 |
| games/guess-the-number/web/RankLine.tsx               |      0 |    61 |
| games/guess-the-number/web/SpectatorPanel.tsx         |     39 |    41 |
| games/guess-the-number/web/Stage.tsx                  |      0 |    30 |
| games/guess-the-number/web/Studio.tsx                 |      0 |   130 |
| games/guess-the-number/web/fallen.test.tsx            |    129 |   130 |
| games/guess-the-number/web/fixtures.ts                |     28 |    50 |
| games/guess-the-number/web/gtn.css                    |    224 |   215 |
| games/guess-the-number/web/index.ts                   |     25 |    32 |
| games/guess-the-number/web/panels.test.tsx            |    194 |   200 |
| games/guess-the-number/web/stage.css                  |      0 |    44 |
| games/guess-the-number/web/studio.css                 |      0 |   295 |
| games/guess-the-number/web/studio.test.tsx            |      0 |   142 |
| games/guess-the-number/web/studioFit.css              |      0 |   158 |
| games/guess-the-number/web/studioLists.css            |      0 |   133 |
| games/guess-the-number/web/studioParts.tsx            |      0 |    72 |
| games/guess-the-number/web/useRowsFloor.ts            |      0 |    62 |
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
| games/mind-games/web/Scene.tsx                        |      0 |   116 |
| games/mind-games/web/Standings.tsx                    |      0 |    55 |
| games/mind-games/web/Table.tsx                        |      0 |    74 |
| games/mind-games/web/WinnersPanel.tsx                 |    199 |   102 |
| games/mind-games/web/bandLayout.ts                    |      0 |   115 |
| games/mind-games/web/cardText.css                     |      0 |   258 |
| games/mind-games/web/chipOrigins.test.ts              |      0 |   109 |
| games/mind-games/web/chipOrigins.ts                   |      0 |    58 |
| games/mind-games/web/flightTimes.ts                   |      0 |    61 |
| games/mind-games/web/flights.css                      |    226 |   290 |
| games/mind-games/web/flights.test.ts                  |    238 |   230 |
| games/mind-games/web/flights.ts                       |    264 |   268 |
| games/mind-games/web/index.ts                         |     55 |    62 |
| games/mind-games/web/input.test.tsx                   |    115 |   118 |
| games/mind-games/web/look.css                         |      0 |    32 |
| games/mind-games/web/mind.css                         |    300 |   224 |
| games/mind-games/web/phases.ts                        |     87 |    94 |
| games/mind-games/web/phoneScene.css                   |      0 |    71 |
| games/mind-games/web/prefs.css                        |    100 |   107 |
| games/mind-games/web/resultScene.css                  |      0 |   155 |
| games/mind-games/web/seats.test.ts                    |      0 |   141 |
| games/mind-games/web/seats.ts                         |      0 |    86 |
| games/mind-games/web/standings.test.tsx               |      0 |    42 |
| games/mind-games/web/table.css                        |      0 |   257 |
| games/mind-games/web/useScene.ts                      |      0 |    29 |
| games/mind-games/web/winners.css                      |    123 |   117 |
| games/mind-games/web/winners.test.tsx                 |    128 |    73 |
| games/registry/web/index.ts                           |    113 |   139 |
| games/safecracker/package.json                        |     28 |    29 |
| games/safecracker/src/views.ts                        |     98 |   114 |
| games/safecracker/web/Board.tsx                       |    106 |    87 |
| games/safecracker/web/CodeInput.tsx                   |    209 |   225 |
| games/safecracker/web/Dial.tsx                        |      0 |    71 |
| games/safecracker/web/RankLine.tsx                    |      0 |   112 |
| games/safecracker/web/Stage.tsx                       |      0 |    27 |
| games/safecracker/web/Vault.tsx                       |      0 |   149 |
| games/safecracker/web/index.ts                        |     32 |    44 |
| games/safecracker/web/panels.test.tsx                 |    223 |   236 |
| games/safecracker/web/sc.css                          |    259 |   212 |
| games/safecracker/web/stage.css                       |      0 |    55 |
| games/safecracker/web/typedDigit.ts                   |      0 |    40 |
| games/safecracker/web/vault.css                       |      0 |   286 |
| games/safecracker/web/vault.test.tsx                  |      0 |   175 |
| games/safecracker/web/vaultParts.css                  |      0 |   196 |
| games/seasonal-target/src/devBot.test.ts              |     79 |    80 |
| games/seasonal-target/src/geometry.ts                 |    186 |   190 |
| games/seasonal-target/src/index.ts                    |     34 |    35 |
| games/seasonal-target/src/leafFall.test.ts            |    208 |   131 |
| games/seasonal-target/src/leafFall.ts                 |     69 |    54 |
| games/seasonal-target/src/rules.test.ts               |    223 |   224 |
| games/seasonal-target/src/rules.ts                    |     42 |    53 |
| games/seasonal-target/src/views.test.ts               |    201 |   259 |
| games/seasonal-target/src/views.ts                    |    187 |   255 |
| games/seasonal-target/web/BoardFx.tsx                 |      0 |    88 |
| games/seasonal-target/web/GridLines.tsx               |      0 |    70 |
| games/seasonal-target/web/HintNote.tsx                |      0 |    53 |
| games/seasonal-target/web/PlayerPanel.tsx             |     85 |    56 |
| games/seasonal-target/web/RankLine.tsx                |      0 |    66 |
| games/seasonal-target/web/Room.tsx                    |      0 |   101 |
| games/seasonal-target/web/SpectatorPanel.tsx          |     63 |    55 |
| games/seasonal-target/web/TargetInput.tsx             |    248 |   236 |
| games/seasonal-target/web/boardFx.css                 |      0 |    80 |
| games/seasonal-target/web/fixtures.tsx                |    114 |   117 |
| games/seasonal-target/web/heat.css                    |    184 |   190 |
| games/seasonal-target/web/heat.ts                     |    170 |   174 |
| games/seasonal-target/web/hint.css                    |      0 |    48 |
| games/seasonal-target/web/index.ts                    |     39 |    47 |
| games/seasonal-target/web/input.test.tsx              |    238 |   250 |
| games/seasonal-target/web/measure.ts                  |     78 |    89 |
| games/seasonal-target/web/owner.test.tsx              |    111 |   113 |
| games/seasonal-target/web/panels.test.tsx             |    278 |   275 |
| games/seasonal-target/web/room.css                    |      0 |   243 |
| games/seasonal-target/web/room.test.tsx               |      0 |   131 |
| games/seasonal-target/web/slot.ts                     |      0 |    62 |
| games/seasonal-target/web/st.css                      |    191 |   214 |
| games/seasonal-target/web/tags.test.tsx               |    148 |   166 |
| games/seasonal-target/web/text.test.ts                |    169 |   171 |
| games/seasonal-target/web/text.ts                     |    154 |   180 |
| games/seasonal-target/web/tiles.css                   |    248 |   247 |
| games/seasonal-target/web/words.ts                    |    125 |   145 |
| knip.json                                             |      0 |    28 |
| ops/lib/website.sh                                    |    294 |   298 |
| ops/test/release-image.test.sh                        |    136 |   175 |
| ops/test/stub-app.py                                  |    114 |   123 |
| ops/test/stub-website.py                              |     93 |   101 |
| ops/test/website-cases.sh                             |    218 |   239 |
| packages/contracts/src/http/accountExport.ts          |    145 |   147 |
| packages/contracts/src/http/boards.ts                 |    115 |   118 |
| packages/contracts/src/http/play.ts                   |    254 |   259 |
| packages/game-sdk/src/index.ts                        |    108 |   110 |
| packages/game-sdk/src/web.ts                          |    247 |   278 |
| packages/guess-engine/src/board.test.ts               |      0 |   100 |
| packages/guess-engine/src/board.ts                    |      0 |   162 |
| packages/guess-engine/src/index.ts                    |     42 |    44 |
| packages/guess-engine/src/rules.ts                    |    129 |   138 |
| packages/guess-engine/src/state.ts                    |    126 |   130 |
| packages/guess-engine/src/tiers.ts                    |     53 |    66 |
| packages/ui/package.json                              |     21 |    26 |
| packages/ui/src/Bust.tsx                              |      0 |    37 |
| packages/ui/src/bust.css                              |      0 |    21 |
| packages/ui/src/index.ts                              |     24 |    46 |
| packages/ui/src/scene/CheerRow.tsx                    |      0 |    94 |
| packages/ui/src/scene/Figure.tsx                      |      0 |    66 |
| packages/ui/src/scene/FigureGroups.tsx                |      0 |   113 |
| packages/ui/src/scene/Podium.tsx                      |      0 |    62 |
| packages/ui/src/scene/SceneFrame.tsx                  |      0 |   139 |
| packages/ui/src/scene/SceneRanking.tsx                |      0 |   106 |
| packages/ui/src/scene/SceneTable.tsx                  |      0 |    34 |
| packages/ui/src/scene/SeatRing.tsx                    |      0 |   218 |
| packages/ui/src/scene/figure.css                      |      0 |   107 |
| packages/ui/src/scene/figureGroups.test.tsx           |      0 |    80 |
| packages/ui/src/scene/podium.css                      |      0 |   111 |
| packages/ui/src/scene/podium.test.tsx                 |      0 |    58 |
| packages/ui/src/scene/ringMath.test.ts                |      0 |   114 |
| packages/ui/src/scene/ringMath.ts                     |      0 |   131 |
| packages/ui/src/scene/room.css                        |      0 |    92 |
| packages/ui/src/scene/scene.css                       |      0 |   113 |
| packages/ui/src/scene/sceneFrame.css                  |      0 |   296 |
| packages/ui/src/scene/sceneFrame.test.tsx             |      0 |   172 |
| packages/ui/src/scene/seats.css                       |      0 |   188 |
| packages/ui/src/scene/useBox.ts                       |      0 |    65 |
| packages/ui/src/scene/useFlash.ts                     |      0 |    47 |
| packages/ui/src/scene/useSceneView.ts                 |      0 |    58 |

files: 304; code files over 300 lines: none
