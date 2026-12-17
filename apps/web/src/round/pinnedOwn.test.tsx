// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/pinnedOwn.test.tsx
 * @module web/round
 * @brief  The viewer's own row stands once in a standings table (O282).
 *
 * Responsibility: `MatchStandings`: the viewer's row stands in its place in the list (`data-sk-own`) and no second
 *                 time: the kit answers only for a copy that is a child of its scroll box (v0.65.2), which a table's
 *                 row cannot be, so a copy would stand beside the row. A spectator has no own row.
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
const own = (): Element[] => [...table().querySelectorAll('tbody tr.round-you')];

afterEach(cleanup);

describe('the own row', () => {
  it('stands in its place and only there', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(table().querySelectorAll('tr')).toHaveLength(4);
    expect(own()).toHaveLength(1);
    expect(own()[0]?.getAttribute('aria-hidden')).toBeNull();
    expect(own()[0]?.hasAttribute('data-sk-own')).toBe(true);
    expect(table().querySelector('thead')?.getAttribute('data-pin')).toBe('top');
  });

  it('is not marked for a spectator', () => {
    render(<MatchStandings standings={standings} viewerKey={null} />);
    expect(own()).toHaveLength(0);
  });
});
