# Repair audit 2026-12-13 (`fix/scene-faults`)

## Changes of this night

Each: place (file:line) · earlier repairs removed · why it is at the cause.

| Place                                                                                                                                                                        | Earlier repairs removed                                             | Why at the cause                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------- |
| Dependency versions: `package.json`, the packages' `package.json`, `Dockerfile:17` and `:50`, `.nvmrc`, `.github/workflows/codeql.yml`, `pnpm-lock.yaml` (Renovate #68, #12) | none: version numbers only                                          | the versions are named where they are used                     |
| `pnpm-workspace.yaml:44` override `ws@8.21.3`                                                                                                                                | the override's earlier target 8.23.1 is replaced, not added to      | the same override, its one target                              |
| Kit pins: every package.json, workflows, ops/lib/kitops.sh:25 (v0.63.0)                                                                                                      | none                                                                | the version is named where it is used                          |
| e2e/play/compare.ts and docs/runs/ removed; e2e/play.spec.ts, e2e/play/push.ts                                                                                               | the hand-made comparison (b2dfcd69, 82149551)                       | the kit compares runs itself; two mechanisms for one job ended |
| Play folder: e2e/play/folder.ts (new), e2e/play.spec.ts, e2e/play/push.ts                                                                                                    | the two copies of the default path (the third went with compare.ts) | one place names the folder, and it names the checkout          |
| Foreign server: e2e/play/badge.ts (new)                                                                                                                                      | none                                                                | every run and measurement proves whose build answers           |
