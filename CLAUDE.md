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
- Screenshots never go into a working branch: images under `reports/` are git-ignored. The played match's pictures (How we check, "A played match proves it") go only to an orphan branch of their own (`shots/<night>`, nothing else in it). Only the latest run's pictures are kept: pushing a new run's deletes every earlier `shots/*` branch on origin and locally, the older images under `reports/` and every sk-compare folder of Mini Games but the latest (DECISIONS O231, amending T146).
- The played match's pictures are not limited in number and are taken in light mode; further screenshots only when a defect is visible only in a picture or the owner is to look at something the match does not show (dark only when the change is about dark mode); no multi-agent screenshot reviews (DECISIONS O233, amending O70).
- Checks run on GitHub, never twice and not on the owner's machine, which also runs other projects (DECISIONS O147, amending O64): a branch gets a draft PR to master (draft, its title starting "Draft:"), so every push to it runs the full CI once, as the pull request's run (CI runs on pull requests to master and on pushes to master only, DECISIONS O156); what CI finds is fixed and pushed again. Locally only the fast tests of the package or game being changed run, and a single journey only to reproduce a CI failure; no full local `pnpm verify` and no full local e2e. The proof of a task is the draft PR's CI run on its last push (report its run id and result), and for a change that can alter a screen one played demo match (O233). Repeated runs only when a test's flakiness is the subject. The merge gate and every push to master run `pnpm verify` plus the e2e suite in Chromium only, in parallel jobs and without the layout sweep, which has its own workflow, `.github/workflows/sweep.yml`: every night on master, by hand on a branch (`gh workflow run sweep.yml --ref <branch>`, waited for with one blocking command), never in full on the owner's machine; its findings are fixed together and only what a fix can change is checked again, and a red nightly run is listed in OPEN's "Layout sweep findings" and fixed before the next merge (DECISIONS O170); Firefox and WebKit run every night on master (and when started by hand, `.github/workflows/browsers.yml`), nobody waits for them, and a failure there is listed in OPEN's "Firefox/WebKit findings" and fixed later in a batch (DECISIONS O103, amending O69).
- Run commands one at a time. Do not chain them with `&&`, `;` or `|`; chained commands do not match the permission rules and make the owner approve them by hand.
- A command guard enforces this (DECISIONS O180): the PreToolUse hook `.claude/hooks/command-guard.mjs`, registered in `.claude/settings.json`, blocks a Bash or PowerShell command that has `&&`, `||`, `;` or a pipe `|` outside quotes or more than one command line (a single heredoc is one command; redirections such as `> log.txt 2>&1` are fine), `git worktree`, a forced push (`--force`, `-f`, `--force-with-lease`, a `+refspec`), `git filter-branch`, `filter-repo` and `replace`, an agent started with isolation `worktree`, and a command it cannot parse (an unbalanced quote). It says in one line what to do instead. A session loads it at its start: restart the chat once after pulling it.

## Working routine

Since 2026-12-14 (DECISIONS O248). Where a line elsewhere in this file differs, this section holds.

- A fault found during the work is fixed right away, not reported. Report only when no known fault is
  left. A cosmetic fault is a fault and is fixed too.
- When a fault appears, first check whether the last change caused it. If so, rework that change so
  that the old fault stays fixed and the new one is gone; never a patch on top.
- Before repairing a spot, look in the git history whether it was repaired before. If more than once,
  rework it at its cause instead of repairing it again.
- After each change, a small test of exactly what changed: the unit tests of the touched files, and
  the changed part on one screen in one window ("How we check", O263).
- One final test at the end, only when all small tests pass (a kit adoption is no reason for one, "How we
  check", O296): the screens the task touched, opened directly (demo state, scene or dev route) at the
  three windows, with the longest names and full content, every picture looked at full size. No
  played matches, no long runs; one game's test at a time on this machine, leaving cores free.
- What needs the owner (whether something is meant, or a change to how a screen looks by design) does
  not stop the work: leave that item, finish everything else, and list it at the end as a question
  with a picture and a proposal.
- Nightly runs always check the current state (owner rule of 2026-12-15, DECISIONS O257). Every
  nightly workflow (the browser suite in every browser, the played match, the sweep, the security and
  quality jobs) runs on master with the kit version master uses. When the kit version changes, every
  workflow that names one (a `uses: weudlll-cyber/seasonal-kit/.github/workflows/<file>@<commit>`) moves
  to it in the same change; Renovate keeps those pins and the package in one group.
- Every order starts with the last nightly runs: before any other work, read the results of the last
  night's scheduled workflows (`gh run list --workflow <file> --branch master`, per workflow,
  docs/HOW-TO-CHECK.md §9). Anything red, or a finding a nightly run lists, goes on the order's fault
  list and is fixed under this routine, not reported separately. A run that could not run at all
  (install, timeout, runner) is an obstacle and is removed.
