## LEDGER

apps/web/src/match/DockedMatch.tsx | read | S08-10
apps/web/src/match/EndMatch.tsx | read | S08-12
apps/web/src/match/GamePrefs.tsx | read | no finding
apps/web/src/match/HostMenu.tsx | read | S08-12
apps/web/src/match/JoinLeave.tsx | read | S08-12
apps/web/src/match/MatchPage.tsx | read | S08-10
apps/web/src/match/MatchSummary.tsx | read | S08-5
apps/web/src/match/NextRound.tsx | read | no finding
apps/web/src/match/ResultBar.tsx | read | no finding
apps/web/src/match/RunningControls.tsx | read | S08-11, S08-12
apps/web/src/match/SeriesStatus.tsx | read | S08-9, S08-12
apps/web/src/match/WaitingArea.tsx | read | S08-5, S08-12, S08-14
apps/web/src/match/WaitingPage.tsx | read | S08-10
apps/web/src/match/WebsiteSwitch.tsx | read | S08-12
apps/web/src/match/chatDock.test.tsx | read | no finding
apps/web/src/match/docked.css | read | S08-7, S08-8, S08-10
apps/web/src/match/dockedResult.test.ts | read | S08-15
apps/web/src/match/fieldState.test.tsx | read | no finding
apps/web/src/match/formHelp.ts | read | no finding
apps/web/src/match/forms.test.tsx | read | no finding
apps/web/src/match/heatwave.test.tsx | read | S08-15
apps/web/src/match/inactivityForms.test.tsx | read | S08-15
apps/web/src/match/match.css | read | S08-8, S08-10, S08-11, S08-13
apps/web/src/match/matchWaiting.css | read | S08-8, S08-11
apps/web/src/match/nextRound.css | read | no finding
apps/web/src/match/prefs.test.tsx | read | no finding
apps/web/src/match/roundFields.tsx | read | S08-11
apps/web/src/match/roundRequest.ts | read | no finding
apps/web/src/match/series.test.tsx | read | no finding
apps/web/src/match/sharedCall.ts | read | no finding
apps/web/src/match/summary.css | read | no finding
apps/web/src/match/summary.test.tsx | read | no finding
apps/web/src/match/waiting.css | read | S08-8
apps/web/src/match/waiting.test.tsx | read | no finding
apps/web/src/match/website.test.tsx | read | no finding
apps/web/src/noFixedColours.test.ts | read | S08-16
apps/web/src/round/ClosestToWinning.tsx | read | S08-4
apps/web/src/round/CooldownRing.tsx | read | S08-18
apps/web/src/round/FocusBar.tsx | read | no finding
apps/web/src/round/FocusPanel.tsx | read | no finding
apps/web/src/round/FocusShell.tsx | read | S08-14
apps/web/src/round/GuessLine.tsx | read | S08-11
apps/web/src/round/InactivityLine.tsx | read | no finding
apps/web/src/round/InfoParts.tsx | read | S08-19
apps/web/src/round/InputRow.tsx | read | S08-11
apps/web/src/round/MatchStandings.tsx | read | S08-4, S08-6
apps/web/src/round/OthersLine.tsx | read | S08-11
apps/web/src/round/PlayerName.tsx | read | no finding
apps/web/src/round/ResultParts.tsx | read | S08-2, S08-4, S08-6, S08-11
apps/web/src/round/ResultPieces.tsx | read | no finding
apps/web/src/round/ResultScreen.tsx | read | S08-1, S08-2
apps/web/src/round/ResultStage.tsx | read | S08-2
apps/web/src/round/ResultTeams.tsx | read | S08-5
apps/web/src/round/RoomResult.tsx | read | S08-1, S08-2, S08-3, S08-17

## FINDINGS

Security: no finding in this slice (no innerHTML, no secret handling; Proof shows the seed only once `state.seed` is set by the server; all calls go through `api`/`intent`).

### S08-1 [layouts]

