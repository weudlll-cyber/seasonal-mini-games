## LEDGER

apps/web/buildBadge.ts | read | S07-8
apps/web/index.html | read | no finding
apps/web/package.json | read | no finding
apps/web/productionFiles.ts | read | S07-15
apps/web/src/account/AccountPage.test.tsx | read | S07-17
apps/web/src/account/AccountPage.tsx | read | S07-4, S07-8
apps/web/src/account/DeleteAccount.test.tsx | read | S07-17
apps/web/src/account/DeleteAccount.tsx | read | S07-5
apps/web/src/account/ExportData.tsx | read | S07-6, S07-18
apps/web/src/account/Register.tsx | read | S07-10
apps/web/src/account/SignIn.tsx | read | S07-10
apps/web/src/account/account.css | read | no finding
apps/web/src/account/accountText.test.ts | read | no finding
apps/web/src/account/accountText.ts | read | S07-4, S07-5
apps/web/src/account/formParts.tsx | read | S07-5, S07-8, S07-10
apps/web/src/boards/LeaderboardPage.tsx | read | no finding
apps/web/src/boards/PlayerBoard.tsx | read | S07-18
apps/web/src/boards/ProfilePage.tsx | read | no finding
apps/web/src/boards/ProofParts.tsx | read | S07-9
apps/web/src/boards/TeamBoard.tsx | read | no finding
apps/web/src/boards/VerifyPage.tsx | read | no finding
apps/web/src/boards/boards.css | read | no finding
apps/web/src/boards/boardsText.ts | read | S07-5
apps/web/src/boards/fakes.tsx | read | S07-8, S07-17
apps/web/src/boards/leaderboard.test.tsx | read | S07-8
apps/web/src/boards/profile.test.tsx | read | no finding
apps/web/src/boards/proof.ts | read | S07-6
apps/web/src/boards/verify.test.tsx | read | no finding
apps/web/src/chat/ChatPanel.tsx | read | S07-1, S07-2, S07-3
apps/web/src/chat/ChatRoom.tsx | read | S07-2, S07-8, S07-9, S07-11
apps/web/src/chat/ModActions.tsx | read | S07-5, S07-11
apps/web/src/chat/chat.css | read | S07-13
apps/web/src/chat/chat.test.tsx | read | S07-17
apps/web/src/chat/chatArrivals.ts | read | S07-2
apps/web/src/chat/chatText.ts | read | S07-5
apps/web/src/chat/hostChat.test.tsx | read | S07-17
apps/web/src/chat/useChat.ts | read | S07-18
apps/web/src/chat/useHostChatFrame.ts | read | S07-1, S07-2
apps/web/src/chat/useRoomChat.tsx | read | no finding
apps/web/src/components/LockMark.tsx | read | no finding
apps/web/src/components/fields.test.tsx | read | no finding
apps/web/src/components/fields.tsx | read | S07-5, S07-8, S07-20
apps/web/src/components/useScrollingBox.ts | read | S07-9
apps/web/src/designTokens.test.ts | read | no finding
apps/web/src/embed/EmbedShell.tsx | read | no finding
apps/web/src/embed/embed.css | read | S07-13
apps/web/src/embed/embedHost.ts | read | S07-18
apps/web/src/live/oneAtATime.test.ts | read | no finding
apps/web/src/live/oneAtATime.ts | read | S07-7
apps/web/src/live/retry.test.tsx | read | no finding
apps/web/src/live/retry.ts | read | S07-7
apps/web/src/live/socket.ts | read | S07-10, S07-11
apps/web/src/live/useMatch.test.tsx | read | no finding
apps/web/src/live/useMatch.ts | read | S07-7, S07-18
apps/web/src/live/useRound.test.tsx | read | no finding
apps/web/src/live/useRound.ts | read | S07-7, S07-8, S07-11
apps/web/src/live/useRoundFeed.test.tsx | read | no finding
apps/web/src/live/useSteadyRound.test.tsx | read | no finding
apps/web/src/live/useSteadyRound.ts | read | S07-7
apps/web/src/live/useTicker.ts | read | S07-10
apps/web/src/lobby/Lobby.tsx | read | S07-18, S07-21
apps/web/src/lobby/OpenMatch.tsx | read | S07-5, S07-8, S07-11, S07-12
apps/web/src/lobby/games.ts | read | S07-18, S07-19
apps/web/src/lobby/lobby.css | read | S07-13
apps/web/src/lobby/lobby.test.tsx | read | no finding
apps/web/src/main.tsx | read | S07-8, S07-21, S07-22