- The owner's windows: 1280x630 and 1279x663 at DPR 1.5, and 390x844. Items outside these windows
  stay out.

## How we check

The kit's handbook, "How we check" (kit K82, K110; taken with the move to v0.36.0, T445). Where it
and a line under Git differ for a task, the task block names which holds.

**How to run each check:** [docs/HOW-TO-CHECK.md](docs/HOW-TO-CHECK.md) (owner decision
2026-12-09). Read it before the first check of every task. Whenever you had to search, guess or
retry to run a check, write the working way into HOW-TO-CHECK.md in the same commit as the work.
A run that searches for something the sheet already answers shows a defect of the sheet: fix the
sheet.

- **"Done" for a piece means built, pushed and quick-checked.**
- **A small task:** check tiers 1 and 2 below. Do not wait for CI between the pieces of a chain,
  look at the latest run once at its end and before a merge, and fix a red run on the same branch.
- **A big move** (a migration, many known changes; a kit adoption is none, below):
  1. Build all changes first; between them only the typecheck, the lint of the touched files and
     the unit tests of the touched package. Then one round of the real checks, each once: the
     browser specs that cover the changes, the played match, a rehearsal where ops
     changed, the draft PR's CI. A fault is fixed and only what the fix can have changed is checked
     again.
  2. No sweep at the end: it runs only nightly on master (`.github/workflows/sweep.yml`, O170,
     O233), never in full on the owner's machine. A red night is fixed as OPEN's "Layout sweep
     findings" says.
  3. No walks or measurements between pieces. A walk of its own only for what the played match
     cannot show, named with its reason.
  4. The report says how many played runs there were and why. An exemption names its reason: a kit
     part (`file:line` in the kit) or an owner decision (its number). Anything else is fixed.
  5. Line counts come once, at the hand-over, for the whole branch against `master`.
  6. One written report (the night sheet) holds fixes, exemptions, decisions and kit findings; the
     final message gives only the pushed commits, the CI result, the open questions with a
     proposal, new kit findings and the report's path.
  7. A rehearsal covers only what the change can have altered: first list what changed in those
     paths (the CHANGELOG and the diff, `file:line`), then rehearse those.
- **A kit adoption** (owner rule of 2026-12-18, O296; it replaces every earlier line that makes a kit adoption
  a big move or a task with its own final test): take the new kit version (the Renovate PR, or bump it on
  the working branch), let CI run, and go on. Build and check nothing by hand for the adoption itself; if a
  final test is running only because of a kit adoption, do not start another one for it. We test only where
  we change our own code, for example deleting an own solution that a kit part now covers, or acting on a
  note the kit gave us: a small test of exactly that spot, then once at the end the owner's three windows
  for that spot only. Other sizes and browsers stay the nightly runs' job.
- **A kit finding** names the screen from the list in HOW-TO-CHECK §10, the window, and our branch and
  commit, so that the kit reproduces it with `pnpm review:pictures` before it fixes anything. We build
  nothing around a kit fault in our own code.
- **Review pictures for the kit** ([docs/HOW-TO-CHECK.md §10](docs/HOW-TO-CHECK.md)): from kit v0.66.5 on
  the kit clones this repository on the working branch named there and produces our pictures at the
  owner's three windows. Whenever a task opens a working branch, the same task changes that line to the
  branch's name in its first commit, and changes it back to `master` in its last commit, the one that is
  merged.
