## LEDGER

apps/web/src/round/roundMarks.css | read | S10-3
apps/web/src/round/roundRows.css | read | S10-3, S10-4
apps/web/src/round/roundScene.css | read | S10-1, S10-2, S10-3
apps/web/src/round/roundSpecials.css | read | S10-3
apps/web/src/round/roundSplit.css | read | S10-1, S10-2, S10-4
apps/web/src/round/roundText.ts | read | S10-5
apps/web/src/round/rows.test.tsx | read | S10-11
apps/web/src/round/seasonless.test.tsx | read | no finding
apps/web/src/round/steps.test.tsx | read | no finding
apps/web/src/round/tags.test.tsx | read | no finding
apps/web/src/round/useComposition.ts | read | no finding
apps/web/src/season/TeamIcon.tsx | read | no finding
apps/web/src/season/season.ts | read | S10-6
apps/web/src/shell/AppShell.tsx | read | S10-7, S10-8
apps/web/src/shell/BuildBadge.tsx | read | S10-10
apps/web/src/shell/DemoMatch.tsx | read | no finding
apps/web/src/shell/DevTools.tsx | read | no finding
apps/web/src/shell/QuickTest.tsx | read | S10-9
apps/web/src/shell/RootErrorBoundary.tsx | read | S10-12
apps/web/src/shell/buildBadge.css | read | S10-13
apps/web/src/shell/buildBadge.test.tsx | read | no finding
apps/web/src/shell/crashScreen.css | read | S10-14
apps/web/src/shell/handoffLanding.ts | read | S10-15
apps/web/src/shell/http.test.ts | read | no finding
apps/web/src/shell/http.ts | read | no finding
apps/web/src/shell/pageErrorLog.ts | read | S10-15
apps/web/src/shell/quickTest.test.tsx | read | no finding
apps/web/src/shell/quickTestSettings.tsx | read | S10-9
apps/web/src/shell/quickTestSwitches.tsx | read | no finding
apps/web/src/shell/rootErrorBoundary.test.tsx | read | no finding
apps/web/src/shell/router.ts | read | no finding
apps/web/src/shell/session.tsx | read | S10-7
apps/web/src/shell/shell.css | read | S10-13
apps/web/src/shell/shell.test.tsx | read | S10-11
apps/web/src/shell/useDockedPage.ts | read | S10-12, S10-13
apps/web/src/shell/website.test.tsx | read | S10-11
apps/web/src/shell/websiteWay.test.tsx | read | S10-11
apps/web/tsconfig.json | read | no finding
apps/web/vite.config.ts | read | S10-3
assets/README.md | read | no finding
assets/brand/colors.md | read | S10-16
docs/BACKLOG.md | read | S10-17

## FINDINGS

### S10-1 [layouts] [patch-on-patch]

