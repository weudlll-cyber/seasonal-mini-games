/**
 * @file   e2e/globalTeardown.ts
 * @module e2e
 * @brief  The end of a browser-test run: its server stops, then its database is thrown away
 *         (kit K125).
 *
 * Responsibility: ask the run's server (apps/server/tools/testServer) to shut down by writing
 *                 `STOP_FILE`, wait until it no longer answers, then drop `smg_test`, which that
 *                 server made fresh at the start. Playwright stops its web servers only after
 *                 this teardown, so a server left running would meet the dropped database with
 *                 every connection and log errors for it; a server that does not stop within
 *                 the wait is reported and the database dropped anyway. Journey 36 drops its
 *                 own (./websiteStack).
 * Depends on:     ./testStack
 * Used by:        ./playwright.config.ts, ./play.config.ts (`SMG_PLAY_MODE=standalone`)
 * Spec:           docs/spec/09-testing-strategy.md §1.1
 */
import { rmSync, writeFileSync } from 'node:fs';

import { SERVER_URL, STOP_FILE, dropTestDatabase } from './testStack.js';

const STOP_WAIT_MS = 30_000;
const POLL_MS = 250;

async function answers(): Promise<boolean> {
  try {
    await fetch(`${SERVER_URL}/readyz`, { signal: AbortSignal.timeout(2_000) });
    return true;
  } catch {
    return false;
  }
}

// True once the server no longer answers, false when it still does after the wait.
async function stopServer(): Promise<boolean> {
  writeFileSync(STOP_FILE, 'stop');
  const until = Date.now() + STOP_WAIT_MS;
  while (Date.now() < until) {
    if (!(await answers())) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
}

export default async function globalTeardown(): Promise<void> {
  const stopped = await stopServer();
  if (!stopped) console.warn('[e2e] the test server did not stop in time; dropping its database');
  rmSync(STOP_FILE, { force: true });
  dropTestDatabase();
}
