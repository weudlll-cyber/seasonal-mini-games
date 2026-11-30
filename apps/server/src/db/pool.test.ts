/**
 * @file   apps/server/src/db/pool.test.ts
 * @module server/db
 * @brief  A lost idle connection is logged and does not end the server.
 *
 * Responsibility: the pool's `error` event, which pg raises for a connection the database closes
 *                 while it is idle, has a listener that logs the message alone. No database: a
 *                 pool connects only for a query.
 * Depends on:     vitest, ./pool
 * Spec:           Bingo 04 §1
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createPool } from './pool.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the database pool', () => {
  it('logs a lost idle connection and goes on', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const pool = createPool('postgres://smg:unused@127.0.0.1:1/smg');

    // An `error` event nobody hears would throw here.
    pool.emit('error', new Error('terminating connection due to administrator command'));

    expect(logged).toHaveBeenCalledExactlyOnceWith(
      '[smg] idle database connection lost:',
      'terminating connection due to administrator command',
    );
    await pool.end();
  });
});