- Where: apps/web/src/round/roundSplit.css:77-96 and apps/web/src/round/roundScene.css:126-147; roundSplit.css:47-67 and roundScene.css:27-44.
- Today: Confirms "three round layouts" (round.css is outside this slice; roundSplit.css and roundScene.css are the other two). Both files hand-write the same three-rule subgrid chain (`.round-stage` and its child get `grid-row`/`grid-column`/`display:grid`/`subgrid`, the child resets to `1 / -1`, the game's parts are placed by `:first-child`/`:nth-child(2)` in split and by `data-scene-row` in scene). Both also redeclare `grid-template-columns/rows/areas` for desktop and for desktop-with-panel, with `[data-panel]` adding a second column.
- Simpler: one shared "stage as subgrid" rule keyed by a data attribute; one place for the panel column. Split could use the `data-scene-row` marks like scene (the `:first-child`/`:nth-child(2)` coupling is positional).
- Owner sees a difference: no.
- Size: medium.

### S10-2 [kit-overlap] [FOR THE KIT?]

- Where: apps/web/src/round/roundSplit.css:224-228 (`.round-live[data-layout='split'] .sk-panel { background: transparent; border: 0; box-shadow: none }`); roundScene.css:121-124, 113-115 (selectors on kit class `.sk-start-card`); roundScene.css:166 (`.focus-panel`, ours).
- Today: our CSS overrides the kit's `.sk-panel` look inside the split layout. CLAUDE.md says our code does not override kit classes (`.sk-*`). Selecting `.sk-start-card` only to read state (`:has`) is a lesser case.
- Simpler: the kit could offer a documented "frameless" panel variant (or a token such as `--sk-panel-bg`), so the game sets one documented value instead of overriding the class. Not proposing a workaround.
- Owner sees a difference: no.
- Size: small.

### S10-3 [stale-comment] [patch-on-patch]

- Where: roundMarks.css:10 ("Moved out of the list's styles (now ./roundRows.css) to keep each file under the size limit"); roundSpecials.css:12-13 ("Moved here from ./round.css to keep each file under the size limit"); roundScene.css:1-26 and 94-118 (header and comments carry history: O208, O211, O227, O235, O239, T394, "round 16, Q1", "round 22", kit v0.60.3 / v0.60.4 probe); roundRows.css:6-14 (header lists T75, T115, T150, T261, O214 N4, K177); roundSplit.css:1-25; vite.config.ts:11-14 ("build target is modern browsers only (ES2023 lib)": there is no `build.target` in this config, the claim is only the tsconfig lib; unsure).
- Today: file headers explain how the file came to be (moved out of another file, which decision added which line) instead of what it is. Several reference ticket and round numbers in running comments; the roundMarks header even carries an over-long line.
- Simpler: headers describe the present rule only; history lives in DECISIONS. Delete the "moved from" sentences.
- Owner sees a difference: no.
- Size: small.

### S10-4 [patch-on-patch] [two-mechanisms]

- Where: apps/web/src/round/roundRows.css:62-69 and 210-216; roundSplit.css:204-213 (`.round-who`); roundRows.css:202-208 (phone `.round-who` min-width).
- Today: the name of a row is styled in three layers: `.round-who` (flex, `max-width: 50%`, `white-space: normal`), then `.round-who.smg-kept-name` (undoes `min-width`, `align-self: flex-end` because "its first baseline is a hidden copy's"), then split's `.round-column .round-who` (`inline-grid`, `max-width: calc(100% - 0.7rem - 0.3 * var(--u) - 0.3em)`, which hard-codes the dot width 0.7rem from `.round-dot`). The comment in roundRows.css:60 says the log's name is KeptName, so the plain `.round-who` rules (wrap, break-word) only serve ClosestToWinning. The `0.7rem` dot width appears in roundRows.css:102 (`calc(0.7rem + 0.5rem)`), :174 and roundSplit.css:210: a magic number repeated, not a variable.
- Simpler: one `--round-dot` size variable; the plain-span name for ClosestToWinning gets its own class so the log's KeptName needs no overrides.
- Owner sees a difference: no.
- Size: small.

### S10-5 [duplication]

- Where: apps/web/src/round/roundText.ts:124-128 (`firstSolve`) against :106-114 (`actionWords`/`actionCount`).
- Today: `firstSolve` spells `guesses === 1 ? 'guess' : 'guesses'` itself while `actionCount` exists; they differ only in `formatNumber` vs `String` for the count (a 1 000+ guess count would print differently). `seconds()` (:91) is a third small duration formatter besides the kit's `clockText`.
- Simpler: use one count helper (with `formatNumber`). Unsure whether `seconds` can use a kit formatter.
- Owner sees a difference: no (only for counts of 1 000 or more).
- Size: small.

### S10-6 [dead-code]

- Where: apps/web/src/season/season.ts:40-41 (`NO_SPECIAL`).
- Today: exported, no importer anywhere in apps, games or packages (grep over ts/tsx, tests included; only SPECIALS, seasonColor, teamName, SEASON_NAMES are used).
- Simpler: delete.
- Owner sees a difference: no.
- Size: small.

### S10-7 [two-mechanisms]

- Where: apps/web/src/shell/session.tsx:137-143 (`useWebsiteMode`), :159 (`needed = session?.authMode === 'website' ...`); apps/web/src/shell/AppShell.tsx:179 (`useSession().session?.authMode === 'website'`).
- Today: "is this page in website mode" is decided three ways. `useWebsiteMode` falls back to the page address (`/games/...`) while the session is unknown; AppShell's `AccountScreen` and `useWatchSession` read `authMode` only. Under the website path, while the session is still loading (`session === null`), the header already shows the website back link but `#/sign-in` renders the local `<SignIn />` form until the session answers (code reading; not run).
- Simpler: `AccountScreen` uses `useWebsiteMode()`; one definition in session.tsx.
- Owner sees a difference: yes, possibly a brief wrong sign-in form under the website address on a slow session load (unverified).
- Size: small.

### S10-8 [two-mechanisms] [magic-number]

- Where: apps/web/src/shell/AppShell.tsx:54-60 and :143; apps/web/src/main.tsx:70; apps/web/src/lobby/Lobby.tsx:43 (outside slice, seen by grep); apps/web/src/shell/BuildBadge.tsx:64,70 and pageErrorLog.ts:33 (`import.meta.env.DEV`).
- Today: the condition `import.meta.env.DEV || import.meta.env.VITE_SMG_DEMO === '1'` is written in three files and also passed down as the `dev` prop (AppShell, Lobby). AppShell then tests the flag twice: when loading `QuickTest` (flag) and when routing (`dev && QuickTest !== null`). Other files test `import.meta.env.DEV` alone (build badge branch, error posting), which is a third meaning ("real dev build").
- Simpler: one exported constant `DEV_TOOLS`/`DEMO` module; no `dev` prop. The QuickTest header comments "Development builds only" (QuickTest.tsx:21, quickTestSettings.tsx:14, quickTestSwitches.tsx:8) are stale for the demo build.
- Owner sees a difference: no.
- Size: small.

### S10-9 [magic-number] [patch-on-patch]

- Where: apps/web/src/shell/QuickTest.tsx:190-194 (`KEYS.slice(0, 1)`, `KEYS.slice(1, 2)`, `KEYS.slice(2)`); apps/web/src/shell/quickTestSettings.tsx:35-49 (`KEYS`, `START`), :130-137 (`bodyOf`).
- Today: the form places platform settings by array position (secretMode, then season is inserted, then feedbackVisibility, then the rest), so reordering `KEYS` silently moves fields. `START` holds Guess-The-Number's own keys (`round.rangeLow`, `rangeHigh`, `rangeVisible`, `comments`) inside the platform shell, though the comment says they are "starting values where they differ". `bodyOf` reads `values['round.secretMode']` and `values['round.cooldownS']` directly but others via `valueOf` (default fallback): two ways of reading a value in one function. `PhasedFields` and the main form repeat the same field assembly.
- Simpler: name the groups (`BEFORE_SEASON`, `AFTER_SEASON`) instead of slices; the game's starting values from its definitions' defaults (the code already falls back to `def.default`); one value reader.
- Owner sees a difference: no.
- Size: small.

### S10-10 [security] [other]

- Where: apps/web/src/shell/BuildBadge.tsx:36-43.
- Today: `pageBuild()` runs `JSON.parse` on the meta tag with no try/catch, and `RootErrorBoundary` renders `BuildBadge` in the crash screen. A malformed meta (not a security hole: the meta is written by the build) would make the crash screen itself throw, giving the blank page the boundary exists to prevent.
- Simpler: try/catch falling back to the "unknown" record.
- Owner sees a difference: no.
- Size: small.

### S10-11 [tests] [duplication]

- Where: apps/web/src/shell/shell.test.tsx:31-68 and :191-196; apps/web/src/shell/website.test.tsx:43-92; apps/web/src/shell/websiteWay.test.tsx:34-40; apps/web/src/round/rows.test.tsx:29-32, 69, 98-118.
- Today: the `matchMedia` stub appears four times (shell.test twice, website.test once, plus once per session helper), `renderShell` and the "settle with four event-loop turns" loop are copied across shell.test, website.test and websiteWay.test; each file builds its own `fetch` stub for `/session`. rows.test.tsx tests CSS by reading roundRows.css as text and matching exact selector strings such as `.round-row[data-own='true']:not([data-solo]) {` (a reformat breaks it) and copies the Windows `import.meta.url` path trick from noFixedColours.test.ts. The tests cannot see layout (jsdom), so the real guard is the e2e/review pictures.
- Simpler: a shared `shell/testKit.ts` (fetch stub, matchMedia stub, `settle`); a CSS-text helper shared with noFixedColours.test.ts.
- Owner sees a difference: no.
- Size: small.

### S10-12 [kit-overlap] [FOR THE KIT?]

- Where: apps/web/src/shell/useDockedPage.ts:17-26; apps/web/src/shell/RootErrorBoundary.tsx:11-12.
- Today: our code adds and removes the kit's class `sk-docked-page` on `#root` (CLAUDE.md: a game sets only what the kit documents; this one is stated in the header as the kit's v0.65.0 mechanism, so likely documented, unsure). The guard `root.querySelector(':scope > .shell-main')` is there because in the embed frame the page must not take it. RootErrorBoundary notes that "the kit offers no boundary".
- Simpler: for the kit: the docked screen could mark its page itself (it knows it is mounted); an app-root error boundary with the crash screen could be a kit part, since every Seasonal game needs the same one.
- Owner sees a difference: no.
- Size: small.

