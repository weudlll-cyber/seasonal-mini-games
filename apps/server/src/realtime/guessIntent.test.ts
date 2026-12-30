/**
 * @file   apps/server/src/realtime/guessIntent.test.ts
 * @module server/realtime
 * @brief  The wire bound of a guess's value (S04-9).
 *
 * Responsibility: the platform bounds a guess's value only by size and depth; any other shape
 *                 goes on to the round's game, which answers INVALID_ACTION if it refuses it.
 * Depends on:     vitest, ./intents
 * Used by:        vitest
 * Spec:           docs/spec/06-data-model-api-realtime.md §4.3
 */
import { describe, expect, it } from 'vitest';

import { guessIntent } from './intents.js';
import type { IntentContext } from './gatewayTypes.js';

const ROUND = '3f2b8c1e-5a4d-4e6f-8b7a-1c2d3e4f5a6b';
// An account whose round is not open: a value that passes the wire bound ends here.
const ctx = {
  data: { session: { accountId: 'a' } },
  deps: { play: { rounds: { peek: () => null } } },
} as unknown as IntentContext;
const send = (value: unknown) => guessIntent(ctx, { roundId: ROUND, value });

describe('guessIntent wire bound', () => {
  it('lets any shape of a game through to the round', async () => {
    for (const value of [
      7,
      'abc',
      ['red', 'blue'],
      { x: 1, y: 2 },
      { choice: 'a', box: { n: 1 } },
    ]) {
      expect(await send(value)).toEqual({ ok: false, code: 'ROUND_NOT_OPEN' });
    }
  });

  it('refuses a value over the size or the depth cap', async () => {
    const refused = { ok: false, code: 'VALIDATION_FAILED' };
    expect(await send('x'.repeat(2_000))).toEqual(refused);
    expect(await send({ a: { b: { c: { d: { e: 1 } } } } })).toEqual(refused);
  });
});
