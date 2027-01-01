# CLAUDE.md — Working rules for this repository

The rules that hold for every Seasonal project (language, branches and merges, CI, faults, reports, security, hygiene) are the kit's [HANDBOOK](https://github.com/weudlll-cyber/seasonal-kit/blob/b8b6fc1030d673672a9afac25c5a992207d38722/docs/HANDBOOK.md) (`docs/HANDBOOK.md`, read it from the pinned kit commit, the tag v0.70.0 (b8b6fc1); DECISIONS O301). This file keeps only what is Mini Games' own.

Taking over from another session: read [docs/HANDOVER.md](docs/HANDOVER.md) first (state, plan, hold rule).

## Sources

- The specification in `docs/spec/` governs behaviour. If it is silent or contradictory on a point, do not invent a rule: implement the rest and list the question in the report.
- Decisions: `docs/DECISIONS.md` (from 2026-12-14); settled ones are in `docs/archive/DECISIONS-settled.md` (O306). Do not reverse one without a task that says so. Settings and their defaults: `packages/contracts/src/settings/` and `games/<game>/src/settings.ts` (catalogue: spec 08); do not change a default unless the task says so.
- The one open list is `docs/BACKLOG.md`; a task that closes an item moves it out in the same commit. Old night sheets, audits and earlier lists are in `docs/archive/`.

## Architecture

- Layers: `domain` ← `application` ← `apps/server`. `domain` and every `games/<game>/src` have no I/O, no clock, no randomness except injected ports. `contracts` holds every shape shared across the wire.
- A game plugs in through the game-module contract (spec 04 §4). Adding a game never changes platform code; if it seems to, stop and report it.
- The client never computes feedback, cooldowns, placings or standings, and never receives a secret before the round has ended.
- File ≤ 300 lines (test files and `e2e/**/*.spec.ts` ≤ 400), function ≤ 60 lines, complexity ≤ 12 (lint enforces them). Every source file starts with the standard header (spec 10 §3).
- Colours come from tokens (`packages/ui/src/tokens.css`, `var(--…)`), never a literal in a rule (`noFixedColours.test.ts`).
- Login: standalone has its own login; embedded (`SMG_AUTH_MODE=website`) only the website's login is reachable; in production `SMG_AUTH_MODE` without a value refuses to start (O307).

## Game versus kit

- The kit owns layout, fit, scroll boxes, strips and their data attributes. Our code does not write, remove or override kit state (`data-sk-*`, `--sk-*`, `.sk-*`; a game may only set what the kit documents for it, such as `--sk-list-ground`), and builds nothing around a kit fault: it is reported with the screen (HOW-TO-CHECK "Review pictures for the kit"), the window, our branch and commit.
- The reference project `seasonal-bingo-royale` and every other repository are read-only from here.

## Git and tests

- Screenshots never go into a working branch (`reports/` is git-ignored); a played match's pictures go to an orphan branch `shots/<night>`; only the latest run's are kept.
- Accounts a test creates are removed by it; matches it creates are aborted, never deleted. Never disable a trigger, constraint or other protection.
- The command guard (`.claude/hooks/command-guard.mjs`, tested by `e2e/commandGuard.check.ts`) refuses a command that changes state and has `&&`, `||`, `;`, a pipe or more than one command line, and refuses `git worktree`, forced pushes and history rewrites. Read-only commands may be chained (O305).
- After a change: the unit tests of the touched files, typecheck, lint, and the changed part on one screen in one window (HOW-TO-CHECK has the commands). Never a full local `pnpm verify` or full local e2e; the proof of a task is the draft PR's CI run on the last push.
- Once at the end, for a change that can alter a screen: the touched screens at the owner's windows (1280x630 and 1279x663 at DPR 1.5, 390x844), pictures looked at full size, with the hardest data (longest names, most players, largest numbers). A played match only where the change can have altered what it shows (O304).
- A kit round or tag (2026-12-29): the work is the re-pin (manifests, workflows, CLAUDE.md, HANDOVER, lockfile with the tarball's checksum, the ops pin at a tag), CI and CodeQL, and the checks of what that round touched. No Sweep, played match or Browsers for it.
- What proves a change to a screen (standing rule of 2027-01-01; the long form is HOW-TO-CHECK "What proves a change to a screen"):
  1. A change to how a screen looks is proven with the screen bench: the screen drawn from its recording at 1280x630@1.5, 1279x663@1.5, 390x844 and 412x915@2.625, compared with the baseline artifact of `pictures.yml`; every picture that differs is opened and looked at. No played match and no Sweep for that.
  2. The played match (both modes), the Sweep and Browsers run once at the end of a whole rebuild, or when the change touches the game's flow, the server, or what a recording contains. Never per piece, never per fix.
  3. A screen without a recording gets its recording and mount first, in the same task, if the task changes that screen.
  4. After a merged visible change the baseline is taken again on master (`gh workflow run pictures.yml --ref master`), so the next comparison starts from master's state.
- Read the last nightly runs before an order's other work (`gh run list --workflow <file> --branch master`); anything red goes on the fault list.
- Nothing that takes longer than 5 minutes runs on the PC (picture sets, played matches, sweeps, whole-repository gates): it is a GitHub workflow, and the PC runs only the tests of what changed, one heavy command at a time. A wait for a run is a background command. A limit is never raised to get past a stop; the rules and the table of what hit a limit are in HOW-TO-CHECK "Time limits and restarts".
- Long logs go to the git-ignored `logs/` folder; read only the failing part. Test runs print failures only (`--reporter=dot`).

## Safety

- Never print, log or commit secrets, keys, `.env` values or dumps; no `.env` changes; no signing keys. No real e-mail addresses or host names (`example.org`). Nothing on the VPS.
