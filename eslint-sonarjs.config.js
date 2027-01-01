/**
 * @file   eslint-sonarjs.config.js
 * @brief  The sonarjs block of a game's ESLint config: complex and nested code, added only for the gate (kit K272, K300).
 *         Copied from the kit's docs/templates/eslint-sonarjs.config.js.
 *
 * Responsibility: `sonarjsGate` is a list of ESLint flat-config blocks that is empty unless `SK_SONARJS=1` is set (the
 *                 gate, `sk-gate sonarjs`, sets it), so the game's plain `pnpm lint` runs exactly what it ran before.
 *                 The gate keeps only the `sonarjs/` findings and fails on those that are new against the base branch.
 *                 In the game's `eslint.config.js`: `import { sonarjsGate } from './eslint-sonarjs.config.js';` and
 *                 `...sonarjsGate` at the end of the exported list. Tests and specs are left out: they nest
 *                 `describe`s and repeat their setup on purpose.
 * A game changes: `files` to where its source is.
 * Depends on:     eslint-plugin-sonarjs (devDependency, pinned exactly)
 * Source:         seasonal-kit docs/templates/eslint-sonarjs.config.js (v0.70.0), the block of the kit's own eslint.config.js
 */
import sonarjs from 'eslint-plugin-sonarjs';
import process from 'node:process';

export const sonarjsGate =
  process.env['SK_SONARJS'] === '1'
    ? [
        {
          ...sonarjs.configs.recommended,
          files: [
            'apps/**/src/**/*.{ts,tsx}',
            'packages/**/src/**/*.{ts,tsx}',
            'games/**/{src,web}/**/*.{ts,tsx}',
            'scripts/**/*.mjs',
            'tools/**/*.mjs',
          ],
          ignores: ['**/*.test.*', '**/*.spec.*', '**/dist/**'],
        },
      ]
    : [];
