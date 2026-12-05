# Night sheet, 2026-12-06: the Mind Games round's table look

Written for the owner, who looks at `feat/mind-games-table` (draft PR) in the morning. The chain of 2026-12-05/06: piece 1 (the merge of `feat/production`), piece 2 (Renovate), piece 3 (the table look), piece 4 (the Seasonal Target measurement). Every "green" below names its workflow (CI, Sweep, Release) and its run.

## Piece 1 — the merge (done)

- `feat/production` at `7ac0527` (326423a plus the test helper `expectSeasonlessIntro`) was merged into `master` with a merge commit, PR #62, `08b0e3d`. CI 47458677283 (workflow CI, all jobs including `verify`), Release 47458677053 and CodeQL 47458676664 on `7ac0527` were green. The first approval named `326423a`, whose own CI (47456796388, workflow CI) was red in `verify` (a lint error of mine in `e2e/mindGames.spec.ts`); I had mistaken the green Release run 47456797021 for it. The chain stopped there, the owner approved `7ac0527`.
- Master's CI for the merge commit: run 47460118292 (workflow CI), green, no job red.
- `feat/production` and `feat/kit-0.22` were in `master` (`git merge-base --is-ancestor`) and deleted on origin and locally; draft PR #57 shows as merged because its commits were part of #62.
- Remaining heads on origin: `master`, `renovate/digests-pin`, `renovate/postgres-19.x`, `renovate/typescript-7.x`.
- `pnpm exec sk-compare --clean mini-games` removed `C:\Users\weudl\SeasonalCompare\mini-games`.

## Piece 2 — Renovate (done as far as it could)

- #59 (minor and patch updates): master merged into the branch by a merge commit (the lockfile conflicted and was made again with `pnpm install --lockfile-only` from master's), `pnpm audit --audit-level high` found no high (1 low, 4 moderate), CI 47461490072 (workflow CI, all jobs green) on `00c6950`, merged as `0628d58`, master CI 47462371365 (workflow CI) green, branch deleted.
- #12 (the Node pin): already up to date with master (Renovate rebased it); its check `renovate/stability-days` is pending (minimum release age), `verify` was still running. Not merged: not all checks are green. Needs the owner's word or a later look.
- #60 (Postgres 19) and #47 (TypeScript 7) untouched, as instructed.

## Piece 3 — the table look (running)

See below.

## Piece 4 — the Seasonal Target measurement (open)

Not started.
