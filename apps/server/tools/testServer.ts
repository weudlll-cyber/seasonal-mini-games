/**
 * @file   apps/server/tools/testServer.ts
 * @module server/tools
 * @brief  Test only: the server of an automated run, on a fresh database of its own.
 *
 * Responsibility: start the development PostgreSQL, recreate the run's database (DATABASE_URL,
 *                 a test database, never the dev database `smg`), migrate it and start the
 *                 server on it (../src/server, which reads the rest of its settings from the
 *                 environment: the run's port and allowed origins). Every run starts from an
 *                 empty database, so a run never reads what an earlier run or the developer left
 *                 (DECISIONS T345). A run ends in order: when the file named by SMG_TEST_STOP_FILE
 *                 appears, the server shuts down as it does on SIGTERM (connections closed, open
 *                 batches written); only then the run drops the database (./dropTestDatabase), so
 *                 the server never meets a dropped database. Without that file's name (the load
 *                 check) nothing is watched.
 * Depends on:     ./database, ../src/server, ../src/round/guessLimits
 * Used by:        package.json script "test-server" (e2e/playwright.config.ts), load/stack.mjs
 * Spec:           docs/spec/09-testing-strategy.md §1.1
 */
import { existsSync, rmSync } from 'node:fs';

import { migrateDatabase, recreateDatabase, startDevPostgres, testDatabase } from './database.js';

const db = testDatabase(process.env['DATABASE_URL'] ?? '');
startDevPostgres();
await recreateDatabase(db);
await migrateDatabase(db);
// The play limits never wait in an automated run (shared dev accounts, parallel workers,
// DECISIONS T406); test/limits.integration.test.ts runs them with the real clock.
const { startServer } = await import('../src/server.js');
const { aheadClock } = await import('../src/round/guessLimits.js');
await startServer({ limitsNow: aheadClock() });
const stopFile = process.env['SMG_TEST_STOP_FILE'];
if (stopFile !== undefined) {
  // A leftover of an earlier run must not stop this one at once.
  rmSync(stopFile, { force: true });
  const watch = setInterval(() => {
    if (!existsSync(stopFile)) return;
    clearInterval(watch);
    // The server's own shutdown (../src/server): the same as for SIGTERM, which a Windows
    // process cannot be sent.
    process.emit('SIGTERM', 'SIGTERM');
  }, 200);
}
// A server not stopped in time (the wait of the run's end) meets the drop: PostgreSQL's "admin
// shutdown" (57P01), the database dropped under it. Anything else is thrown as it would be.
process.on('uncaughtException', (error: Error & { code?: string }) => {
  if (error.code === '57P01') process.exit(0);
  throw error;
});
