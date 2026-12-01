/**
 * @file   apps/server/src/db/pool.test.ts
 * @module server/db
 * @brief  A lost connection, idle or inside a transaction, does not end the server.
 *
 * Responsibility: the pool's `error` event, which pg raises for a connection the database closes
 *                 while it is idle, has a listener that logs the message alone. A connection lost
 *                 while a transaction holds it, between two queries, becomes the transaction's
 *                 error (a fake client, no database): the client goes back as broken, nothing is
 *                 unheard, and a normal transaction leaves no listener behind. No database: a
 *                 pool connects only for a query.
 * Depends on:     vitest, ./pool
 * Spec:           Bingo 04 §1
 */
import { EventEmitter } from 'node:events';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createPool, inTransaction, type DbPool } from './pool.js';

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

// A client that records its statements and what it was released with; `lose` is the database
// closing the connection (every later statement is refused, as pg does).
function fakeClient() {
  const client = new EventEmitter() as EventEmitter & {
    query: (sql: string) => Promise<unknown>;
    release: (error?: Error) => void;
  };
  const statements: string[] = [];
  let gone = false;
  client.query = (sql) => {
    statements.push(sql);
    return gone
      ? Promise.reject(new Error('Client has encountered a connection error'))
      : Promise.resolve({});
  };
  const released: (Error | undefined)[] = [];
  client.release = (error) => {
    released.push(error);
  };
  const lose = (): void => {
    gone = true;
    client.emit('error', new Error('terminating connection due to administrator command'));
  };
  const pool = { connect: () => Promise.resolve(client) } as unknown as DbPool;
  return { client, pool, statements, released, lose };
}

describe('a transaction', () => {
  it('commits what the work returns and leaves no listener behind', async () => {
    const { client, pool, statements, released } = fakeClient();
    expect(await inTransaction(pool, () => Promise.resolve(42))).toBe(42);
    expect(statements).toEqual(['BEGIN', 'COMMIT']);
    expect(released).toEqual([undefined]);
    expect(client.listenerCount('error')).toBe(0);
  });

  it('rolls back and rethrows what the work threw', async () => {
    const { pool, statements, released } = fakeClient();
    await expect(
      inTransaction(pool, () => Promise.reject(new Error('the work failed'))),
    ).rejects.toThrow('the work failed');
    expect(statements).toEqual(['BEGIN', 'ROLLBACK']);
    expect(released).toEqual([undefined]);
  });

  it('turns a connection lost between two queries into its error, message only', async () => {
    const { client, pool, released, lose } = fakeClient();
    const work = inTransaction(pool, async (c) => {
      await c.query('SELECT 1');
      // The connection closes while the work waits for something else.
      lose();
      return new Promise<never>(() => undefined);
    });
    await expect(work).rejects.toThrow(
      'database connection lost during a transaction: terminating connection due to administrator command',
    );
    // Given back as broken, so the pool closes it, and nothing is left listening.
    expect(released).toHaveLength(1);
    expect(released[0]).toBeInstanceOf(Error);
    expect(client.listenerCount('error')).toBe(0);
  });
});
