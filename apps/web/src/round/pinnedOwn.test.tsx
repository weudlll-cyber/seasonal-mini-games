// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/pinnedOwn.test.tsx
 * @module web/round
 * @brief  The viewer's own row is one row, never a second copy (round 15, rule b).
 *
 * Responsibility: `MatchStandings`: the viewer's row stands once in the list, in its place, marked
 *                 `round-you` for the docked room's pin (./roomResultSide.css); a spectator has none.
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

const own = (): Element[] => [
  ...screen.getByTestId('match-standings').querySelectorAll('tbody tr.round-you'),
];

afterEach(cleanup);

describe('the own row', () => {
  it('stands once, in its place, marked for the pin and heard by a screen reader', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(screen.getByTestId('match-standings').querySelectorAll('tbody tr')).toHaveLength(3);
    expect(own()).toHaveLength(1);
    expect(own()[0]?.textContent).toContain('player v');
    expect(own()[0]?.getAttribute('aria-hidden')).toBeNull();
  });

  it('is not marked for a spectator', () => {
    render(<MatchStandings standings={standings} viewerKey={null} />);
    expect(own()).toHaveLength(0);
  });
});