## FINDINGS

### S07-1 [kit-overlap] [duplication] [FOR THE KIT]

- Where: apps/web/src/chat/ChatPanel.tsx:61-104 (withTheme, OwnFrame, HostChat), apps/web/src/chat/useHostChatFrame.ts:30-57; kit node_modules/@seasonal/kit/dist/react/WebsiteChatFrame.js:20-62.
- Today: the kit's `WebsiteChatFrame` says in its own header that it was extracted from this repo's `ChatPanel.HostChat` and `useHostChatFrame.ts` (at 866df03). Our copy still exists and `WebsiteChatFrame` is not imported anywhere in the repo (only a mention in docs/archive/DECISIONS-settled.md). The copies have drifted: the kit's frame also tells the frame its view (`strip`/`open`, since kit v0.58.0, K160); ours (`connectChat` call at useHostChatFrame.ts:47) does not pass `view`. The sandbox string and `strict-origin` referrer are duplicated in both.
- Simpler: for the website room (path starting with `/`) render the kit's `WebsiteChatFrame`; delete OwnFrame and useHostChatFrame for that case. Only a host chat on another origin (any origin, not only loopback) is not covered: the kit's `OriginChatFrame` accepts loopback hosts only. For the kit: let `OriginChatFrame`/`WebsiteChatFrame` take the server-configured chat origin, then both our frame files go.
- Owner sees a difference: no (the embed would additionally learn its view, which only matters if the website uses it).
- Size: medium.

### S07-2 [two-mechanisms] [FOR THE KIT]

- Where: apps/web/src/chat/chatArrivals.ts:26-64 (ChatArrivals, HostChatSight, ChatComposerSlot, useChatArrivals), apps/web/src/chat/ChatRoom.tsx:157-180 (`arrived?.(m); dock?.arrived(m)`), apps/web/src/chat/useHostChatFrame.ts:30-39 (`toSight` adapter).
- Today: the unread count of the chat exists twice. Behind the round bar's Chat button (focus mode) our own React contexts + `createChatArrivals` count it; in the kit's dock the kit's `useDockArrivals`/`useDockSight` count it. ChatRoom calls both sinks per message; useHostChatFrame maps the dock shape onto our `HostChatSight` shape (`toSight`) so one frame hook serves both. A third context, ChatComposerSlot, hands the room's writer to the dock bar.
- Simpler: one source. For the kit: make focus mode (`useFocusMode`) provide the same sight/arrivals as the dock (`useDockSight`/`useDockArrivals`), then HostChatSight, ChatArrivals, useChatArrivals and `toSight` go; the room talks to one API.
- Owner sees a difference: no.
- Size: medium.

### S07-3 [security] [FOR THE KIT?]

- Where: apps/web/src/chat/ChatPanel.tsx:63-69 and 78-86; apps/web/src/chat/useHostChatFrame.ts:41.
- Today: (a) the frame is `sandbox="allow-scripts allow-same-origin ..."`. For the website's room the address is a path on this site (`/embed/chat?room=...`), i.e. same origin: a same-origin frame with both flags can remove its own sandbox, so the sandbox there protects nothing (it only helps for a foreign origin). The kit mandates the string (DECISIONS K17), so this is a kit decision. (b) `hostChatUrl` comes from GET /chat/config and goes into `iframe src` after only `new URL(url, origin)`; no scheme check on the client. A `javascript:` value would run with `allow-same-origin` in our origin. It is admin-set config; I did not check whether the server validates it, so this is unconfirmed. (c) `url.startsWith('/')` also matches `//other.example/x`: `withTheme` then builds a same-origin frame from `pathname` only, while `useHostChatFrame` computes the origin from the full URL (`other.example`), so postMessage target and accepted origin would not match the frame's real origin. Edge case, admin config only.
- Simpler: accept only `http:`/`https:` URLs and paths starting with a single `/`; compute origin from the final frame `src`. For the kit: say in K17 that a same-origin chat path is framed without `allow-same-origin`, or sandbox only foreign origins.
- Owner sees a difference: no.
- Size: small.

### S07-4 [duplication] [magic-number]

