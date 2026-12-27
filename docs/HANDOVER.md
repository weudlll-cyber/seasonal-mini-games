# Handover (2026-12-24)

Written for: a fresh Claude Code session taking over Mini Games. Read it once, then CLAUDE.md, [BACKLOG.md](BACKLOG.md) and the decisions named below.

## 1. Current state

- Master: `b911d878` (2026-12-25). Kit pin: v0.68.0 (03d0805, release candidate; commit `03d080522af286a214acb8fa73c2f54f283ae7e0`). The ops bundle (`ops/lib/kitops.sh`) stays at v0.67.6 until the v0.68.0 tag exists.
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

## 4. When the kit releases the rebuild

1. Adopt it (bump script pattern: tag and peeled commit in the `package.json` files, `.github/workflows`, `ops/lib/kitops.sh`, CLAUDE.md line 3, then the lockfile; `bash ops/test/kitops.test.sh`; read the release's DELIVERY section).
2. Done: `useScrollHint`, `useWholeItems`, `useOwnPin`, every own-row copy, `data-sk-more-line`, `data-sk-gives-way` and `--sk-scroll-fade-height` are removed; `--sk-list-ground` is set from the scene panel, the just-in veil, the Mind Games veil and the room panel.
3. Done: the foot shadow is off (`--sk-list-shadow-height: 0px`) on the boxes that are not lists: `.smg-scene-object`, `.match-waiting-main`, `.lobby-open`; `.round-live` is no scroll box any more (its class is gone, it scrolls by its own rule, ./roundScene.css).
4. Ask the owner what fills the "+N more" buttons that stay (Mind Games' seats and winners).
5. Check the 1 px item again (O317: the Guess The Number result room scrolls 1 px at 1279 x 663 at 1.5; the earlier fix was reverted).
6. Then one complete picture run, every differing picture viewed.

## 5. Open BACKLOG items

All in [BACKLOG.md](BACKLOG.md):

- Kit v0.67.0 adopted: what is left (Mind Games' round log column outside the fitted root; own measuring the kit does not cover).
- With the kit rebuild: the 1 px item.
- Seen at the owner's windows, not closed: Guess The Number (Just in box, phone ranking rows), Mind Games (icon in flight, ring names, feed note).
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
