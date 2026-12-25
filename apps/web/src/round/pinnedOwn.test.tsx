// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/pinnedOwn.test.tsx
 * @module web/round
 * @brief  The viewer's own row in a standings table has the kit's pinned copy (O290).
 *
 * Responsibility: `MatchStandings`: the viewer's row stands in its place in the list (`data-sk-own`); a copy of it is the first row
 *                 of the body, `data-sk-own-pin="top"` and hidden from a screen reader (the kit shows it only while the row is
 *                 out of sight, v0.66.2). A spectator has no own row and no copy.
 * Used by:        vitest
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { MatchStandingView } from '@smg/contracts';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { MatchStandings } from './MatchStandings.js';

const standings: MatchStandingView[] = ['a', 'b', 'v'].map((k, i) => ({
  playerKey: k,
  name: `player ${k}`,
  rank: i + 1,
  points: 10 - i,
  wins: 1,
}));

const table = (): HTMLElement => screen.getByTestId('match-standings');
const own = (): Element[] => [...table().querySelectorAll('tbody tr[data-sk-own]')];
const copy = (): Element[] => [...table().querySelectorAll('tbody tr[data-sk-own-pin]')];

afterEach(cleanup);

describe('the own row', () => {
  it('stands in its place and has one pinned copy first', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(table().querySelectorAll('tr')).toHaveLength(5);
    expect(own()).toHaveLength(1);
    expect(copy()).toHaveLength(1);
    expect(copy()[0]?.getAttribute('data-sk-own-pin')).toBe('top');
    expect(copy()[0]?.getAttribute('aria-hidden')).toBe('true');
    expect(copy()[0]?.hasAttribute('data-sk-own')).toBe(false);
    expect(table().querySelector('tbody tr')).toBe(copy()[0]);
    expect(own()[0]?.getAttribute('aria-hidden')).toBeNull();
    expect(own()[0]?.hasAttribute('data-sk-own')).toBe(true);
    expect(table().querySelector('thead')?.getAttribute('data-pin')).toBe('top');
  });

  it('keeps a tail inside the table (its foot), so the own row is held to the end of what follows', () => {
    render(<MatchStandings standings={standings} viewerKey="v" tail={<p>team result</p>} />);
    const foot = table().querySelector('tfoot');
    expect(foot?.textContent).toBe('team result');
    expect(foot?.previousElementSibling?.tagName).toBe('TBODY');
  });

  it('has no foot without a tail', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(table().querySelector('tfoot')).toBeNull();
  });

  it('is not marked for a spectator', () => {
    render(<MatchStandings standings={standings} viewerKey={null} />);
    expect(own()).toHaveLength(0);
    expect(copy()).toHaveLength(0);
  });
});