### S10-13 [two-mechanisms] [config/ops]

- Where: apps/web/src/shell/buildBadge.css:16-20 (`#root { display:flex; column; min-height }`); apps/web/src/shell/shell.css:44-48 (`#root:has(.one-screen)`: flex column, `height`), :52-62; useDockedPage.ts:21 (`sk-docked-page` on `#root`); shell.css:24-30.
- Today: the height of `#root` is decided by three mechanisms in three places: the badge's flex column in buildBadge.css (a badge stylesheet owning the page frame), the `.one-screen` :has rule, and the kit's docked class. shell.css:24-27 carries a CI run number and a measured pixel story as a comment on a one-line `--sk-dock-strip-height: 116px` (kit-documented property).
- Simpler: one page-frame rule (shell.css) with the badge as an ordinary last child; the CI number out of the comment.
- Owner sees a difference: no.
- Size: medium (touches the page height chain; BACKLOG line 8 records that removing such lines made pictures worse, so needs the pictures).

### S10-14 [config/ops] [magic-number]

- Where: apps/web/src/shell/crashScreen.css:12-21.
- Today: `var(--sk-bg, Canvas)` and `var(--sk-text, CanvasText)` use names that appear nowhere in the repo's CSS (the game's tokens are `--sk-color-*`); I found no definition in the kit source I could grep either (unsure: kit is large, search partial), so the fallback to the browser's Canvas probably always wins and the crash screen ignores the dark/light theme the header claims. Literal `12px`, `24px`, `100vh` instead of space tokens and the page's visible-height variable.
- Simpler: `--sk-color-surface`/`--sk-color-text` and space tokens.
- Owner sees a difference: yes, only on the crash screen (theme colours).
- Size: small.

