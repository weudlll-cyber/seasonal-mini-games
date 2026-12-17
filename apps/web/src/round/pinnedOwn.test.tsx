// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/pinnedOwn.test.tsx
 * @module web/round
 * @brief  The viewer's own row is pinned once, in the table's head, never over the rows (round 20).
 *
 * Responsibility: `MatchStandings`: the viewer's row stands in its place in the list (`data-sk-own`), and the head (pinned
 *                 to the box's top edge in the docked room, @smg/ui RoomPanel) holds one more, hidden from readers
 *                 (`data-sk-own-pin`), which the styles show while the row in the list is out of sight; a spectator has none.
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
const pinned = (): Element[] => [...table().querySelectorAll('thead tr.round-pinned')];

afterEach(cleanup);

describe('the own row', () => {
  it('stands in its place and once more, hidden from readers, in the pinned head', () => {
    render(<MatchStandings standings={standings} viewerKey="v" />);
    expect(table().querySelectorAll('tbody tr')).toHaveLength(3);
    expect(own()).toHaveLength(1);
    expect(own()[0]?.getAttribute('aria-hidden')).toBeNull();
    expect(own()[0]?.hasAttribute('data-sk-own')).toBe(true);
    expect(table().querySelector('thead')?.getAttribute('data-pin')).toBe('top');
    expect(pinned()).toHaveLength(1);
    expect(pinned()[0]?.textContent).toContain('player v');
    expect(pinned()[0]?.getAttribute('aria-hidden')).toBe('true');
    expect(pinned()[0]?.hasAttribute('data-sk-own-pin')).toBe(true);
    expect(pinned()[0]?.hasAttribute('data-sk-own')).toBe(false);
  });

  it('is not marked for a spectator', () => {
    render(<MatchStandings standings={standings} viewerKey={null} />);
    expect(own()).toHaveLength(0);
    expect(pinned()).toHaveLength(0);
  });
});
