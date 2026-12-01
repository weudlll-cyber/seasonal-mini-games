/**
 * @file   apps/server/src/db/pool.ts
 * @module server/db
 * @brief  Lightweight wrapper around node-postgres with a single pool per server.
 *
 * Responsibility: create and dispose a pg.Pool (which logs a lost idle connection and goes
 *                 on), run one transaction (`inTransaction`; a connection lost while it holds
 *                 one becomes its error), expose
 *                 a readiness probe used by /readyz. The pool is kept small for dev (max 10) and left to the
 *                 operator to tune for production via DATABASE_URL's `max=` query.
 * Depends on:     pg
 * Used by:        ../main, ../http/app, ./migrator, ../cli, ../index, ../auth/*, ../admin/*,
 *                 ../http/routes/*, ../match/*, ../round/*, ../realtime/*, ../dev/quickTest
 * Spec:           Bingo 04 §1, Bingo 02 §7
 */
import pg from 'pg';

const { Pool } = pg;

export type DbPool = pg.Pool;

export function createPool(databaseUrl: string): DbPool {
  // application_name tags connections in pg_stat_activity so an operator can see which
  // server is talking to this database.
  const pool = new Pool({
    connectionString: databaseUrl,
    application_name: 'smg-server',
    max: 10,
  });
  // A connection the database closes while it is idle (a restart, say) is an `error` event of
  // the pool, which ends the process unheard. The pool has dropped it already and opens a new
  // one for the next query. The message only: the error object holds the connection's settings.
  pool.on('error', (error) => {
    console.error('[smg] idle database connection lost:', error.message);
  });
  return pool;
}

// One transaction on one client: committed when `work` returns, rolled back when it throws.
// A connection lost while the transaction holds it is the transaction's error: pg raises it as
// an `error` event of the checked-out client (between two queries nothing else hears it, and an
// event nobody hears ends the process), so a listener holds it for the transaction's length and
// the work is raced against it. The client is then given back as broken and the pool drops it.
// The message only, as for an idle connection: the error object holds the connection's settings.
export async function inTransaction<T>(
  pool: DbPool,
  work: (c: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const c = await pool.connect();
  // Set when the connection is lost or a rollback fails: the client then goes back as broken.
  let broken: Error | undefined;
  let onLost: (error: Error) => void = () => undefined;
  const lost = new Promise<never>((_, reject) => {
    onLost = (error) => {
      broken = new Error(`database connection lost during a transaction: ${error.message}`);
      reject(broken);
    };
  });
  // Marked heard: a connection lost after the work has finished must not end the process.
  lost.catch(() => undefined);
  c.on('error', onLost);
  try {
    await c.query('BEGIN');
    const result = await Promise.race([work(c), lost]);
    await c.query('COMMIT');
    return result;
  } catch (error) {
    // A rollback that fails too (the connection is gone) must not hide the first error.
    await c.query('ROLLBACK').catch((e: unknown) => {
      broken = e instanceof Error ? e : new Error('rollback failed');
    });
    throw error;
  } finally {
    c.off('error', onLost);
    // A truthy argument makes the pool close this client instead of keeping it.
    c.release(broken);
  }
}

export async function pingDatabase(pool: DbPool): Promise<void> {
  // `SELECT 1` keeps the probe cheap and sidesteps planner hints on empty tables.
  await pool.query('SELECT 1');
}