- Where: apps/web/src/account/AccountPage.tsx:38-41 (`problem`), apps/web/src/account/accountText.ts:34-36 (`registerProblem`), hints at AccountPage.tsx:136 and Register.tsx:60.
- Today: the password rule 12 to 128 is written twice (`length < 12 ? 'tooShort' : length > 128 ? 'tooLong'`) and a third time in the hint strings "At least 12 characters"; the display-name rule 3 to 24 is in the NAME regex and the hint string. No shared constant, none from @smg/contracts (I found no 12/128 in packages/contracts/src, so the server has its own).
- Simpler: one `passwordProblem(password)` in accountText.ts used by Register and AccountPage; limits as exported constants (ideally from contracts, shared with the server); hints built from them.
- Owner sees a difference: no.
- Size: small.

### S07-5 [duplication] [two-mechanisms]

- Where: apps/web/src/components/fields.tsx:284-290 (`Problem`, class `round-refusal`), apps/web/src/account/formParts.tsx:76-88 (`FormError`, class `lobby-error`), apps/web/src/lobby/OpenMatch.tsx:201-205 (inline third copy); apps/web/src/components/fields.tsx:92-115 vs apps/web/src/account/formParts.tsx:28-45 (`AccountField`, fields.tsx header line 22 says "Same pattern as AccountField"); apps/web/src/boards/boardsText.ts:41-51, apps/web/src/chat/chatText.ts:14-27, apps/web/src/account/accountText.ts:49-62 (and ../round/roundText `codeText`, not in my slice); apps/web/src/account/DeleteAccount.tsx:14 and apps/web/src/chat/ModActions.tsx:94-143.
- Today: three components render "a refusal in plain words" with two CSS classes (one of them `lobby-error`, a lobby class used from the account forms); two labelled-field components (`AccountField` vs `Labelled`/`TextField`) with the same structure; four code-to-sentence tables, of which `NO_ANSWER` ('No answer from the server. Check your connection and try again.') is word-for-word in boardsText and chatText and `NOT_FOUND` is worded three ways; three confirm patterns (DeleteAccount typed-name form, ModActions `Confirm`, and the admin ConfirmDialog that DeleteAccount's header says it mirrors).
- Simpler: one error-line component, one field component (TextField with type/autoComplete, hint = help), one table of generic codes (NO_ANSWER, NOT_FOUND, RATE_LIMITED, unknown) merged with the specific ones per area, one confirm form with optional typed text and reason.
- Owner sees a difference: small (wording and spacing become uniform).
- Size: medium.

### S07-6 [duplication]

- Where: apps/web/src/boards/proof.ts:118-129 (`downloadJson`), apps/web/src/account/ExportData.tsx:25-40 (`saveAsFile`).
- Today: two "save JSON as a file" helpers: one clicks a detached link and revokes after 0 ms, the other appends the link to the body, clicks, removes it and revokes after 10 s ("a browser may still be reading the blob"). Behaviour differs, so one of them is probably wrong in some browser.
- Simpler: one `saveJson(fileName, value)` with the safer variant (append, 10 s revoke).
- Owner sees a difference: no (the proof download becomes as reliable as the data export).
- Size: small.

### S07-7 [patch-on-patch] [magic-number]

- Where: apps/web/src/live/useRound.ts:47-190 (FEED_LIMIT 60, 250 ms frame debounce at :146-149, Frost follow-up `frostDelayMs + 250` at :132-135, opening reload `+ 750` at :178-182, `useShownState` seq guard, `heldBy`, `useStateLoad`), apps/web/src/live/oneAtATime.ts, apps/web/src/live/retry.ts:20 (`RETRY_MS` 1_000), apps/web/src/live/useSteadyRound.ts:22-43, apps/web/src/live/useMatch.ts:33-83 (two `useRetry`, `useRewatch`).
- Today: "keep the state current" has grown through T81, T124, T127, T185, O249 into layers: reload on frame (debounced 250 ms), reload on connect, a Frost-specific delayed reload, an opening-time reload, a retry timer, a one-load-at-a-time queue, an answer-older-than-shown guard, a feed gated on the state's seq, and then `useSteadyRound` on top, which holds the previous state until the match catches up (two loads racing, one hook hiding the race). The comment at useRound.ts:171-173 still tells the story of "night 4 / night 5". Timer numbers 250/750/1000 are bare, with the server's rate-limit numbers copied into retry.ts's header (2 requests a second, 10 intents).
- Simpler: let the round frame carry what changed so a reload is the exception (the round's state seq is already on the frame: `frame.s`), and keep one scheduler (one timer slot, reasons: frame, connect, frost, opening, retry) instead of four timers and three refs; named constants. Merge match and round state loads so `useSteadyRound` is not needed. I could not check the server side of this, so the size is an estimate.
- Owner sees a difference: no, if done carefully (these were all bug fixes, covered by retry/useRoundFeed/useSteadyRound tests).
- Size: large.

### S07-8 [stale-comment]

- Where: apps/web/src/account/AccountPage.tsx:12-13 (header line broken in the middle of "./SignIn SignInLink"); apps/web/src/account/formParts.tsx:4-10 (says shared by sign-in and register; also used by AccountPage, DeleteAccount, ExportData); apps/web/src/components/fields.tsx:25 (Used by lists 3 files; also boards, account, lobby); apps/web/src/chat/ChatRoom.tsx:20 (Depends lists `useDockArrivals, useScrollTabStop`, code also uses `useDockSight, useDockView`); apps/web/src/lobby/OpenMatch.tsx:14 and :164 (header says `useScrollTabStop`, code uses `useScrollingBox`; not in Depends); apps/web/src/main.tsx:50 (dangling comment "After the parts' own style sheets: the one-screen pages with the docked chat." with no import after it); apps/web/src/boards/leaderboard.test.tsx:121 (last line: "Anna's profile: one board..." belongs to profile.test, nothing follows); apps/web/src/boards/fakes.tsx:9-10 ("the former boards.test ... (night 7)"); apps/web/src/live/useRound.ts:171-173 ("night 4 ... night 5"); apps/web/buildBadge.ts:12 ("the fix round's item 1").
- Today: header/Used-by/Depends lines and a few notes no longer match the code, or refer to work sessions nobody can look up.
- Simpler: correct or delete these lines; one pass over headers.
- Owner sees a difference: no.
- Size: small.

### S07-9 [duplication] [FOR THE KIT]

- Where: apps/web/src/components/useScrollingBox.ts:20-31, apps/web/src/chat/ChatRoom.tsx:137-152 (`useMessageList`), apps/web/src/boards/ProofParts.tsx:81-88 (direct `useScrollTabStop`).
- Today: three ways to wire "a scroll box that is a Tab stop": a hook that combines `useScrollTabStop` + `useScrollHint` (its header says the kit's `ScrollBox` does the same for div/section/aside), a chat-specific one that adds follow-bottom, and a bare one. The header of useScrollingBox itself says every scrolling box needs both kit hooks.
- Simpler: for the kit: one hook (or a `ScrollBox` with an `as`/`ref` form) that does tab stop + hint; our three call sites take it, the chat adds only its scroll-to-bottom effect.
- Owner sees a difference: no.
- Size: small.

### S07-10 [duplication] [FOR THE KIT?]

- Where: apps/web/src/account/{SignIn,Register,formParts,accountText,AccountPage,DeleteAccount,ExportData}.tsx/.ts (about 800 lines), apps/web/src/live/socket.ts:14 ("Adapted from Bingo's game/socket.ts"), apps/web/src/live/useTicker.ts:9-10 ("Adapted from Bingo's useSecondsUntil.ts").
- Today: the headers cite Bingo specs (Bingo 05 §2.1, Bingo 03 §2.1) and say two files were adapted from Bingo; this confirms the known item "account code duplicated with Bingo and Cases" at the level of the headers. I did not open the other repositories, so I cannot confirm how much text is identical. `useTicker` re-renders four times a second only to make components re-read `serverNow()`; the kit has `useCountdown` (for the opening only) but no shared clock tick.
- Simpler: for the kit: account forms (sign-in, register, change password, export, delete with typed name, the `accountText` sentences) and a `useServerNow(active)` tick, since every game needs a server clock display. Until then no workaround.
- Owner sees a difference: no.
- Size: large (the account part), small (the ticker).

### S07-11 [magic-number]

- Where: apps/web/src/lobby/OpenMatch.tsx:96-97 (min 2, max 1_000), :147 (default 50), :189 (title 80); apps/web/src/chat/ChatRoom.tsx:107 (300), apps/web/src/chat/ModActions.tsx:103 (min reason 1 / 3), :122 (300/500); apps/web/src/lobby/Lobby.tsx:63 (16); apps/web/src/live/socket.ts:65 (5_000 ms ack timeout), :92 (3 samples); apps/web/src/live/useRound.ts:47.
- Today: the form's players limits repeat packages/contracts/src/settings/platform.ts (`match.maxPlayers`: min 2, max 1_000, default 500); the form's own default is 50, so it differs from the setting's default without a note. Chat message and reason lengths are the server's limits typed again.
- Simpler: import the limits from contracts (the setting definition, a `CHAT_LIMITS` object) and name the others.
- Owner sees a difference: no (unless the 50 vs 500 default is meant to be changed; unsure which is intended).
- Size: small.

### S07-12 [patch-on-patch]

- Where: apps/web/src/lobby/OpenMatch.tsx:55-56, :112-140.
- Today: to open the fold on a "match too large" refusal the code compares the displayed sentence with `codeText('MATCH_TOO_LARGE')` (`problem === codeText(...)`) and then focuses `panel.querySelector('input')`, i.e. "the first input of the fold is the players field". The mechanism (fold opens for invalid fields, for the server's refusal, focus after open) is described three times (header, :64-67, :112-113).
- Simpler: keep the error code in state (not the sentence) and give the players field a ref/test id; or drop the fold and show the two fields always (the owner decision O198 made the fold; a question for the owner).
- Owner sees a difference: no (dropping the fold: yes).
- Size: small.

### S07-13 [layouts] [kit-overlap] [FOR THE KIT]

- Where: apps/web/src/chat/chat.css:137-156 (`html[data-sk-low-strip] .sk-chat-dock[data-sk-view='desktop'] .chat-panel:has(> .chat-list)`), apps/web/src/lobby/lobby.css:108-123, :126-128, :130-134, apps/web/src/embed/embed.css:17-21.
- Today: confirms the known "docked layout rebuilt per view with :has()" pattern outside match/docked.css. chat.css targets the kit's `.sk-chat-dock` and `data-sk-low-strip`/`data-sk-view` and turns the chat into a row (messages beside field) in the kit's low strip; lobby.css sets the docked page's height/rows per `data-sk-view`, holds a `.match-side-main {display: contents}` rule that belongs to the match page, and a `.shell-main:has(.page-docked)` padding rule; embed.css resets `.page-docked` height to `auto` for the frame. The docked page's size rule is therefore split over three files and the kit's dock. (We only read kit marks, we do not write them, so this is within the rules.)
- Simpler: for the kit: (1) the dock's low-strip layout of a chat's list and writer belongs to the dock; (2) a "docked page" that is as high as the window or (embedded) as its content, with a column for a second box. Then lobby.css, embed.css and the chat.css low-strip block shrink to colours and spacing. Move `.match-side-main` to the match style sheet.
- Owner sees a difference: no.
- Size: medium.

### S07-15 [config/ops] [FOR THE KIT?]

- Where: apps/web/productionFiles.ts:38-57, apps/web/index.html:19-20.
- Today: after the build this plugin re-reads the kit's emitted `theme-init.js` and rewrites it minified (O128: no developer comments in shipped files), and strips HTML comments with a loop-until-stable regex. The kit's `themeInit()` writes the file with its header comment as it is.
- Simpler: for the kit: `themeInit()` emits the script without comments (or minified); then only the HTML comment removal remains here (or Vite's own HTML minify option).
- Owner sees a difference: no.
- Size: small.

### S07-17 [tests]

- Where: apps/web/src/account/AccountPage.test.tsx:20-40, apps/web/src/account/DeleteAccount.test.tsx:32-77, apps/web/src/boards/fakes.tsx:24-53, apps/web/src/chat/chat.test.tsx:66-120, apps/web/src/chat/hostChat.test.tsx:43-74, apps/web/src/lobby/lobby.test.tsx:20-38; apps/web/src/chat/hostChat.test.tsx:161-178.
- Today: each test file builds its own session stub (`signedIn/account/permissions/csrfToken`), its own `fetch` stub and its own "let loads settle" loop (`act` + `setTimeout 0`, 5 times in fakes.tsx, once elsewhere); lobby.test mocks the session module instead. `chat.test` waits on real time (`setTimeout(done, 20)`, 4_000 ms timeouts). hostChat.test.tsx also holds a test of the round bar's back link (lines 161-178), which is not about chat.
- Simpler: one shared test helper (there is already ../round/fakes) with `serveSession(overrides)` and `settle()`; move the back-link test to the round bar's tests.
- Owner sees a difference: no.
- Size: small.

### S07-18 [two-mechanisms]

- Where: kit `useApiGet` used in apps/web/src/boards/*.tsx; hand-written `useEffect + api().then/catch` in apps/web/src/lobby/Lobby.tsx:111-119, apps/web/src/chat/useChat.ts:41-58 (`useChatConfig`), apps/web/src/embed/embedHost.ts:44-51, apps/web/src/boards/PlayerBoard.tsx:107-124 (`useNeighbourhood`), apps/web/src/account/ExportData.tsx:45-56, apps/web/src/live/useMatch.ts:39-46, apps/web/src/lobby/games.ts:25-67 (own module cache plus listener).
- Today: two ways to load data from the API: the kit's `useApiGet` (loading/ready/failed) and a hand-written effect with a `live` flag in at least six places, each with its own error fallback (`[]`, `none`, empty config, nothing). `useChatConfig` is also loaded twice per page (ChatPanel's `Loaded` and `useRoomChat`) when a screen does not pass the config.
- Simpler: `useApiGet` for the simple loads (matches list, chat config, embed config, neighbourhood), keep custom hooks only for the live round/match.
- Owner sees a difference: no.
- Size: medium.

### S07-19 [patch-on-patch]

- Where: apps/web/src/lobby/games.ts:74-111.
- Today: "what a game shows" is read from the list with four different defaults while it has not loaded: `showsSeason`/`showsMode` true, `docksChat` false, `chatBarOf` 'field', and `useRoundLook` adds a fifth rule (`settled && showsSeason`, O197) on top of `showsSeason`; one is a hook, others take the array. Each was added for one owner decision (O93, T347, O97, O109, O197).
- Simpler: one `gameLook(games, id, settled)` returning `{ seasons, secretMode, chatDock, chatBar }` with the defaults in one place; one hook.
- Owner sees a difference: no.
- Size: small.

### S07-20 [patch-on-patch]

- Where: apps/web/src/components/fields.tsx:117-210 (291 of 300 lines).
- Today: `NumberField` carries `check`, `off`, `min`/`max`, `problem`, `disabled` (lock), `step`, the sign toggle and a draft state with three ways to compute "outside"; `off` exists only for the inactivity limit's 0 (O71), `check` for the settings' own rules (O74). The file is 9 lines from the 300 limit.
- Simpler: let a setting be one object (`{min,max,off,check}`) so the field takes `rule`, and move the draft logic (`useDraft`) to its own file.
- Owner sees a difference: no.
- Size: small.

### S07-21 [duplication]

- Where: apps/web/src/main.tsx:70, apps/web/src/lobby/Lobby.tsx:42-45 and :160, apps/web/src/embed/EmbedShell.tsx:93.
- Today: `import.meta.env.DEV || import.meta.env.VITE_SMG_DEMO === '1'` is written twice (main.tsx and Lobby.tsx), then `dev` is also a prop of Lobby (`dev && host && QuickTestLink !== null`); the embed passes `dev={false}`. Three places decide "show the Quick Test", all three must agree.
- Simpler: one exported constant `DEV_TOOLS`; Lobby uses `QuickTestLink !== null` and drops the `dev` prop.
- Owner sees a difference: no.
- Size: small.

### S07-22 [config/ops] [FOR THE KIT?]

- Where: apps/web/src/main.tsx:24-38, apps/web/src/components/useScrollingBox.ts:18, apps/web/src/lobby/Lobby.tsx:37.
- Today: the page imports eleven kit style sheets in a fixed order by hand (fonts, tokens, motion, shell, fit, frames, bar, steps, components, seasons, plain), and two more are imported from components that need them (scroll-box.css, dock.css). The kit's package exports one file per sheet and no bundle (checked in its package.json `exports`).
- Simpler: for the kit: an `all.css` (or per-feature entry) that pulls the sheets in the right order; our list shrinks to one import. Not a workaround for us.
- Owner sees a difference: no.
- Size: small.

Notes without a finding (checked): apps/web/src/embed/embedHost.ts accepts messages only from `window.parent` at an allowlisted origin, posts with an explicit target origin and treats the JWT only on handoff hosts: sound. Account sentences keep one answer for wrong login and for name/e-mail in use (no enumeration). ProofParts/ModActions/ChatRoom render server text as React text, no raw HTML. The four known items for result/round layouts, ranking components, data-sk-own-pin, game-sdk web.ts, ops and command-guard are not in this slice; of the known items only the account duplication (S07-10) and the :has() dock layout (S07-13) were met.
