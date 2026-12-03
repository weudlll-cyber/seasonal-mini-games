# CLAUDE.md — Working rules for this repository

## Language

Everything in this repository is English: code, comments, commit messages, docs, UI strings.

## Source of truth

- The specification in `docs/spec/` governs behaviour. Read the sections a task names before changing code, and cite them in the report.
- If the spec is silent or contradictory on a point you need, do not invent a rule: implement the rest, and list the question in the report.
- Decisions and their reasons are in `docs/DECISIONS.md`. Do not reverse one without a task that says so.
- Settings definitions with their defaults live in `packages/contracts/src/settings/` (platform) and `games/<game>/src/settings.ts` (per game), as catalogued in docs/spec/08-admin-settings.md. Do not change a default unless the task says so.

## Architecture rules

- Layers: `domain` ← `application` ← `apps/server`. `domain` and every `games/<game>/src` have no I/O, no clock, no randomness except injected ports. `contracts` holds every shape shared across the wire.
- A game plugs in through the game-module contract (docs/spec/04-software-architecture.md §4). Adding a game never changes platform code; if it seems to, stop and report it.
- Client code never computes feedback, cooldowns, placings or standings, and never receives a secret before the round has ended. The server decides; the client renders.
- File ≤ 300 lines, function ≤ 60 lines, complexity ≤ 12. Split by responsibility, not by line count.
- Every source file starts with the standard header (docs/spec/10-repository-structure.md §3). Important blocks get inline comments.

## Hygiene in every task

- Before writing a helper, search for an existing one; name reused helpers in the report.
- No dead code, no unused variables or exports in the area you touched; things noticed elsewhere are reported, not changed.
- Update header comments, inline comments, docs and line references in the same commit as the code.
- When a task closes an item, move it in `docs/BACKLOG.md` from part one to part two in the same commit, then align `docs/OPEN.md`.
- New dependencies: name each one and the reason in the report.
- The reference project `seasonal-bingo-royale` is read-only from this repository. Something there that looks wrong is reported, not changed.

## Git

- Work on the branch the task names. Push after every finished piece of work.
- Merge only when the task explicitly allows it. After a merge, check CI for the merge commit (`gh run list --branch master`) and report it.
- Never force-push or reset. After a branch is merged and the CI run on `master` for the merge commit is green, delete the branch on origin and locally.
- Accounts created for a test are removed by that test; matches it created are aborted, never deleted (the round event log is append-only, docs/spec/06-data-model-api-realtime.md §2.3).
- Never disable a trigger, constraint or other protection. If a task needs that, list it under the owner's questions in the report and continue without it.
- Screenshots never go into a working branch: images under `reports/` are git-ignored; push a run's screenshots, with their `play-through.txt`, only to an orphan branch of their own (`shots/<night>`, nothing else in it), which the owner deletes after the review (DECISIONS T146).
- Screenshots only when the owner is to look at something new, or when a defect is visible only in a picture: at most about 10 per task, light mode only (dark only when the change is about dark mode); no multi-agent screenshot reviews; the author looks at their own few shots and reports only what is wrong (DECISIONS O70, amending O55).
- Checks run on GitHub, never twice and not on the owner's machine, which also runs other projects (DECISIONS O147, amending O64): a branch gets a draft PR to master (draft, its title starting "Draft:"), so every push to it runs the full CI once, as the pull request's run (CI runs on pull requests to master and on pushes to master only, DECISIONS O156); what CI finds is fixed and pushed again. Locally only the fast tests of the package or game being changed run, and a single journey only to reproduce a CI failure; no full local `pnpm verify` and no full local e2e. The proof of a task is the draft PR's CI run on its last push (report its run id and result). Repeated runs only when a test's flakiness is the subject; screenshots per O70. The merge gate and every push to master run `pnpm verify` plus the e2e suite in Chromium only, in parallel jobs and without the layout sweep, which has its own workflow, `.github/workflows/sweep.yml`: every night on master, by hand on a branch (`gh workflow run sweep.yml --ref <branch>`, waited for with one blocking command), never in full on the owner's machine; its findings are fixed together and only what a fix can change is checked again, and a red nightly run is listed in OPEN's "Layout sweep findings" and fixed before the next merge (DECISIONS O170); Firefox and WebKit run every night on master (and when started by hand, `.github/workflows/browsers.yml`), nobody waits for them, and a failure there is listed in OPEN's "Firefox/WebKit findings" and fixed later in a batch (DECISIONS O103, amending O69).
- Run commands one at a time. Do not chain them with `&&`, `;` or `|`; chained commands do not match the permission rules and make the owner approve them by hand.
- A command guard enforces this (DECISIONS O180): the PreToolUse hook `.claude/hooks/command-guard.mjs`, registered in `.claude/settings.json`, blocks a Bash or PowerShell command that has `&&`, `||`, `;` or a pipe `|` outside quotes or more than one command line (a single heredoc is one command; redirections such as `> log.txt 2>&1` are fine), `git worktree`, a forced push (`--force`, `-f`, `--force-with-lease`, a `+refspec`), `git filter-branch`, `filter-repo` and `replace`, an agent started with isolation `worktree`, and a command it cannot parse (an unbalanced quote). It says in one line what to do instead. A session loads it at its start: restart the chat once after pulling it.

## Working cheaply

Spend fewer tokens without testing or checking less (the rules Seasonal Bingo Royale has had since 2026-11-06, DECISIONS T421).

- Test runs print failures only: `pnpm exec vitest run --reporter=dot <project or file>` and `pnpm e2e --reporter=dot <file>` (the repository has no quiet script). Never read a passing run's output.
- Long logs (installer tests, load checks, CI job logs) go to a file in the git-ignored `logs/` folder; read only the failing part (search or tail).
- Screenshots are for the owner, not for checking: check with assertions, and open an image only when an assertion cannot decide it (when to take them: Git, O70).
- Wait for CI with one blocking command, `gh run watch <id> --exit-status` with its output sent to a file in `logs/`, not by polling.
- Read large files by searching first and reading only the lines needed.
- Never re-run a check on an unchanged tree.
- A flaky test is fixed at its cause the first time it flakes, not re-run (the nightly Firefox/WebKit findings stay batched, Git, O103).

## Before reporting

Push; the proof is the draft PR's CI run on the last push, not a local full run (Git, O147). Report the CI run id and its result, and: lines before/after per touched file, what was removed, what was extracted, what was reused, what was noticed but left alone, test results, and for visible changes what the owner should look at (Quick Test seed when available).