- Where: apps/web/src/round/ResultScreen.tsx:6-17, 54-92, 98-138; apps/web/src/round/RoomResult.tsx:154-182
- Today: CORRECTION of the known item. In code `ResultScreen` has THREE layouts (its own header says so): `OwnResult` (own grid, ResultScreen.tsx:54), `RoomResult` (:101) and the kit `ResultFrame` (:108). `resultClosest.css` is not a fourth layout but a style variant of the ResultFrame path (imported :48; the card sets `data-closest`, ClosestToWinning.tsx:75). `resultOwnPhone.css` is the phone half of OwnResult. Each of the three re-wires the same parts (headline, Proof, Placings, TeamLine, Teams, MatchStandings, `next`) by hand: OwnResult uses RoundStandings and "Round history" `<details>`, RoomResult uses RoomPanels, ResultFrame uses slots. Each has its own fit mechanism (`useFitScale` with a different signature string: ResultScreen.tsx:64, 135; RoomResult.tsx:161-165) and its own CSS family (result*.css x6, roomResult*.css x6).
- Simpler: one result composition (head, stage, ranking, next, side) with the game choosing parts; one fit signature builder. Sources of variation (own result, room, board) become data on the game, not three trees.
- Owner sees a difference: no if done carefully (all three pictures must stay); high regression risk.
- Size: large

### S08-2 [duplication] [magic-number]

- Where: apps/web/src/round/ResultScreen.tsx:132; apps/web/src/round/RoomResult.tsx:157; apps/web/src/round/ResultStage.tsx:59 (`game.layout === 'board' || game.resultLayout === 'board'`); apps/web/src/round/ResultParts.tsx:34 (`TOP = 3`), RoomResult.tsx:66 (`PLACES = 3`), ResultStage.tsx:39 (`.slice(0, 3)`)
- Today: the "is this a board result" test is written three times; "top three" is three separate constants (placings table, panel floor, podium).
- Simpler: one `isBoardResult(game)` helper and one exported `TOP_PLACES`.
- Owner sees a difference: no
- Size: small

### S08-3 [dead-code]

- Where: apps/web/src/round/RoomResult.tsx:106 (type), :178 (`board={board}`)
- Today: `RoomLists` is passed and typed with `board` but never reads it (it destructures state, game, viewerKey, phone, lists).
- Simpler: drop the prop.
- Owner sees a difference: no
- Size: small

### S08-4 [ranking]

