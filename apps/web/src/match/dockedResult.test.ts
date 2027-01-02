/**
 * @file   apps/web/src/match/dockedResult.test.ts
 * @module web/match
 * @brief  The docked page's rules leave the result and the waiting page a normal page (kit step B).
 *
 * Responsibility: the result and the waiting page are the kit's `otherPage` (../match/DockedMatch): the
 *                 window scrolls, so no rule of ours gives them a height, a scroll box or a held area;
 *                 above the chat the page draws no bar of its own, the kit's dock.css alone does (T424).
 * Depends on:     vitest, node:fs
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (name: string): string => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

describe('the docked page’s result and waiting page', () => {
  it('has no rule that fits, holds or scrolls them', () => {
    const css = `${read('docked.css')}\n${read('match.css')}\n${read('waiting.css')}`;
    expect(css).not.toMatch(/match-after--docked/);
    expect(css).not.toMatch(/--sk-result-/);
    expect(css).not.toMatch(/match-waiting-(main|players)[^{]*\{[^}]*overflow/);
    expect(css).not.toMatch(/\.match-after[^{]*\{[^}]*overflow/);
  });
});

describe('a round above the kit’s dock bar (T424)', () => {
  it('draws no bar of its own: the kit’s dock.css alone sizes every form', () => {
    const css = read('docked.css');
    expect(css).not.toMatch(/data-sk-bar='line'/);
    expect(css).not.toMatch(/\.chat-writer \{\s*display: none/);
  });
});
