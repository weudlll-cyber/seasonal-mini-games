// @vitest-environment jsdom
/**
 * @file   games/mind-games/web/winners.test.tsx
 * @module games/mind-games/web
 * @brief  The result with 160 players, 36 winners and long names (MG-N8): the cheering winners.
 *
 * Responsibility: the winners panel shows its winners as cheering figures with their names under
 *                 them (no chips, O204), the viewer's "You" first, and one "+N more" button opens
 *                 all 36 winners; no card holds a player name. jsdom lays nothing out, so the
 *                 cheering row measures its default slot width in a 400 px box.
 * Depends on:     vitest, @testing-library/react, ./fixtures, ./ResultPanel
 * Spec:           docs/spec/02e-game-mind-games.md §9; docs/spec/09-testing-strategy.md §2
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resultView } from './fixtures.js';
import { ResultPanel } from './ResultPanel.js';

const LONG = 'Captain Autumn Leaves the Twenty-Sixth';
const keys = Array.from({ length: 160 }, (_, i) => `p${String(i + 1)}`);
// The first 36 on Winter (the least chosen), the viewer among them, the rest spread wider.
const SEASONS = ['spring', 'summer', 'autumn'] as const;
const moves = keys.map((k, i) => [k, i < 36 ? 'winter' : SEASONS[i % 3]] as const);
const names = Object.fromEntries(keys.map((k, i) => [k, `${LONG} ${String(i + 1)}`]));
const view = resultView(moves as unknown as Parameters<typeof resultView>[0]);

beforeEach(() => {
  // jsdom lays nothing out: a winner is 60 px wide (a slot of 64 with the gap) in the default 500 px
  // box, so seven places, six winners and the "+N more" button.
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    value: 60,
  });
});

afterEach(() => {
  cleanup();
  delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth;
});

function show(): void {
  act(() => {
    render(<ResultPanel view={view} names={names} colors={{}} viewerKey="p5" part="reveal" />);
  });
}

describe('the winners of a round with 160 players (MG-N8, O204)', () => {
  it('shows names under the figures, "You" first, no chips, and "+N more" opens all 36', () => {
    show();
    expect(document.querySelectorAll('.mg-chip')).toHaveLength(0);
    const names = [...document.querySelectorAll('.smg-cheer-name')];
    expect(names.length).toBeGreaterThan(0);
    expect(names[0]?.textContent).toBe('You');
    // Every name is whole in its tooltip.
    expect(names[1]?.getAttribute('title')).toBe(`${LONG} 1`);
    const more = screen.getByRole('button', { name: /^\+\d+ more$/ });
    expect(Number(/\d+/.exec(more.textContent)?.[0])).toBe(36 - names.length);
    const all = document.querySelector<HTMLOListElement>('ol.mg-winners-all') as HTMLOListElement;
    expect(all.getAttribute('aria-label')).toBe('Every winner');
    expect(all.hidden).toBe(true);
    fireEvent.click(more);
    expect(all.hidden).toBe(false);
    expect(all.querySelectorAll('li')).toHaveLength(36);
  });

  it('marks a crowd by how many won, not by how many the row draws', () => {
    show();
    expect(screen.getByTestId('winners').getAttribute('data-crowd')).toBe('true');
  });

  it('puts no player name in any card', () => {
    show();
    const cards = screen.getByRole('list', { name: 'The options' }).textContent;
    expect(cards).not.toContain(LONG);
    expect(cards).not.toContain('You');
  });
});
