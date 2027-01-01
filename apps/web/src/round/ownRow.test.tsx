// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/ownRow.test.tsx
 * @module web/round
 * @brief  The viewer's own row in a standings table is the one row the kit holds (O290).
 *
 * Responsibility: `MatchStandings`: the viewer's row stands in its place in the list and carries
 *                 `data-sk-own` (the kit holds it at the scroll box's edge); there is no copy of it
 *                 and nothing is hidden from a screen reader. A spectator has no own row.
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

afterEach(cleanup);

describe('the own row', () => {
  it('stands once in its place, marked for the kit, with no copy', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(table().querySelectorAll('tbody tr')).toHaveLength(3);
    expect(own()).toHaveLength(1);
    expect(own()[0]).toBe(table().querySelectorAll('tbody tr')[2]);
    expect(own()[0]?.getAttribute('aria-hidden')).toBeNull();
    expect(table().querySelector('tr[aria-hidden]')).toBeNull();
    // The kit's table holds its own head (sticky, ranking.css); nothing of ours marks it.
    expect(table().querySelector('thead')).not.toBeNull();
  });

  it('is not marked for a spectator', () => {
    render(<MatchStandings standings={standings} viewerKey={null} />);
    expect(own()).toHaveLength(0);
  });
});
