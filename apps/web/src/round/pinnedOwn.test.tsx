// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/pinnedOwn.test.tsx
 * @module web/round
 * @brief  The viewer's own row in a standings table is marked for the kit, which holds it (O290).
 *
 * Responsibility: `MatchStandings`: the viewer's row stands in its place in the list (`data-sk-own`) and the game builds no
 *                 copy of it (the hidden `data-sk-own-pin` copy was removed, Q5 of the simple-fit prototype). A spectator has no own row.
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
  it('stands once in its place, with no copy of it', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(table().querySelectorAll('tr')).toHaveLength(4);
    expect(own()).toHaveLength(1);
    expect(own()[0]?.textContent).toContain('player v');
    expect(table().querySelector('[data-sk-own-pin]')).toBeNull();
    expect(table().querySelector('thead')?.getAttribute('data-pin')).toBe('top');
  });

  it('is not marked for a spectator', () => {
    render(<MatchStandings standings={standings} viewerKey={null} />);
    expect(own()).toHaveLength(0);
  });
});
