# Handover (2026-12-24)

Written for: a fresh Claude Code session taking over Mini Games. Read it once, then CLAUDE.md, [BACKLOG.md](BACKLOG.md) and the decisions named below.

## 1. Current state

- Master: `b911d878` (2026-12-25). Kit pin: the tag v0.70.2 (a88c058; commit `a88c0580ea6a62f478449959072d39c560c7bc19`). The ops bundle (`ops/lib/kitops.sh`) pins the same tag.
- Last CI on master's merge commit: run 51787873331, success (the merge of PR #103, the hidden-range conformance test; CodeQL run 51787873039 green too). PR #102 (game defaults refused at the settings save) merged before it, CI run 51786789802 green.
- Open PR: #47 (`renovate/typescript-7.x`, TypeScript 7), blocked until typescript-eslint supports it.
- Branches on origin (`git ls-remote`, 2026-12-25): `master`, `proto/simple-fit` (not from this job's chain; no PR) and `renovate/typescript-7.x` (PR #47).
- Nightly workflows, last scheduled runs on master (2026-12-25): play (Played match), knip, Static analysis, CI and CodeQL green; Sweep (run 51717593593, #130) and Browsers (run 51710525215, #49) red. Their findings are in [BACKLOG.md](BACKLOG.md) under "Nightly findings".
- Dependabot Updates: no scheduled run since the red run 51359239092 of 2026-12-23; see the audit section in BACKLOG.

## 2. The plan

"Umbau-Plan für Kit, Webseite und Spiele": https://claude.ai/artifact/RqiEhKs4HYp6MNzcaz4gNt

- Kit, before the owner's test: the list and fit rebuild; the test tools reduced to two, with a night-to-night comparison; header and bars by container queries; the kit's CSS cleanup.
- After the owner's test: the accounts module and cross-game points; settings from one value list; one installer.

## 3. Rules that hold now

- **O319 (hold rule):** until the kit's list and fit rebuild is adopted, Mini Games does no layout work on signs, fades, "More below", pinned copies or fit-related scroll faults and takes no picture runs on the old state. Only red CI, security and dependency updates and real game faults are fixed. No new work on Mini Games' own account code (the kit's accounts module replaces it after the owner's test).
- **O318:** the nightly run covers both modes, game mode and website mode; other tests and checks need not run in both. Mini Games' nightly gets website mode the next time the nightly workflow is touched, at the latest with the kit's test-tool step.

## 4. The kit adoption, today's state (branch chore/kit-0.68.0)

Adopted from the kit's v0.68.0 (pin 994688d, the tag; it differs from the round-6 commit d1d590c in two documents only): the scroll-box, fit, docked and own-row contracts, the security parts (keyed recovery lookup, `isLocalPath`, `storedAddress`, `rateLimitKey`), the call timeout (`timeoutMs: 60000` for the export and the Quick Test), the chat theme message and the ops pin (tag v0.68.0, its bundle's checksum from the release asset and from `scripts/ops-bundle.sh` on the tag). The game has no own-row copy, no `useScrollHint`, `useWholeItems` or `useOwnPin`; `--sk-list-ground` is set on every list whose ground is another flat colour; the foot shadow is off on `.smg-scene-object`, `.match-waiting-main` and `.lobby-open`; the Mind Games winners table is not built on a desktop (O325).

Done with the v0.68.0 tag (2026-12-29): the kit, the workflows, CLAUDE.md line 3, the lockfile and `ops/lib/kitops.sh` are pinned to the tag; `OPS_TAG_UNTIL_KIT_TAG` is gone from both pin tests (`apps/server/src/kitOpsPin.test.ts`, `ops/test/kitops.test.sh`) and they compare the pin with the installed kit again.

Waits for the B1 block round (kit `useAction`, `ActionButton`, `Confirm`, `FieldMessage`, `ActionMessage`, `Banner`, `LoadState`, `HelpPanel`; no interim code): S01-9, S01-8, S08-12 and the games' message lines (BACKLOG "Kit").

Open after the build: one complete picture run on this branch at the owner's windows, every differing picture viewed. Look at: the held own row under a held table head (`--sk-own-top` is a computed value), the phone scene round (the ranking is a kit page list and `.round-live` scrolls without the kit class), the Mind Games desktop result at 1279 x 663, the Guess The Number 1 px item (O317), the crash screen in light and dark, the host's "Start next round now" button.

For the kit planner:

- `sk-docked-page`: the kit sets it since v0.70.0 (`DockedScreen markPage`, K325; dock.css:209-213); our own `useDockedPage` is gone, and `markPage={!inHostFrame}` keeps a host's frame unsized (`embed/hostFrame.ts`).
- scroll-box.css:114-120 makes any `.sk-scroll-box` in `.sk-docked-main` outside a fitted root a page part with a specificity above an ordinary game rule; a game list that keeps its own scroll on a phone (Mind Games' split round log) wins only by a longer selector.
- `--sk-own-top` has no way to read the held head's height (scroll-box.css:173-177).
- `connectChat` sends the theme only on `post`, not on connect; the game puts the first-load theme in the address.

## 4b. Step A of the kit's v0.70.0, today's state (branch chore/kit-0.70.0, PR #133, 2027-01-02)

Swapped to the kit's blocks: head and bars (`useFocusMode`, `DockedScreen markPage`), the match standings (Ranking table), the match summary card (Panel, level 1), the boards (Panel and Ranking), the lobby's welcome box and match list (Panel), the account page's Download and Delete cards (Panel) and the player profile (Panel). The headings of these cards have the kit's caption look (the profile's name keeps `titleLook="plain"`). Stays ours, each with the need the blocks cannot meet: the waiting area card and `RoomPanel` (list area and rest, G9), `OpenMatch` and the account form cards (a form element), `ResultParts` placings (row handlers), `ClosestToWinning` (no server place, G30), the scene ranking, Mind Games standings, `OthersPanel`, `FocusPanel`, `InfoParts`, `RoundBody` cards, `NextRound`, `RoundStandings` (the scene's unit, subgrid rows, `--fit` and dialog needs, G10 to G15), the scene podium and winners (owner: narrow steps stay), the verify and proof cards (the kit's v0.70.2 notes list no swap). The screen bench has three new recordings (`guess-the-number-boards`, `guess-the-number-profile`, written by hand from the page's answers, mount `apps/web/src/bench/benchBoards.tsx`; `guess-the-number-verify`, mount `benchVerify.tsx`, its seed and commitment are the recorder's `standIn`). The sonarjs gate job is back on v0.70.2 (`sk-gate.json` folders).

## 4a. The live layer, today's state (branch fix/live-loads)

A push carries the change; a page loads only at its first load, a reconnect, a gap and its own join, leave or host action (shapes and rules: spec 06 §4.4; code: `packages/contracts/src/http/frames.ts`, `apps/server/src/round/roundPush.ts`, `apps/server/src/match/matchPush.ts`, `apps/web/src/live/heldRound.ts`, `heldMatch.ts`).

- Round frames carry `ch`, `e`, `n` and `view` (the changed parts of the viewer's view, built per viewer on the server); the counter is per recipient; `GET /rounds/:id/state` carries the counters taken with the view. A gap is one full load; so is a roster that brings a player the held `names` do not name.
- The match has a revision (the room's push count) and an own count per player; `GET /matches/:code` carries them.
- A round's end is pushed after its transaction has committed, in the order series step, the match's `ended` push, the round's end frames (`apps/server/src/round/roundEnd.ts`, at most 5 s wait).
- Kept batching, not reload cushions: the 100 ms room merge and the 1 s match window. The retry 1 s after a failed first or reconnect load stays.
- Proof: the standalone played match (runs 52624120556, 52633613035); the design and its numbers are in [notes/live-loads.md](notes/live-loads.md).

## 5. Open BACKLOG items

All in [BACKLOG.md](BACKLOG.md):

- Kit v0.67 adopted: what is left (Mind Games' round log column outside the fitted root; own measuring the kit does not cover).
- Seen at the owner's windows, not closed: Mind Games (icon in flight, ring names, feed note).
- Nightly findings: Browsers, Sweep, knip.
- Dependencies: Renovate #47.
- Tools not yet in the repository: Stryker, Semgrep, dependency-cruiser.
- Audit of 2026-12-23: Dependabot run, Semgrep judgements, local `pnpm lint` heap error, jscpd.
- Needed from the website repository: login return path, In Season feed.
- Waits for Mini Games' own server: load gate, production rehearsal, installer step.
- Later games: [GAME-IDEAS.md](GAME-IDEAS.md).

## 6. Starting things

- Preview: `pnpm preview:website > logs/preview.log 2>&1` in the background (details: [HOW-TO-CHECK.md](HOW-TO-CHECK.md) "The local website-mode preview"). Ports 4410 (stand-in website) and 3965 (server). Ready when `http://127.0.0.1:4410/games/mini-games/api/v1/session` answers 200 (the first probe may give 502).
- Host sign-in: `http://127.0.0.1:4410/login?next=%2Fgames%2Fmini-games%2Fauth%2Fwebsite&as=1001`; the player is `as=1002`. The test accounts come from the kit's stand-in website and the preview's own database `smg_preview`; there is nothing to look up and no secret to keep.
- Lobbies: Quick Test with seed "look" and 29 bots, one per game, after signing in as the host.
- Review pictures: `pnpm review:pictures --out logs/<dir> --port <p> --screens <list|all> --windows 1280x630@1.5,1279x663@1.5,390x844 --names long` (HOW-TO-CHECK "Review pictures for the kit"). It uses ports p and p+1 (pick non-adjacent ports) and its own database `smg_review_<port>`. Stop only what you started, by task or process id.

## 7. Decisions and the rules most often broken

- Latest decisions: [DECISIONS.md](DECISIONS.md) O313 to O319 (O313 dark waiting ground, O314 audit findings, O315 the fade, O316 waiting grid and review tool, O317 the revert, O318 and O319 above).
- Merge only after CI on the PR head is green, and always check CI on the merge commit.
- Every differing picture is viewed; never samples.
- A new fault from a change means reworking or reverting that change.
- Kit causes go to the kit as findings (screen, window, branch, commit); nothing is built around them.
