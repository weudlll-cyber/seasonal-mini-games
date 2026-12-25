## LEDGER

packages/ui/src/scene/sceneFrame.test.tsx | read | S24-5
packages/ui/src/scene/seats.css | read | S24-4
packages/ui/src/scene/useBox.ts | read | S24-6
packages/ui/src/scene/useFlash.ts | read | S24-6
packages/ui/src/scene/useSceneView.ts | read | no finding
packages/ui/src/tokens.css | read | S24-1, S24-2
packages/ui/tsconfig.json | read | no finding
pnpm-workspace.yaml | read | S24-3
prettier.config.js | read | no finding
renovate.json | read | no finding
scripts/gitleaks-staged.sh | read | S24-7
scripts/review-pictures.mjs | read | S24-8
tsconfig.base.json | read | S24-9
tsconfig.bundler.json | read | no finding
tsconfig.json | read | no finding
vitest.config.ts | read | no finding

## FINDINGS

### S24-1 [magic-number] [duplication]

- Where: packages/ui/src/tokens.css:54-307
- Today: about 250 `--art-*` tokens named by their own value (`--art-ffffff: #ffffff`, `--art-rgb-0-0-0-12: rgb(0 0 0 / 12%)`), generated to satisfy noFixedColours.test.ts. A token named by its value is a literal in disguise: it has no meaning, and a colour change means renaming it in every rule. The file is 318 lines, over the 300-line rule, because of this block. Many are near-duplicates that differ by one step (3d4a55/3e4a55, 4a5468/4a5560/4a5662, 8a5a00/8a6100/8a6400, eef1f8/eef2f5/eef2fb/eef3f7/eef4f9, ff4a3d/ff4d3d, ff8a7a/ff8a80).
- Simpler: give the art colours meaningful names per scene (vault, felt, heat scale, figure skin), merge near-identical shades, and keep the block in its own file (art.css) so tokens.css is under 300 lines. Alternatively let each scene stylesheet hold its own scene-scoped `--felt-*` variables.
- Owner sees a difference: no for exact merges; near-duplicates would shift a shade by one step (barely visible).
- Size: large (touches every scene stylesheet and every game's CSS).

### S24-2 [duplication]

- Where: packages/ui/src/tokens.css:42-49 against 206 and 237
- Today: `--color-board: #f6f3ea` and `--color-board-line: #d9d3c2` are repeated as `--art-f6f3ea` and `--art-d9d3c2`. `--color-ball-ink` and `--color-board-ink` are the same value as `--color-board-marked`. Two tokens hold the same value.
- Simpler: one token per value, the art names alias the semantic ones (`--art-f6f3ea: var(--color-board)`) or the reverse.
- Owner sees a difference: no.
- Size: small.

### S24-3 [stale-comment]

- Where: pnpm-workspace.yaml:39-41
- Today: the comment says "8.23.2 fixes it", but the override pins `ws@8.21.3: 8.23.4`. It also says socket.io-adapter 2.5.8 and engine.io-client "pull ws 8.21.3", which may no longer hold (not checked against the lockfile). Overrides are dated version pairs that rot.
- Simpler: correct the comment to 8.23.4, and re-check each override against pnpm-lock.yaml. Drop the entries the parent packages have already moved past.
- Owner sees a difference: no.
- Size: small.

### S24-4 [patch-on-patch] [magic-number]

- Where: packages/ui/src/scene/seats.css:116-171
- Today: the name placement is built from 4 combinations of `[data-v][data-h]`, each with its own rotate and transform-origin. The round-end case (`data-end`) is a second layer that undoes the first (`top: 0; bottom: auto; transform: translateY(-50%)`). It has to win on specificity, so it repeats `.smg-ring .smg-seat[data-end='true'][data-v][data-h]`, a raised-specificity selector. The magic numbers 0.42, 0.1 and 0.6 appear as bare multipliers. `.smg-seat[data-phase='leave']` is overridden again in the reduced-motion block.
- Simpler: set the name's side (sign) as a custom property per seat (`--side: 1 | -1`, `--up: 1 | -1`) and compute one transform. Make the end case its own `data-place` value instead of an override. Name the three factors as tokens.
- Owner sees a difference: no (same picture), provided it is checked at 390 px and 1280x630.
- Size: medium.

### S24-5 [duplication] [kit-overlap] [FOR THE KIT?]

- Where: packages/ui/src/scene/sceneFrame.test.tsx:76-82, 98-112
- Today: confirms the known `data-sk-own-pin` / `data-sk-own` copies. The scene ranking renders the own row twice (the pinned copy with `data-sk-own-pin="top"` and the row at its place). The test then checks that the copy and the row are both marked, which pins down the doubling. The ranking's flash is checked per list, so every ranking component has its own flash and its own pin.
- Simpler: if the kit's ScrollBox can pin the viewer's own row (own-pin) from a single row marked `data-sk-own`, the game renders each row once. This is for the kit, with no workaround on our side.
- Owner sees a difference: no.
- Size: medium.

### S24-6 [two-mechanisms] [magic-number]

- Where: packages/ui/src/scene/useBox.ts:22; packages/ui/src/scene/useFlash.ts:22-35
- Today: useBox starts at width 500 (a bare number to stand in for "no layout in a test") and implements its own ResizeObserver plus rAF. Any other kit or ui hook that follows width does the same, so this is probably a copy (not checked against the kit's react hooks). useFlash passes its dependency through `JSON.stringify` and then `JSON.parse` in the effect, which round-trips the data only to get a stable dependency. 1_200 ms is repeated in the CSS flash time and is not shared.
- Simpler: if the kit has a width hook, use it (FOR THE KIT otherwise). In useFlash, keep the previous signature map in a ref and compare it directly. Share the flash time between the hook and the CSS through one custom property.
- Owner sees a difference: no.
- Size: small.

### S24-7 [duplication] [config/ops] [FOR THE KIT?]

- Where: scripts/gitleaks-staged.sh:10-15
- Today: a copy of the kit's own script from v0.48.0, with the gitleaks image digest pinned a second time (also in ci.yml's GITLEAKS_IMAGE). The kit is at v0.67.6, so the header says "at v0.48.0" and the copy may be behind. Two places hold the digest, so Renovate can bump one and not the other.
- Simpler: the kit exposes the script (as it does for ops) and lefthook calls it from node_modules/@seasonal/kit. Failing that, one place for the digest.
- Owner sees a difference: no.
- Size: small.

### S24-8 [config/ops]

- Where: scripts/review-pictures.mjs:43-77, 106-113
- Today: 130 lines whose bigger half is finding pnpm on Windows (windowsPnpm plus a three-way ternary in pnpm()). `useKit` edits pnpm-workspace.yaml by regex on `^overrides:\n`, so it breaks on a CRLF checkout or if the key moves. The 3_000 ms and 60_000 ms waits are bare numbers in untilStopped. The header says it must run in a scratch clone because it rewrites the workspace file.
- Simpler: pass the kit through an environment variable or `pnpm --config.overrides` instead of rewriting a tracked file. Run playwright through `process.execPath` with pnpm's JS path only. Name the waits.
- Owner sees a difference: no.
- Size: small to medium.

### S24-9 [stale-comment]

- Where: tsconfig.base.json:7-8
- Today: "Used by" lists packages/{game-sdk,domain,application,contracts}. coverage in vitest.config.ts also has packages/guess-engine, so the list is probably incomplete (the package was not opened to confirm). tsconfig.json includes only `*.js, *.ts`, so scripts/review-pictures.mjs is not type-checked although it is JS under `checkJs` rules elsewhere.
- Simpler: drop the "Used by" list (it goes stale) or complete it. Add scripts/*.mjs to the include.
- Owner sees a difference: no.
- Size: small.
