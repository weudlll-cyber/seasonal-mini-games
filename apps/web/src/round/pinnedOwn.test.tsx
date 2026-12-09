// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/pinnedOwn.test.tsx
 * @module web/round
 * @brief  The viewer's own row stands pinned at the top of the docked room's rankings (O218 4).
 *
 * Responsibility: `MatchStandings` with `pinOwn`: a copy of the viewer's row stands first in the list,
 *                 hidden from a screen reader, unless the row is the first one; without `pinOwn` (the
 *                 match summary, a phone) there is no copy.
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

const rows = (): string[] =>
  [...screen.getByTestId('match-standings').querySelectorAll('tbody tr')].map(
    (tr) => tr.textContent,
  );

afterEach(cleanup);

describe('the pinned copy of the own row', () => {
  it('stands first, hidden from a screen reader, when the row is not the first', () => {
    render(<MatchStandings standings={standings} viewerKey="v" pinOwn />);
    expect(rows()).toHaveLength(4);
    const copy = screen.getByTestId('standing-own');
    expect(copy.getAttribute('aria-hidden')).toBe('true');
    expect(copy.textContent).toContain('player v');
    expect(copy.nextElementSibling?.textContent).toContain('player a');
  });

  it('is not made for the first row, without pinOwn, or for a spectator', () => {
    const view = render(<MatchStandings standings={standings} viewerKey="a" pinOwn />);
    expect(rows()).toHaveLength(3);
    view.rerender(<MatchStandings standings={standings} viewerKey="v" />);
    expect(rows()).toHaveLength(3);
    view.rerender(<MatchStandings standings={standings} viewerKey={null} pinOwn />);
    expect(rows()).toHaveLength(3);
  });
});
