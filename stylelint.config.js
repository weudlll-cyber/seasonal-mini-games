/**
 * @file   stylelint.config.js
 * @brief  A game's stylelint rules for the stylelint gate: duplicate and dead style rules (kit K272, K300).
 *         Copied from the kit's docs/templates/stylelint.config.js.
 *
 * Responsibility: `stylelint-config-standard` plus the two rules the gate is for, `no-duplicate-selectors` and
 *                 `declaration-block-no-duplicate-properties`. The gate (`sk-gate stylelint --base <dir>`) fails a pull
 *                 request only on findings that are new against the base branch, so the rules below may be strict
 *                 and the stock a game already has never blocks it.
 * A game changes: `ignoreFiles` to its build folders, and the rules of the standard config that fight its written CSS
 *                 conventions, each switched off here with its reason beside it; the globs the gate reads are
 *                 `stylelint` in `sk-gate.json`, not here.
 * Depends on:     stylelint, stylelint-config-standard (devDependencies, pinned exactly)
 * Source:         seasonal-kit docs/templates/stylelint.config.js (v0.70.0)
 */
export default {
  extends: ['stylelint-config-standard'],
  ignoreFiles: ['**/dist/**', '**/node_modules/**'],
  rules: {
    'no-duplicate-selectors': true,
    // A property written twice in one block is a fault, except a fallback for an older browser: the same property with
    // a value the browser may not know, written first, is allowed.
    'declaration-block-no-duplicate-properties': [
      true,
      { ignore: ['consecutive-duplicates-with-different-values'] },
    ],
    // Blank lines between comments, rules and declarations are layout, and layout is Prettier's.
    'comment-empty-line-before': null,
    'declaration-empty-line-before': null,
    'rule-empty-line-before': null,
    'at-rule-empty-line-before': null,
    'custom-property-empty-line-before': null,
  },
};
