// @vitest-environment jsdom
/**
 * @file   games/mind-games/web/standings.test.tsx
 * @module games/mind-games/web
 * @brief  The standings column: the server's order and places, the viewer's line, no rows no box.
 *
 * Responsibility: the lines come in the order the panel gives them with their places (equal points
 *                 share one), the viewer's line is marked in words as well as by its tint, and a
 *                 match without standings draws nothing.
 * Depends on:     vitest, @testing-library/react, ./Standings
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Standings } from './Standings.js';

const rows = [
  { playerKey: 'bo', name: 'Bo', rank: 1, points: 4 },
  { playerKey: 'anna', name: 'Anna', rank: 2, points: 3 },
  { playerKey: 'cy', name: 'Cy', rank: 2, points: 3 },
];

describe('the standings column (02e §11)', () => {
  it('lists the players as given, equal points sharing a place', () => {
    render(<Standings standings={rows} viewerKey={null} />);
    const lines = screen.getAllByTestId('mind-standing').map((li) => li.textContent);
    expect(lines).toEqual(['1Bo4', '2Anna3', '2Cy3']);
  });

  it('marks the viewer with the word "you", not by colour alone', () => {
    render(<Standings standings={rows} viewerKey="cy" />);
    const own = screen.getAllByTestId('mind-standing').filter((li) => li.dataset['own'] === 'true');
    expect(own).toHaveLength(1);
    expect(own[0]?.textContent).toContain('you');
  });

  it("has the viewer's line once, the kit's own row, and none for a spectator (O229)", () => {
    const { container } = render(<Standings standings={rows} viewerKey="cy" />);
    const own = container.querySelectorAll('[data-sk-own]');
    expect(own).toHaveLength(1);
    expect(own[0]?.textContent).toBe('2Cy you3');
    expect(container.querySelectorAll('li')).toHaveLength(3);
    expect(container.querySelector('li[aria-hidden]')).toBeNull();
    const spectator = render(<Standings standings={rows} viewerKey={null} />);
    expect(spectator.container.querySelector('[data-sk-own]')).toBeNull();
  });

  it('draws nothing without standings', () => {
    const { container } = render(<Standings standings={[]} viewerKey={null} />);
    expect(container.innerHTML).toBe('');
  });
});
