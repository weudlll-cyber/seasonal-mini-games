# CLAUDE.md — Working rules for this repository

The rules that hold for every project live in the kit's HANDBOOK (`seasonal-kit`, `docs/HANDBOOK.md`; it becomes the pointer target with kit v0.67.0, DECISIONS O301). This file keeps only what is Mini Games' own.

## Language and sources

- Everything in the repository is English: code, comments, commit messages, docs, UI strings.
- The specification in `docs/spec/` governs behaviour. If it is silent or contradictory on a point, do not invent a rule: implement the rest and list the question in the report.
- Decisions: `docs/DECISIONS.md` (from 2026-12-14); settled ones are in `docs/archive/DECISIONS-settled.md` (O306). Do not reverse one without a task that says so. Settings and their defaults: `packages/contracts/src/settings/` and `games/<game>/src/settings.ts` (catalogue: spec 08); do not change a default unless the task says so.
- The one open list is `docs/BACKLOG.md`. Old night sheets, audits and earlier versions of the lists are in `docs/archive/`.

## Architecture

- Layers: `domain` ← `application` ← `apps/server`. `domain` and every `games/<game>/src` have no I/O, no clock, no randomness except injected ports. `contracts` holds every shape shared across the wire.
- A game plugs in through the game-module contract (spec 04 §4). Adding a game never changes platform code; if it seems to, stop and report it.
- The client never computes feedback, cooldowns, placings or standings, and never receives a secret before the round has ended.
- File ≤ 300 lines, function ≤ 60 lines, complexity ≤ 12 (lint enforces them). Every source file starts with the standard header (spec 10 §3).
- Colours come from kit tokens (`tokens.css`, `var(--…)`), never a literal in a rule (`noFixedColours.test.ts`).
- Login: standalone has its own login; embedded (`SMG_AUTH_MODE=website`) only the website's login is reachable; in production `SMG_AUTH_MODE` without a value refuses to start (O307).

## Game versus kit

- The kit owns layout, fit, scroll boxes, strips and their data attributes. Our code does not write, remove or override kit state (`data-sk-*`, `--sk-*`, `.sk-*`), and builds nothing around a kit fault: it is reported to the kit with the screen (HOW-TO-CHECK "Review pictures for the kit"), the window, our branch and commit.
- What the kit lacks is reported before anything is built for it.
- Before writing a helper, search for an existing one. New dependencies are named with their reason in the report.
- The reference project `seasonal-bingo-royale` and every other repository are read-only from here.

## Git

- One branch per task, merged to master when the task is finished and checked (O303); the owner tests master and the server changes only when he runs his update. Push after every finished piece. A merge is allowed when the task says so; then check CI on the merge commit and delete the branch (origin and local).
- No force-push, no reset, no history rewrite, no worktrees, no filter-branch.
- Never disable a trigger, constraint or other protection. Accounts a test creates are removed by it; matches it creates are aborted, never deleted.
- Screenshots never go into a working branch (`reports/` is git-ignored); a played match's pictures go to an orphan branch `shots/<night>`; only the latest run's are kept.
- The command guard (`.claude/hooks/command-guard.mjs`, tested by `e2e/commandGuard.check.ts`) refuses a command that changes state and has `&&`, `||`, `;`, a pipe or more than one command line, and refuses `git worktree`, forced pushes and history rewrites. Read-only commands (git status/log/diff/show/grep, ls, cat, rg, wc and similar) may be chained (O305). Otherwise one command per call.

## Checks

- After a change: the unit tests of the touched files, typecheck, lint, and the changed part on one screen in one window (HOW-TO-CHECK has the commands). Never a full local `pnpm verify` or full local e2e.
- The proof of a task is the draft PR's CI run on the last push (CI runs on pull requests to master and pushes to master). The nightly runs (browsers, sweep, knip, security, played match) check the rest; what they find goes on the next task's list.
- Once at the end, for a change that can alter a screen: the touched screens at the owner's windows (1280x630 and 1279x663 at DPR 1.5, 390x844), pictures looked at full size. A played match only where the change can have altered what it shows (O304).
- Data for comparisons is fixed and hardest (longest names, most players, largest numbers).
- Read the last nightly runs before an order's other work (`gh run list --workflow <file> --branch master`); anything red goes on the fault list.

## Working

- A fault found during the work is fixed at once, not reported; report only what needs the owner, with a picture and a proposal. When a fault appears, first check whether the last change caused it and rework that change; look in the history whether the spot was repaired before, and if so fix the cause, never a patch on top.
- No dead code, unused variables or exports in the area touched. Update header comments, docs and line references in the same commit. A task that closes an item moves it out of `docs/BACKLOG.md` in the same commit.
- Long logs go to the git-ignored `logs/` folder; read only the failing part. Test runs print failures only (`--reporter=dot`).

## Safety

- Never print, log or commit secrets, keys, `.env` values or dumps; no `.env` changes; no signing keys. No real e-mail addresses or host names (`example.org`).
- Stop only processes you started; delete only test data and copies you created. Nothing on the VPS.

## Reporting

- Short: the commits, the CI run id and result, what was checked, the open questions with a proposal. Lines before/after per task when the task asks for them. For visible changes: what the owner should look at.
