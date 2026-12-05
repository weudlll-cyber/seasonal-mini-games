/**
 * @file   apps/server/src/league/standingsTies.test.ts
 * @module server/league
 * @brief  The match standings' order for Seasonal Mind Games: shared places, listed by name.
 *
 * Responsibility: ./standingsTies against 02e §8.2 (O100, O102): Mind Games' equal totals share a
 *                 place, the rows come in rank order and a shared place is listed by display name,
 *                 case-insensitive and numeric-aware ("bot-9" before "bot-10"), the player number
 *                 last; the guess games keep their own rule. The ranks come from @smg/domain
 *                 `standings` (its own tests); the table's standings column renders this order.
 * Depends on:     vitest, @smg/domain (standings), ./standingsTies
 * Spec:           docs/spec/02e-game-mind-games.md §8.2
 */
import { standings } from '@smg/domain';
import { describe, expect, it } from 'vitest';

import { byRankThenName, tiesOf } from './standingsTies.js';

describe('Mind Games standings order (02e §8.2)', () => {
  it('shares a place for equal totals and lists it by name, numbers in numeric order', () => {
    const totals: Record<string, number> = { a1: 3, a2: 3, a3: 3, a4: 1, a5: 1, a6: 0 };
    const names: Record<string, string> = {
      a1: 'bot-10',
      a2: 'Bot-9',
      a3: 'anna',
      a4: 'Zed',
      a5: 'zed',
      a6: 'cy',
    };
    const rows = standings(
      Object.entries(totals).map(([key, points]) => ({ key, points, won: false, at: null })),
      'shared-by-name',
    ).map((r) => ({ rank: r.rank, key: r.key, name: names[r.key] ?? r.key }));
    // Shuffled on purpose: the listing does not depend on the order it is given.
    const listed = byRankThenName([...rows].reverse());
    expect(listed.map((r) => [r.rank, r.name])).toEqual([
      [1, 'anna'],
      [1, 'Bot-9'],
      [1, 'bot-10'],
      [4, 'Zed'],
      [4, 'zed'],
      [6, 'cy'],
    ]);
  });

  it('applies to Mind Games only: the guess games rank by wins', () => {
    expect(tiesOf('mind-games')).toBe('shared-by-name');
    expect(tiesOf('guess-the-number')).toBe('wins');
  });
});
