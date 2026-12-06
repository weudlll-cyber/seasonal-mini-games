/**
 * @file   apps/server/src/league/openingStandings.test.ts
 * @module server/league
 * @brief  The standings of a Mind Games match before any round has ended: everyone at 0.
 *
 * Responsibility: ./boards `openingStandings` against 02e §11 (O201): every player on place 1 with 0
 *                 points, listed by name (case-insensitive, numbers in numeric order, the player
 *                 number last); a game whose equal totals do not share a place has none.
 * Depends on:     vitest, ./boards
 * Spec:           docs/spec/02e-game-mind-games.md §8.2, §11
 */
import { describe, expect, it } from 'vitest';

import { openingStandings } from './boards.js';

const players = [
  { playerKey: 'k3', name: 'bot-10' },
  { playerKey: 'k1', name: 'Zed' },
  { playerKey: 'k2', name: 'Bot-9' },
];

describe('the standings before a round has ended', () => {
  it('puts every player of a Mind Games match on place 1 at 0 points, listed by name', () => {
    const rows = openingStandings('mind-games', players, {});
    expect(rows.map((r) => [r.rank, r.name, r.points, r.wins])).toEqual([
      [1, 'Bot-9', 0, 0],
      [1, 'bot-10', 0, 0],
      [1, 'Zed', 0, 0],
    ]);
    expect(rows.map((r) => r.playerKey)).toEqual(['k2', 'k3', 'k1']);
  });

  it('gives a game that ranks by wins none', () => {
    expect(openingStandings('guess-the-number', players, {})).toEqual([]);
  });
});