- Where: apps/web/src/round/MatchStandings.tsx:29-119; apps/web/src/round/ResultParts.tsx:100-251; apps/web/src/round/ClosestToWinning.tsx:39-110
- Today: CONFIRMED for the files in this slice. `MatchStandings` and `Placings` are two near-identical tables: same `<thead data-pin="top">`, same cell shapes (rank/place, `round-player` span, `PlayerName kept` with bust and "(you)" mark, numbers via `formatNumber`), same `round-table-wrap role=region tabIndex=0` wrapper (MatchStandings.tsx:61-66 vs ResultParts.tsx:187), same pinned-copy row. They differ in columns and in the wrapper (kit `ScrollBox` vs plain `div`; Wrap's `inPanel` flag exists only to switch that). MatchStandings imports `pinAttrs`/`rowAttrs` from ResultParts (:27), the wrong direction for a shared part. `ClosestToWinning` is a third list with its own rank/dot/name row (`round-closest-row`). (RoundStandings, SceneRanking, mind-games Standings are outside this slice.)
- Simpler: one `RankTable` (columns as data, row renderer, optional pin, wrapper chosen by the caller) used by standings and placings; `pinAttrs`/`rowAttrs` live next to it.
- Owner sees a difference: no
- Size: medium

### S08-5 [duplication]

- Where: apps/web/src/match/MatchSummary.tsx:52-67; apps/web/src/round/ResultTeams.tsx:43-60; apps/web/src/match/WaitingArea.tsx:63 (name clash only)
- Today: two components list team points with the same class `round-teams-result` and `SeasonIcon` + `teamName`. ResultTeams has a `points()` pluralising helper (ResultTeams.tsx:22); MatchSummary re-does it inline (`t.points === 1 ? 'point' : 'points'`, :61). A third, unrelated component is also called `Teams` (team picker in WaitingArea).
- Simpler: MatchSummary uses the ResultTeams list (heading and extra text as props); rename the picker `TeamPicker`.
- Owner sees a difference: no (the wording differs a little today: "Team result" with players count vs "Teams over the match"; keep as props)
- Size: small

### S08-6 [kit-overlap] [FOR THE KIT]

- Where: apps/web/src/round/ResultParts.tsx:83-95, 184-199; apps/web/src/round/MatchStandings.tsx:85-110
- Today: to pin the viewer's row the game renders every own row twice (`copy` prop, `pinAttrs` with `data-sk-own-pin`, `aria-hidden`), duplicating the cells in both tables. Confirmed as the known "data-sk-own-pin copies". The kit documents this protocol (node_modules/@seasonal/kit/dist/ownPin.d.ts: "the game renders a copy"), so it is allowed, but it forces the copy logic into each table.
- Simpler: FOR THE KIT: a kit helper (table body wrapper or row component) that clones the `data-sk-own` row itself, so a game marks one row only. Until then no workaround.
- Owner sees a difference: no
- Size: medium

### S08-7 [kit-overlap] [layouts] [FOR THE KIT]

- Where: apps/web/src/match/docked.css:123-130 (`.shell-main.shell-main:has(.match-docked)`), :158-161, :166-169, :182-195 (`:has(.round-live[data-layout=...])`, `:has(> .sk-start-card)`)
- Today: CONFIRMED. The page padding rule doubles the class (`.shell-main.shell-main`) purely to win specificity over shell.css, and selects the parent from its child with `:has()`. Four phone rules decide whether `.match-live` flexes by looking for a child's `data-layout` (scene, split) or for the kit's `.sk-start-card`, i.e. our CSS rebuilds, per view, what the kit dock (`DockedScreen`/`sk-docked-main`) should decide ("main takes the height left, content fits or scrolls"). Rules touch `.sk-docked-main`, `.sk-start-card` (kit classes) from our file.
- Simpler: FOR THE KIT: DockedScreen offers "main content fills the height / scrolls inside itself" as a documented state (or a prop on the child), so the game states "this view is one screen" in one place; the shell padding becomes a kit/shell variable, no doubled selector, no `:has`.
- Owner sees a difference: no
- Size: medium

### S08-8 [patch-on-patch] [layouts]

- Where: apps/web/src/match/waiting.css:24-27, 64-68, 136-152; apps/web/src/match/docked.css:82-98; apps/web/src/match/match.css:121-125 vs apps/web/src/match/matchWaiting.css:85-88
- Today: `.match-waiting-main`/`-players` change `display` four times (contents at :24, grid at :64 for the room, grid at :136 on a desktop, flex at :149 on a desktop), each a later patch overriding the earlier; docked.css re-sets the same two classes again (`display: grid` at :92 and flex on `.match-waiting` at :82). `.match-side .round-chat` gets `height: 20rem` (matchWaiting.css:85) and, for the same element on the same page, `flex: 1 1 auto; height: auto; min-height: 12rem` (match.css:121).
- Simpler: decide the waiting area's layout once per view (one column / two columns) with one rule set; one rule for the round chat.
- Owner sees a difference: no if the same views result
- Size: medium

### S08-9 [dead-code]

- Where: apps/web/src/match/SeriesStatus.tsx:81
- Today: the host's "Start next round now" uses `className="smg-button"`; no CSS or other file defines `smg-button` (all other buttons use `sk-btn`).
- Simpler: `sk-btn` like `Start now` (:113).
- Owner sees a difference: possibly yes (the button may be unstyled today; not verified in a picture).
- Size: small

### S08-10 [two-mechanisms] [dead-code]

- Where: apps/web/src/match/MatchPage.tsx:124-137, 163-164, 177, 190-264; apps/web/src/match/DockedMatch.tsx:83-86; apps/web/src/match/WaitingPage.tsx:37-57; apps/web/src/match/docked.css:59-118; apps/web/src/match/match.css:91-125
- Today: two ways to place the match chat: `chatDock` 'below' (DockedMatch) and 'panel' (chat as a panel in the round bar and a `RoundChat` column beside the result). All five games set `chatDock: 'below'` (games/*/src/module.ts), and comments say "none today" (match.css:91, MatchPage.tsx:132 "no game today"). The 'panel' path still carries `docked` branches in `MatchView`, `PhaseBody.outer()` (class names `focus-mode one-screen` added in a second place, unlike DockedMatch's own className), `AfterView`'s `ownAfter`, `Side`'s `chat`/`RoundChat`, the desktop two-column `.match-after` grid and `.match-result-page.one-screen` rules. Two further result-in-docked variants (`match-after--docked` vs `:not(.match-after--docked)`) exist for the same reason. UNSURE whether spec 07 §2 / the contract (`'panel' | 'below'`, packages/contracts/src/http/play.ts:39) must keep the panel mode for future games.
- Simpler: if 'panel' is not required, remove it from MatchPage/Side/CSS and from the contract (a decision for the owner); else mark it as spec-only.
- Owner sees a difference: no (no game uses it)
- Size: large

### S08-11 [stale-comment]

- Where: apps/web/src/match/RunningControls.tsx:9 ("Moved from ./HostMenu unchanged"); apps/web/src/match/match.css:11-14 and matchWaiting.css:6-8 ("moved out to keep each file under the size limit; its rules are unchanged and in the same order"); apps/web/src/round/GuessLine.tsx:28-30; OthersLine.tsx:12-13; ResultParts.tsx:19; InputRow.tsx:20-21 ("Moved out of ./... to keep each file under the size limit"); apps/web/src/match/roundFields.tsx:71-75 (the doc comment of `Field` sits above `shownOf`) and :254-256 (comment of HostFields split in two)
- Today: file headers record change history and the 300-line split instead of the responsibility; the CSS split is by size, so a rule's place is arbitrary (match.css vs matchWaiting.css, both about the waiting area/host menu).
- Simpler: delete the history sentences; split match.css/matchWaiting.css by responsibility (result bar / head / waiting area / host menu); put each comment on its function.
- Owner sees a difference: no
- Size: small

### S08-12 [duplication]

- Where: apps/web/src/match/EndMatch.tsx:33-42; JoinLeave.tsx:36-44; RunningControls.tsx:32-37; WebsiteSwitch.tsx:27-36; WaitingArea.tsx:66-70; HostMenu.tsx:82-95; SeriesStatus.tsx:41-48
- Today: seven times "call the API or the socket, turn the refusal into plain words (`codeText`), keep a `problem` state, then reload/close", each a bit different (SeriesStatus swallows the error with `.catch(() => undefined)`, so a refused "Start now" shows nothing; WebsiteSwitch shows one fixed sentence instead of `codeText`; JoinLeave and EndMatch fall back to 'That did not work.' as two copies).
- Simpler: one `useAction` hook (busy, problem, run) used by all; one fallback sentence.
- Owner sees a difference: yes, small (a refused Start now would show its sentence; the website switch would name the cause).
- Size: medium

### S08-13 [magic-number] [kit-overlap]

- Where: apps/web/src/match/match.css:78, 128
- Today: our CSS defines `--sk-result-top` (kit namespace; CLAUDE.md says our code does not write `--sk-*`) as `calc(44px + 3 * var(--sk-space-1))` and `calc(52px + 3 * ...)`. 44px is `--sk-hit-target` (used as the bar's max-height at :139); 52px has no source. Its readers: match.css:115 and, as a fallback only, apps/web/src/round/result.css:34 behind the kit's own measured `--sk-result-box` (comment there: measured by the kit since v0.52.1). The fallback is likely dead.
- Simpler: use `--sk-hit-target` for the 44; drop the fallback and the variable if `--sk-result-box` always exists; otherwise rename it `--smg-result-top`.
- Owner sees a difference: no
- Size: small

### S08-14 [two-mechanisms] [kit-overlap] [FOR THE KIT]

- Where: apps/web/src/round/FocusShell.tsx:125-135; apps/web/src/match/WaitingArea.tsx:192-194, 212; apps/web/src/match/MatchPage.tsx:246-257; apps/web/src/components/useScrollingBox.ts (read-through only)
- Today: three ways to make a box "scroll with More below and a Tab stop": the kit `ScrollBox` (MatchPage), our `useScrollingBox` callback ref plus a hand-written class `sk-scroll-box` on a `div` (WaitingArea:212; the hook's own header says `ScrollBox` does the same for a div), and in FocusShell the class is written by hand (`'round-live sk-scroll-box'`, :135) and `useScrollHint` is switched off by passing a dummy `unwatched` ref (:127-129). Our code writes a `.sk-*` class itself.
- Simpler: WaitingArea uses `ScrollBox`. FOR THE KIT: `useScrollHint(ref, enabled)` (or accepting null) so no dummy ref is needed; no workaround planned.
- Owner sees a difference: no
- Size: small

### S08-15 [tests]

- Where: apps/web/src/match/dockedResult.test.ts:15-58; apps/web/src/match/heatwave.test.tsx:24-75; apps/web/src/match/inactivityForms.test.tsx:30-82
- Today: dockedResult.test reads docked.css as text and matches rule strings with `indexOf`/regex, so it pins selector spelling (it breaks when the doubled selectors of S08-7 are simplified) and tests no behaviour. heatwave.test and inactivityForms.test each build the same `match` document, the same `HostConsole` render helper and the same `vi.mock('../shell/http.js')` shape (fixtures also repeated in prefs/series/summary/waiting tests as full `MatchDetailsView` literals).
- Simpler: one shared `fakeMatch()`/`renderHostConsole()` in `../round/fakes`; replace the CSS-text test by a browser/e2e check or delete it with S08-7.
- Owner sees a difference: no
- Size: small

### S08-16 [kit-overlap] [tests] [FOR THE KIT]

- Where: apps/web/src/noFixedColours.test.ts:22-40, 48-52
- Today: the file copies a directory walker ("the kit's own walker is not exported", :32) and adds its own `rgb()/rgba()` scan, because `findFixedColours` finds hex only; the token file is filtered twice (walker `TOKENS` :29 and `!/tokens\.css:\d+ /` :45).
- Simpler: FOR THE KIT: export the walker and let `findFixedColours` also report `rgb()/rgba()` (with an allowed-file option); then this test is two lines.
- Owner sees a difference: no
- Size: small

### S08-17 [patch-on-patch]

- Where: apps/web/src/round/RoomResult.tsx:132-134
- Today: the page passes `next` as an opaque element and RoomResult injects `area: true` into it with `cloneElement` after `isValidElement` (a `Side` element, apps/web/src/match/MatchPage.tsx:120); the contract between the two is a prop name known to neither type.
- Simpler: `next` becomes a render function `(area: boolean) => ReactNode`, or MatchPage passes `area` directly.
- Owner sees a difference: no
- Size: small

### S08-18 [dead-code]

- Where: apps/web/src/round/CooldownRing.tsx:40-41
- Today: `data-cooldown-ms` exists "for the tests: the bar no longer shows it", a test hook in production markup. Also `R = 26` and the 64 viewBox are bare numbers in the SVG (:25, 43, 56).
- Simpler: drop the attribute (tests read the ring's timer label) or keep it named `data-testid` style; derive the sizes from one constant.
- Owner sees a difference: no
- Size: small

### S08-19 [duplication]

- Where: apps/web/src/round/InfoParts.tsx:80-91 and :136-140; apps/web/src/round/InfoParts.tsx:42 vs apps/web/src/round/ResultPieces.tsx:59
- Today: the special's sentence (`<strong>{SPECIALS[season].name}:</strong> {rule}`) is written twice (desktop line and phone sheet); two different exported components are both called `GamePart` (round info panel vs result part).
- Simpler: `SpecialLine` takes a className and serves both; rename to `RoundGamePanel` / `ResultGamePart`.
- Owner sees a difference: no
- Size: small
