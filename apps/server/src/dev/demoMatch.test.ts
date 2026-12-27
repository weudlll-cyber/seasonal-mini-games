/**
 * @file   apps/server/src/dev/demoMatch.test.ts
 * @module server/dev
 * @brief  The demo match: its names and the Quick Test body of each game.
 *
 * Responsibility: every name is one of its own and as long as a player's may be at most, one of
 *                 them exactly that long, and every game's demo body is one the route accepts.
 * Depends on:     vitest, ./demoMatch, ../http/routes/quickTest
 * Spec:           docs/spec/09-testing-strategy.md §4
 */
import { describe, expect, it } from 'vitest';

import { withDemo } from '../http/routes/quickTest.js';
import { quickTestBody } from '../http/routes/quickTestBody.js';

import { DEMO_NAMES } from './demoMatch.js';

const GAMES = [
  'guess-the-number',
  'safecracker',
  'bomb-defusal',
  'seasonal-target',
  'mind-games',
] as const;

describe('the demo match', () => {
  it('has 29 names of their own, the longest as long as a name may be', () => {
    expect(new Set(DEMO_NAMES).size).toBe(29);
    expect(Math.max(...DEMO_NAMES.map((name) => name.length))).toBe(24);
  });

  it.each(GAMES)('of %s is accepted by the Quick Test route, from the lobby', (gameId) => {
    const parsed = quickTestBody.parse(withDemo({ gameId, demo: true }));
    expect(parsed).toMatchObject({ gameId, demo: true, lobby: true, bots: 29 });
  });

  it('leaves another request as it is', () => {
    const body = { gameId: 'safecracker', bots: 3 };
    expect(withDemo(body)).toBe(body);
  });
});