### S10-15 [security]

- Where: apps/web/src/shell/handoffLanding.ts:19-24; apps/web/src/shell/pageErrorLog.ts:34-43.
- Today: handoffLanding clears the address before use (good) but `decodeURIComponent(token)` on a malformed escape throws inside the async function, outside the `.catch`, so the call rejects (caller in main.tsx not in my slice; unsure it is caught). pageErrorLog sends `window.location.href` (first 300 characters) to the server's dev route in development builds only; a URL carrying a token would reach the log, but the landing clears `#token` first, so no leak today. No secret is logged otherwise.
- Simpler: wrap the decode in the existing catch (move it inside the promise chain).
- Owner sees a difference: no.
- Size: small.

### S10-16 [docs] [duplication]

- Where: assets/brand/colors.md:5-12; assets/README.md:13-15.
- Today: colors.md lists the four season hex values and the on-season `#12161c`; these hex values appear nowhere in packages/ui or apps/web CSS (the tokens come from the kit), so the file is a copy of the kit's values that can drift. README says the file's origin is the website's tokens.css, not this repo.
- Simpler: point to the kit's token file instead of repeating values (or delete colors.md).
- Owner sees a difference: no.
- Size: small.

### S10-17 [docs] [stale-comment]

- Where: docs/BACKLOG.md:5 (heading "Kit v0.67.0 adopted") against CLAUDE.md (pinned kit v0.67.6) and BACKLOG.md:63 (v0.67.6); :31 ("knip: red on master until the merge of 2026-12-22" is a past event with no open action); :24-30 (nightly numbers and run ids of 2026-12-25, a report pasted into the "one open list").
- Today: the heading names an older kit tag than the one in use; the knip line states a resolved condition; the nightly section is run data, not open items. All referenced files in the backlog exist (useBox.ts, measure.ts, FlightBand.tsx, e2e/review/measure.ts, PROD-READINESS.md, GO-LIVE.md, GAME-IDEAS.md, runtime.ts, knip.json).
- Simpler: rename the heading; delete the knip line; keep only the open question per nightly failure.
- Owner sees a difference: no.
- Size: small.

### Confirmations of known items (in this slice)

- "Three round layouts": confirmed at the code as list (round.css, not in this slice), split (roundSplit.css) and scene (roundScene.css); duplication detail in S10-1.
- Not met in this slice: result layouts, ranking components, docked.css, data-sk-own-pin, game-sdk web.ts, account duplication, ops, command-guard.
- BACKLOG line 8 about `useComposition.ts` agrees with the code: it only reads the kit's `data-sk-fit-scale` and writes nothing to kit state.
