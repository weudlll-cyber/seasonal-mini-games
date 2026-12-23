# Night sheet, 2026-12-05: the owner's third look at `feat/production`

Written for the owner, who looks at `feat/production` (draft PR #62) afterwards. Owner decisions O192 to O196 (DECISIONS). Build first, check once at the end; no merge, nothing on a server. Earlier rounds: [NIGHT-2026-12-04-look-fixes.md](NIGHT-2026-12-04-look-fixes.md), [NIGHT-2026-12-04-look-fixes-2.md](NIGHT-2026-12-04-look-fixes-2.md).

## What was done

1. **The strip at the bottom edge** (O192). Cause, found by measuring the box chain at 1920 × 950 in the preview: `.page-docked` was `calc(100dvh - 9rem)` (`shell/pageFits.css`), a guessed sum for the header (65 px), the padding and the build badge (21 px). The real sum was 110 px, so the strip ended at 887 px and the badge began at 929 px: 42 px empty on the lobby and the waiting page, and with the docked match page's 20 px padding under the strip 41 px with the badge. The page is now a flex column: `#root` is one screen high, the main column fills what the header and the badge leave, `.page-docked` fills the main column (measured: the strip ends at 921 px, the 8 px padding and the badge follow). The docked match page (round, result, pause) has 8 px under the strip, not 20 px (`match/docked.css`). Not a kit finding: the kit's dock fills the height it is given (`flex: 1` in `.sk-docked`); the fixed sum was this repository's. In a host's frame (`.embed-main`) nothing changes (the page is as high as its content).
2. **"Hide my switches" beside "Your pre-picks"** (O193): `PrefsPanel.tsx` has the box in the head row (wrapping under the heading in a narrow box). Measured with six rounds at 1920 × 950 and 1280 × 720: two columns of three, the list 140/140 px, no scroll bar in the list nor in the left part.
3. **"Leave match" / "Join match" in the head row** (O194): `WaitingPage.tsx` renders `JoinLeave` in the match head, after the chips and before the host menu. Beside a result the button is still the column's first row.
4. **Mind Games result, pre-picks panel** (O195): measured on a played first result (five rounds left): at 1920 × 950 the panel is 455 px high with its list 236/236, at 1280 × 720 331 px and 236/236, no bar. Only at 1024 × 600, outside the three sizes asked for, the list scrolls by 10 px (232/222). No rule had to change.
5. **Scroll bars on every screen** (O196): see the list below. One bar was not needed and is removed.
6. **Docs**: O192 to O196 in DECISIONS, spec lines (02 §2 waiting page; 02e §7 and §9), BACKLOG part two, OPEN.

## The walk (item 5)

By hand against the website-mode preview (its own database, not the owner's), signed in as the three preview members, with matches made by the Quick Test (fixed seed `scan`): the lobby (host, player), Quick Test, leaderboard, account, and for each of the five games the waiting page (as a player and as the host) and the page of a running round (which for the list games and Seasonal Target was already the result when the page was read, the bots solve a round within seconds); Mind Games' waiting page as a viewer. A box counts when its computed overflow is `auto` or `scroll` and its content is higher or wider than its box. The admin app and the other games' results at all sizes are the sweep's; they were not walked by hand.

Boxes that show a bar, with the reason:

| Screen                                           | Size                    | Box                                        | Content / box (px)               | Reason                                                                                                       |
| ------------------------------------------------ | ----------------------- | ------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Lobby as host, Quick Test                        | 1280 × 720              | the "Open a match" form                    | 588 / 492                        | the form's rows do not fit the column down to the strip: 96 px too many                                      |
| Lobby, Quick Test (as host)                      | 390 × 844               | the area above the chat                    | 929 / 589                        | a phone: the screen is the content, the only part that scrolls (docked.css)                                  |
| Lobby (host)                                     | 390 × 844               | the same, **sideways**                     | 376 / 343                        | not needed: **fixed** (O196), the grid track took the code field's own width                                 |
| Waiting pages of the four non-Mind games         | 390 × 844               | the area above the chat                    | 775 / 535                        | a phone, as above                                                                                            |
| Waiting page of Mind Games                       | 390 × 844               | the area above the chat                    | 754 / 535                        | a phone, as above                                                                                            |
| Result of Safecracker, Bomb Defusal (list games) | 1920 × 950              | the result with the waiting area beside it | 889 / 635                        | O110: the long result scrolls as one area inside the height above the chat                                   |
| The same, and Guess The Number                   | 1280 × 720              | the same                                   | 889 / 503                        | the same, 386 px too many                                                                                    |
| Result of Seasonal Target                        | 1920 × 950 / 1280 × 720 | the result                                 | 1468 / 861 and 1238 / 631        | the result's rows and the waiting area under it; this game keeps its own panel, not the strip                |
| Results of the four non-Mind games               | 390 × 844               | the area above the chat                    | 1542 / 705                       | a phone                                                                                                      |
| Result of Seasonal Target                        | 390 × 844               | the result, its reveal and its placings    | 1887 / 755, 387 / 322, 260 / 215 | a phone; the reveal and the placings scroll in their own boxes (K138: the first three placings stay in view) |
| Account                                          | 1280 × 720              | the page                                   | 786 / 720                        | a long form page; the page scrolls, no box does                                                              |
| Mind Games result, pre-picks list                | 1024 × 600              | the list                                   | 232 / 222                        | not one of the three sizes; 10 px                                                                            |

Everywhere else (the waiting pages at 1920 × 950 and 1280 × 720, the leaderboard, Mind Games' round, the lobby at 1920 × 950) no box shows a bar.

## Checks

The sweep (one full run, `sweep.yml` on the branch, run 47446505016, started once at the end) found only the two K138 findings that stood before this task (Guess The Number and Safecracker, result at 844 × 480, 28 and 20 px; the first part's head, floor and three rows need 283 of 323 px): five of the seven tests pass, among them Mind Games and Seasonal Target. No finding is new, so nothing was re-checked. The unit tests of `apps/web/src/match`, `apps/web/src/lobby` and `games/mind-games/web` pass locally (121 tests). The full checks run on GitHub: the draft PR's CI and, once, the sweep.

## Not done

- **The addendum on Seasonal Target's round with the docked strip** (the measurement: the board's drawn size before and after, the page scroll, the smallest ring's hit area against 44 px) was not made: it was the piece that falls first. Nothing of it is in the tree. Proposal: ask for it again as a task of its own; the measurement needs a throw-away change to the game's `chatDock` and a played round at both fonts.

## Open questions, each with a proposal

1. The host's "Open a match" form at 1280 × 720 needs 96 px more than its column has, so its own bar shows (the rows, not a box that could grow). Proposal: keep the bar, or fold the form's rarely used fields behind a "More settings" line; the owner decides.
2. A list game's result with the waiting area beside it scrolls as one area (O110) at 1280 × 720 by 386 px. Proposal: keep (the standings and the player rows are what do not fit; the first three placings stay in view by K138).

## Decided afterwards (2026-12-05)

1. Decided (O198): the host form's rarely used fields went behind "More settings"; closed it fits at 1280 × 720 and 1920 × 950.
2. Decided (O199): the list games' result keeps scrolling in its box.
3. The Seasonal Target docked-chat measurement moves to the later Mind Games table-look task (OPEN).
