# Mini Games: the production parts, second night (2026-12-02)

Branch `feat/production` (draft PR #62), from `d6f2d6e` to its head. Not merged. Nothing on any server; no tag, no release. Written for the owner, who reads it in the morning. The last piece (the CSS split) is on `feat/kit-0.22` and has its own section.

## Done

1. **`master` merged in** (`5d3088e`, no rebase). The textual merge left two `ws@8.23.1` entries in each of the lockfile's `packages` and `snapshots` sections (this branch and `master` had both added it); the second of each is removed by hand, and `pnpm install --frozen-lockfile` accepts the result. A re-resolve (`pnpm install --lockfile-only`) was tried first and moved 858 lines, so it was thrown away. The lockfile's other differences from `master` are this branch's own kit pins (v0.42.1). `pnpm audit --audit-level high` (T457): three moderate findings, no high.
2. **A player exports their data (T459).** `GET /api/v1/me/export` in both modes, the account page's "Download my data" above the deletion, limited like the deletion with a limiter of its own. Read from Bingo's `accountExport`, not copied; the shape is wider because this game keeps more per person. What is in the file and what is not: [PRIVACY-DATA.md](../PRIVACY-DATA.md) "What an export does". Standalone mode has an account page, so the button is there in both modes (no fork). Spec 06 and 07 and [PROD-READINESS.md](../PROD-READINESS.md) are updated.
3. **A connection lost inside a transaction (T460).** A listener on the client for the transaction's length turns it into the transaction's error and gives the client back as broken; one fake-client test file with three tests.
4. **A time limit for every job (T461).** Read with `gh` from the last 25 green runs of each workflow; the limits are in the table below.
5. **The browser run stops its server before it drops its database (T462).**
6. **This sheet,** the decisions T459 to T462, the backlog and OPEN.

## Time limits

| Job                           | Longest green run seen                                 | Limit now | Note                                                                 |
| ----------------------------- | ------------------------------------------------------ | --------- | -------------------------------------------------------------------- |
| `ci.yml` verify               | 9.6 min                                                | 30        |                                                                      |
| `ci.yml` security             | 0.9 min                                                | 20        | floor                                                                |
| `ci.yml` docs                 | 0.3 min                                                | 20        | floor                                                                |
| `ci.yml` e2e                  | 2 min (45.3 before the job became Chromium only, O103) | 30        |                                                                      |
| `ci.yml` e2e-timing           | 19.1 min (mind-games)                                  | 60        |                                                                      |
| `ci.yml` image                | 1.0 min                                                | 20        | floor                                                                |
| `ci.yml` scan                 | 2.3 min                                                | none      | calls the kit's reusable workflow: a caller cannot set a limit       |
| `browsers.yml` firefox-webkit | 58.6 min                                               | 180       |                                                                      |
| `sweep.yml` sweep             | 36.6 min                                               | 120       | `feat/kit-0.22` sets 60 for its faster sweep (19 min); that one wins |
| `codeql.yml` analyze          | 1.9 min                                                | 20        | floor; named by "every workflow job", not by the task's list         |
| `load.yml` load               | 12.9 min                                               | 90        | already set, 7 times the longest run; left                           |
| `release.yml` check           | no run yet                                             | 20        | floor; a lookup of a tag and a run                                   |
| `release.yml` image           | no run yet                                             | none      | the kit's reusable workflow                                          |

## The proof of the teardown

One local run of `playerNames.spec.ts` in Chromium (the smallest spec): 1 passed, a log of 15 lines with no database error, no "did not stop" warning. Afterwards `smg_test` was gone from the development PostgreSQL and nothing listened on 3740. For comparison, the log of the run of `account.spec.ts` made before the change (three tests) held 925 `[WebServer]` lines, most of them dumps of the errors against the dropped database. The two runs are different specs; the first is the evidence that the errors existed, the second that they are gone for a run that ends normally. (The commit message of the change names the smallest spec for both numbers; the numbers belong to the two runs as written here.)

## Proofs and what is not proven

| What                                      | Proof                                                                                                                                                          |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The export's rows, its secrets, its limit | `apps/server/test/accountExport.integration.test.ts`, 5 tests, once locally against its own Testcontainers database; the authz matrix once with the new row    |
| The export's shape                        | `apps/server/src/auth/accountExport.test.ts`, 3 tests, no database                                                                                             |
| The download in a browser                 | `e2e/account.spec.ts` (3 tests) in Chromium once: the file's name, this account in it, no "password" in its text                                               |
| The lost connection                       | `apps/server/src/db/pool.test.ts`, 4 tests; **not proven against a real PostgreSQL restart** (the fake client emits the event pg emits)                        |
| The time limits                           | **not proven by a run:** a limit shows only when a job hangs; the numbers are from `gh`; `prettier` accepts the files                                          |
| The export in website mode                | **not run:** the route is registered before the website-mode return and the authz matrix covers both modes; no test signs in through the website and downloads |

## Forks taken (today's behaviour kept)

- **The export holds the account's moves only of rounds that ended,** and no secret at all: `round_results.secret` was dropped in migration 0015 (T265), so my first query failed against the real schema and the field is not in the contract.
- **The stop file lives in the temp folder,** not in the repository, so a run leaves nothing in the working tree and CI needs no folder.
- **`sweep.yml` gets 120 here,** not the 60 of `feat/kit-0.22`, because this branch has the old sweep (36.6 min) and the rule is three times the longest run seen. The two branches change the same file; see "Needs the owner", 6.

## Needs the owner

Each with a proposal; none was acted on.

1. **The gitleaks pre-commit hook.** `lefthook.yml` formats only; the CI job `security` scans the full history. Proposal: add a second command that runs `gitleaks protect --staged` and is skipped when the binary is not installed, so a machine without it is not blocked; the owner's machine also runs other projects, so no new tool is forced on it.
2. **The IP address in abuse signals.** A failed sign-in's `abuse_signals.detail` is the address; the audit log keeps one too. The export now hands the person their own. Proposal: keep the audit log's, and store only a prefix in the signal (the kit's rule), with a migration that cuts the existing ones; a task of its own.
3. **The four open Renovate pull requests.**
   - **#12 (pin `node` digests):** green, mergeable. Proposal: merge it after this branch is on `master`.
   - **#59 (minor and patch updates):** red. `verify` fails on lint: a Fastify update deprecates `disableRequestLogging` (`apps/server/src/http/app.ts`, `createFastify`), and the test runs already print `FSTDEP023`. `security` failed on the `ws` advisory, which `master` now overrides. Proposal: a small task that moves to `logController`, then let Renovate rebase.
   - **#60 (postgres 19):** red in `e2e`, last run 2026-11-30. A major PostgreSQL upgrade needs a data migration for any existing volume. Proposal: do not merge before the server rehearsal; close it for now and let Renovate reopen it.
   - **#47 (TypeScript 7):** blocked by typescript-eslint, as in BACKLOG. Proposal: leave it.
4. **The move sheet.** Nothing yet. Proposal: write it during the rehearsal on the server, from the operator guide.
5. **The order of the merges.** `feat/kit-0.22` and this branch both change `docs/DECISIONS.md` (T456 to T458 and O172 there; T453 to T455, O171 and T459 to T462 here), `docs/BACKLOG.md`, `docs/OPEN.md` and `.github/workflows/sweep.yml`. Proposal: merge `feat/kit-0.22` first, then merge `master` into this branch (the conflicts are in documents and in `sweep.yml`, where the kit's file wins), then this branch; the numbers do not clash.
6. **`sweep.yml` on this branch** is the old one with a limit of 120; after `feat/kit-0.22` is on `master`, this branch's merge takes the kit's file with its 60.

## Noticed and left alone

- The tests print `FSTDEP023` (Fastify's `disableRequestLogging` deprecation); the lint of Renovate's PR #59 turns it into an error (3, above).
- `docs/PROD-READINESS.md` row "No IP address in the database" stays open (2 above).
- The ordered end of a run does not apply to journey 36's own website stack (`e2e/websiteStack.ts`), which already stops its server before it drops its database.

## For the kit planning

- A reusable workflow (`scan.yml`, `release-image.yml`) is called by a job, which cannot carry `timeout-minutes`; the kit's own workflows could set theirs, and say so in their template comments.
- Playwright stops its `webServer` after `globalTeardown`: a game that drops a database there needs the server stopped first. The kit's testing notes could say it.

## CI

[Run 46759526054](https://github.com/weudlll-cyber/seasonal-mini-games/actions/runs/46759526054) on `04ebb80`, the one run of this chain on this branch: green in all jobs, on the first attempt. The commits after it change documents only.

## The chain in lines

32 files from `d6f2d6e` to the head before this sheet (the sheet and `pnpm-lock.yaml` apart; the merge of `master` brings its two files, `pnpm-workspace.yaml` among them):

| File                                                 | `d6f2d6e` | Head |
| ---------------------------------------------------- | --------- | ---- |
| `.github/workflows/browsers.yml`                     | 54        | 56   |
| `.github/workflows/ci.yml`                           | 213       | 229  |
| `.github/workflows/codeql.yml`                       | 33        | 35   |
| `.github/workflows/release.yml`                      | 59        | 61   |
| `.github/workflows/sweep.yml`                        | 45        | 47   |
| `apps/server/src/auth/accountExport.test.ts`         | -         | 102  |
| `apps/server/src/auth/accountExport.ts`              | -         | 200  |
| `apps/server/src/auth/accountExportPlay.ts`          | -         | 184  |
| `apps/server/src/db/pool.test.ts`                    | 34        | 102  |
| `apps/server/src/db/pool.ts`                         | 60        | 83   |
| `apps/server/src/http/app.ts`                        | 287       | 290  |
| `apps/server/src/http/routes/accountExport.ts`       | -         | 39   |
| `apps/server/test/accountExport.integration.test.ts` | -         | 178  |
| `apps/server/test/authzTable.ts`                     | 270       | 271  |
| `apps/server/tools/testServer.ts`                    | 33        | 50   |
| `apps/web/src/account/AccountPage.tsx`               | 147       | 149  |
| `apps/web/src/account/ExportData.tsx`                | -         | 76   |
| `docs/BACKLOG.md`                                    | 281       | 283  |
| `docs/DECISIONS.md`                                  | 635       | 639  |
| `docs/OPEN.md`                                       | 43        | 43   |
| `docs/PRIVACY-DATA.md`                               | 63        | 65   |
| `docs/PROD-READINESS.md`                             | 52        | 52   |
| `docs/spec/06-data-model-api-realtime.md`            | 257       | 258  |
| `docs/spec/07-integration.md`                        | 195       | 196  |
| `docs/spec/09-testing-strategy.md`                   | 288       | 288  |
| `e2e/account.spec.ts`                                | 123       | 144  |
| `e2e/globalTeardown.ts`                              | 16        | 50   |
| `e2e/playwright.config.ts`                           | 176       | 179  |
| `e2e/testStack.ts`                                   | 81        | 87   |
| `packages/contracts/src/http/accountExport.ts`       | -         | 145  |
| `packages/contracts/src/index.ts`                    | 113       | 115  |
| `pnpm-workspace.yaml`                                | 41        | 44   |
