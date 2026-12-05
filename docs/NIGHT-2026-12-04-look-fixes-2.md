# Mini Games: the owner's second look on `feat/production`, 2026-12-04

Written for the owner, who looks at `feat/production` (draft PR #62) afterwards. Owner decisions O188 to O191 (DECISIONS), technical decision T504. Build first, check once at the end; no merge, nothing on a server. The first round of look fixes is [NIGHT-2026-12-04-look-fixes.md](NIGHT-2026-12-04-look-fixes.md).

## Done (pushed)

1. **Lobby, match list and "Open a match"** (O188). Measured on the built preview as a host and a visitor before the fix: the list box was 99 px high at 1024x600 and scrolled with two matches (143 px of content); at 1920x950 the form scrolled by 6 px. Causes: the kit panel's 24 px padding and the stack's 16 px gaps in the lists, the empty-state line's 16 px margins, and the match-code row (label, field, Go) wrapping to three lines, which made the welcome box 225 px high. Now the boxes use the kit's space tokens, the code row stays one row (the box is 141 px), the empty-state line has no margin. After: the list never scrolls (441/441 px at 1920x950, 181/181 at 1024x600, 301/301 at 1280x720); the form scrolls only where it cannot fit (588 px of content in a 458 px box at 1280x720, none at 1920x950). `lobby/lobby.css`.
2. **Waiting page, chat placement** (O189). The waiting page is the lobby's page box (`.page-docked`, now one rule for both in `shell/pageFits.css`) around the kit's `DockedScreen`, through `DockedMatch` with `phase: 'waiting'`: the app header stays, the chat is the strip below (the phone's bar and sheet), the call's place is there too. For every game: a first run docked only the games that dock their chat, and journey 48 found Seasonal Target's waiting page scrolling at 1024x600 (the old height rules were gone); fixed in `0c1aebf`. The page moved out of `MatchPage.tsx` into `match/WaitingPage.tsx` (file and function limits). The freed width goes to the waiting area (item 3).
3. **Waiting page, compact left box** (O190). `WaitingArea` is two parts, what the player does (state, pre-picks, team) and the players; in a wide window (`match/waiting.css`) they stand side by side, each scrolling inside itself only where its rows do not fit (`grid-auto-rows: max-content`, so a list never shrinks to one row; a Tab stop while it scrolls). Rows: the kit's dense-list gap (0.25 rem) and row floor (`--sk-floor-row`); selects keep 44 px. The pre-picks' rounds are a grid of columns (`games/mind-games/web/prefs.css`, the game's file): the six default rounds stand as 3 rows by 2 columns at 1920x950 and 1280x720 (140 px instead of 284 px), one column in the narrow box under the result.
4. **Mind Games result, Start now** (O191). The cause was `.next-round-start`'s negative margin, which takes the scale's room back from the row (journey 47): at the scale floor it reached 9 px into the 7 px gap above the countdown bar. It is at most half the gap now (6 px at the full scale). Journey 39 asserts that the button's box ends above the bar's.
5. **Docs**: O188 to O191 and T504 in DECISIONS, spec lines (02 §2: the lobby page and the waiting page; 02e §9), BACKLOG part two, OPEN.

The embed frame's rule moved: the `embedded` prop of `Lobby` is gone, `.embed-main .page-docked { height: auto }` in `embed/embed.css` does it for the lobby and the waiting page alike.

## Checks

- Locally while building: typecheck of `web`; lint of `apps/web/src/match`, `lobby`, `embed` and the two specs; unit tests of `lobby`, `chat`, `match`, `embed`, `shell` and `games/mind-games/web` (145 passed) and of `match` again after the second commit (56 passed). Measurements on the built preview (`preview:website`) at five sizes: lobby as a host and a visitor, waiting page as a player. One screenshot of the waiting page at 1920x950, looked at by the author: the strip below with the call's place, the prefs in two columns, the players at the right.
- Browser specs in Chromium, once each: `lobby`, `fit` (journey 48), `mindGamesPrePicks`, `mindGames`, `mindGamesSeries` (journey 39, with the new assertion), `website`, `embed`: 6 passed, 1 failed (Seasonal Target's waiting page, above); after the fix `fit`, `website`, `chat` passed.
- **Full runs: sweep 1**, [47377359398](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47377359398) on `0c1aebf`: the lobby as a visitor, a player and a host (the floor of one match whole), the waiting screens of every game, Mind Games (the result with Start now), Seasonal Target, Bomb Defusal and the admin areas passed. Failed: only the two known results at 844x480 16 px, Guess The Number 28 px and Safecracker 20 px past the screen (K138, a kit finding, unchanged). No fix, so no re-check.
- Draft PR CI: [47381023926](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47381023926) on `8637247` **red**, one job: `e2e-timing (settings)`, the embed spec's single sign-on test: it expects the frame to leave the loader's 480 px, but a frame only grows (its content is never shorter than its own window) and the compact lobby now fits 480 px with the few matches of a CI database; the local run had more matches in its database. The test now opens twelve matches first (aborted in `afterAll`) and expects more than 480 px; `17e1759`. [47383224409](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/47383224409) on `17e1759`: **green**, all jobs.

## Open questions, each with a proposal

1. The 28 and 20 px at 844x480 (kit finding): unchanged, proposal as in the v0.52 sheet (the kit's fallback subtracts the box's padding).
2. The waiting page of a game that does not dock its chat in the round (Seasonal Target) now has the strip too, as the lobby does. Proposal: keep (O189 says the waiting screen has the strip like the round, the result and the lobby; the round of that game keeps its panel).
3. On a phone the waiting page's area above the chat bar scrolls as the lobby's does, and the page does not. Proposal: keep.

## Kit findings

- None new.