- **A played match proves it** (kit K171, owner decisions 2026-12-12, O231, O233; since 2026-12-14
  the Working routine's direct screen check stands in its place and in O237's below, O248, and
  `pnpm play` runs only where a task asks for it): a change that
  can alter a screen is proven by one played demo match watched all the way through and looked at,
  not by measurements of single screens at chosen moments: a fixed moment is a sample and can miss a
  fault that appears later. `pnpm play`: every game, animations on, lobby to final result, as host,
  player, player out and spectator, at 1280x630 and 1279x663 (150 %) and 390x844, with the hard
  cases forced (30 players, the longest names, the viewer's own row pinned, full live lists), the
  probe every 5 s and at every change of phase. The author looks at every picture at full size, then
  Plan-Claude, before the owner tests. Only the latest run's pictures are kept. A change that cannot
  alter a screen needs no match; the report says why. The commands: HOW-TO-CHECK §8. The sweep is
  not the proof.
- **A repair must not create a new fault** (owner decision 2026-12-13, O237; the kit and every
  game). The exact steps: HOW-TO-CHECK §8.
  1. Every played-match run is compared with the previous run on the same branch: a table of NEW,
     GONE and STAYED findings, each with role, window and match time, and counts by kind (text size,
     overlap, cut, sign, other).
  2. A NEW finding counts as caused by a change since the previous run: name the commit and the line,
     and rework that change so that both the old and the new fault are fixed. No second patch on top.
  3. Every report of a run that can alter a screen carries the table and the causes.
  4. The owner tests only a state whose last run has no NEW finding and no known fault at his windows
     (1279x663 and 1280x630 at DPR 1.5).
  5. Each run's findings are kept as data: sk-play (kit v0.63.0) keeps the last run of each branch
     in the play folder's `history/`, compares the next one with it and fails on a NEW finding; the
     push of the pictures takes it along (D2 still deletes the earlier runs' pictures). Faults seen
     only in the pictures are listed in the night sheet.
- **Where a part stops shrinking or growing** (kit K171): every rule that lets a part shrink or grow
  states where it stops: big enough to read as itself, or not shown. A rule without a stop point is
  a defect of the rule. Our parts and their stops: docs/STOP-POINTS.md.
- **The sweep:** a game server's request limit is met with the screen's `setup` (a fresh sign-in),
  never by loosening the limit; an owner's floor of visible items is declared as `floors`.
- Never re-run a check on an unchanged tree. Wait for CI with one blocking command.
- **An order's checks** (owner rule of 2026-12-16, DECISIONS O263, replacing O262; it holds over
  every other line here and in an order's own check steps):
  1. After each change only a small test of exactly what changed: the unit tests of the touched
     files, and the changed part on one screen in one window. No pass over all screens, windows or
     browsers between changes. "Check every … at the three windows" in an order means the one final
     test.
  2. Once, at the very end, the final test of the screens the order touched: 1280x630 and 1279x663
     at DPR 1.5 and 390x844, in Chromium, every picture looked at full size. No sweep and no browsers
     run belong to an order: other sizes and browsers are the nightly runs', and what they find goes
     into the next order. A fault an order names at another size or in another browser is checked
     once, there, at the end, and nothing around it.
  3. A merge is approved when the draft PR's CI is green and no known fault at the three windows is
     left (a kit cause is listed in docs/OPEN.md with the kit's file:line).
  4. Where a solution seems to need a break of this rule, the report says so; it is not done.
- Until Mini Games' own way to the server, the browser suite without the sweep stays on pull
  requests (O160, amended by O170).
- **Fixed data and nightly cases** (owner decisions of 2026-12-17, DECISIONS O277): comparisons
  after a change use fixed, hardest test data (the longest names, the most players, the largest
  numbers). The nightly runs play one random case per game a night; a case they find goes into the
  fixed data; the fixed set stays small; a nightly run stays within about one hour.
- **What the kit lacks** (O275): report it to the kit planner before building; build nothing of the
  game's own for it.

### Check tiers

The kit's handbook, "Check tiers" (kit K150; taken with the move to v0.56.0, O208). The one rule for
what runs where; here the browser suite without the sweep stays on every pull request (O160, above).

1. **Every change, locally:** lint and format check of the touched files; typecheck; the fast tests
   of the touched packages with a quiet reporter (dot); a browser spec only when the change touches
   what that spec checks (a UI text, test id, route, event wording), that one spec in one browser.
   The dependency audit (`pnpm audit --audit-level high`, all dependencies, not `--prod`; K132, T457)
   before a task's first push and after a red `security` job, fixed in the same push. **Never a full
   local run** (`pnpm verify`, the whole browser suite, full coverage), unless a GitHub run is red
   and its log cannot explain why.
2. **On GitHub, per pull request** (`.github/workflows/ci.yml`): the full `verify`; the browser
   suite in Chromium without the sweep (O160); the image's size budget only when a Dockerfile, a
   compose file or the lockfile changed; the kit's `scan` on every change that is not docs only. A
   **docs-only change** (Markdown at the root, `docs/**`, `reports/**`, `.github/**/*.md`; never
   Markdown a test reads, here `docs/PRIVACY-DATA.md`) runs only the docs job with the format check
   of the changed files, and `security` with gitleaks; the other jobs report as skipped, which
   satisfies a required check. The kit's change detection (`changes.yml`) **fails closed**: no base,
   a base it cannot fetch or a failed diff runs every job. CodeQL runs as today.
3. **Nightly:** Firefox and WebKit (`browsers.yml`, O103), the sweep on master (`sweep.yml`, O170),
   knip (`knip.yml`, report only, K151) and the tools that come later (mutation testing).
4. **Before any production release:** everything, including a played match (O233), the
   last nightly sweep on master, the before/after images for the owner (`sk-compare`, K140) and ZAP
   (`scan.yml`).

**Sabotage proofs** (break the behaviour once, see the test go red, restore) only for the tests that
guard sign-in and sessions, 2FA and recovery, roles and rights, encryption, CSRF, Origin and proxy
trust, deletion and personal data. Everywhere else a new test needs none.

**Reports are short:** the commits, the CI run and its result, what was checked locally, the open
questions; a task block that asks for more (a night sheet, lines per file) is followed.

### Where a check may look and write

The kit's handbook, "Where a check may look and write" (kit K125; taken with the move to v0.40.0,
T450).

| Rule                                                                                                                                                                                                     | Why                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| A change that matters only on a server (a database health check over TCP, say) is made with the game's way to the server and rehearsed there with a fresh install, not as a change of its own before it. | Where it matters is the only place it can be seen to work; a change made apart is checked by nothing and found wrong during the move to the server.  |
| Browser tests, sweeps and measurements never write the owner's development database: they use their own database or schema, created fresh and thrown away.                                               | The owner looks at the game in that database; test accounts and matches left there cannot be told from the owner's own, and some tables only append. |
| Browser journeys use fixed seeds and handle every outcome chance can give. A test that fails on a lucky outcome is a test defect, not a flaky run to repeat.                                             | A run repeated until it passes hides the defect and costs a run each time; the same seed shows the same screen to whoever reads the failure.         |
| A website-mode part is looked at in the local preview before a merge (docs/HOW-TO-CHECK.md §2, "The local website-mode preview"); the real shared call only on the website.                              | The back link, the step badges, the header and the call's slot appear in website mode only, and the preview's call is a stand-in.                    |

Here: the runs' databases are `smg_test`, `smg_e2e_website`, `smg_load` and `smg_review`, dropped at each run's
end (docs/spec/09-testing-strategy.md §1.1); a measurement by hand runs against such a stack, never
against `pnpm dev`; the preview is `pnpm preview:website`.

### A screen meant to fit

The kit's handbook, "A screen meant to fit" (kit K127, K128; taken with the move to v0.42.1,
O169, T451; one edge per switch and the re-check's floor size, kit K129, with the move to v0.44.0,
O172, T456).

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                       | Why                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| A screen meant to fit (a round, the screens between rounds, a result, a lobby with a few entries) shows no page scroll at any desktop size, and its panels show their content whole.                                                                                                                                                                                                                                                       | A player who must scroll during a round misses what changes, and a cut panel hides a result.    |
| A list longer than the window scrolls inside its box, and the box keeps a floor of items in sight (the sweep's `floors`).                                                                                                                                                                                                                                                                                                                  | An unbounded list pushes the rest of the screen away; a box without a floor shrinks to nothing. |
| Where layout alone cannot fit, use the kit's fit (`useFitScale`, `fit.css`, scale floor 0.6), never fixed sizes.                                                                                                                                                                                                                                                                                                                           | Fixed sizes fit one window; the fit follows every window and keeps the readable floors.         |
| The sweep looks at the edges, not at every real window: its five window sizes and one size just below each width or height where the game's own layout switches, the tighter side (`edges`, `e2e/sweepLooks.ts`, K129).                                                                                                                                                                                                                    | Between two edges a layout only stretches, so more sizes cost time and find the same.           |
| A re-check after a fix runs only what the fix can change. Size or spacing: the probe and the floors at the sizes where the finding appeared, plus 1920x950, 1024x600, 320x568 and the 32 px font, without axe; where the fix can change a floor, the floor's own size too, since a narrowed walk leaves a floor of other sizes out and only says so. A colour: contrast only. A match needed to reach screens is played once per re-check. | A full walk after every fix repeats what the fix cannot have changed.                           |

## Working cheaply

Spend fewer tokens without testing or checking less (the rules Seasonal Bingo Royale has had since 2026-11-06, DECISIONS T421).

- Test runs print failures only: `pnpm exec vitest run --reporter=dot <project or file>` and `pnpm e2e --reporter=dot <file>` (the repository has no quiet script). Never read a passing run's output.
- Long logs (installer tests, load checks, CI job logs) go to a file in the git-ignored `logs/` folder; read only the failing part (search or tail).
- Screenshots are for the owner, not for checking: check with assertions, and open an image only when an assertion cannot decide it (the proof of a screen: How we check, O233).
- Wait for CI with one blocking command, `gh run watch <id> --exit-status` with its output sent to a file in `logs/`, not by polling.
- Read large files by searching first and reading only the lines needed.
- Never re-run a check on an unchanged tree.
- The dependency audit before the first push: "Check tiers", tier 1.
- A flaky test is fixed at its cause the first time it flakes, not re-run (the nightly Firefox/WebKit findings stay batched, Git, O103).

## Before reporting

Push; the proof is the draft PR's CI run on the last push, not a local full run (Git, O147). Report the CI run id and its result, and: lines before/after per touched file, what was removed, what was extracted, what was reused, what was noticed but left alone, test results, and for visible changes what the owner should look at (Quick Test seed when available).
