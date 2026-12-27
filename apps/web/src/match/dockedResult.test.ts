/**
 * @file   apps/web/src/match/dockedResult.test.ts
 * @module web/match
 * @brief  A list game's result on the docked page scrolls as one area above the chat (O110).
 *
 * Responsibility: on a desktop the result and the waiting area beside it are one scroll box
 *                 (`.match-after`) in the height above the chat, holding what it places inside
 *                 (`position: relative`), and the column beside the result has no cap and no
 *                 scroll of its own, its players list scrolling in the kit's scroll box (O209); a game with its own result (Seasonal Mind Games) keeps its
 *                 box that fills the height without scrolling. Above the chat the page draws no
 *                 bar of its own, the kit's dock.css alone does (T424).
 * Depends on:     vitest, node:fs
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// A selector the formatter wrapped over lines reads as one line.
const css = readFileSync(new URL('./docked.css', import.meta.url), 'utf8').replace(/\n\s+/g, ' ');
const rule = (selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
};

describe('the docked page’s platform result', () => {
  it('is one scroll area above the chat on a desktop', () => {
    const area = rule(
      "html[data-sk-view='desktop'] .match-docked .match-after:not(.match-after--docked)",
    );
    expect(area).toMatch(/overflow-y: auto/);
    expect(area).toMatch(/flex: 1 1 0/);
    expect(area).toMatch(/min-height: 0/);
    expect(area).toMatch(/position: relative/);
  });

  it('has no scroll and no cap of its own in the column beside the result; its players scroll in the kit’s box (O209)', () => {
    const side = rule('.match-docked .match-after:not(.match-after--docked) > .match-side');
    expect(side).toMatch(/max-height: none/);
    expect(side).not.toMatch(/overflow/);
    // The players' box is the room panel's body, the kit's scroll box: no scroll rule of ours beside it.
    const players = rule(
      '.match-docked .match-after:not(.match-after--docked) .match-waiting-players',
    );
    expect(players).not.toMatch(/overflow/);
  });

  it('leaves a game’s own result filling the height without a scroll', () => {
    expect(rule('.match-after.match-after--docked')).not.toMatch(/overflow/);
  });
});

describe('a round above the kit’s dock bar (T424)', () => {
  it('draws no bar of its own: the kit’s dock.css alone sizes every form', () => {
    expect(css).not.toMatch(/data-sk-bar='line'/);
    expect(css).not.toMatch(/\.chat-writer \{\s*display: none/);
  });
});
