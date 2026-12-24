/**
 * @file   e2e/review.config.ts
 * @module e2e
 * @brief  Playwright config of the review pictures alone (`pnpm review:pictures`, ../scripts/review-pictures.mjs).
 *
 * Responsibility: runs ./review.spec in Chromium against the local preview in website mode, which it starts
 *                 itself (`pnpm preview:website`) on the ports it is given (SMG_REVIEW_PORT, and the next
 *                 one for the game's server) and on its own throwaway database, `smg_review`, recreated
 *                 fresh by the preview and dropped when the run ends. Never the owner's preview, its
 *                 ports or its database `smg_preview`, never `smg`, never a `.env` file (the preview
 *                 reads the tracked apps/server/dev.env as always). A port already taken stops the run.
 * Depends on:     @playwright/test, ./testStack
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import { defineConfig } from '@playwright/test';

import { reviewDatabase } from './review/teardown.js';
import { REPO_ROOT } from './testStack.js';

const SITE_PORT = Number(process.env['SMG_REVIEW_PORT'] ?? '');
if (!Number.isInteger(SITE_PORT) || SITE_PORT < 1024 || SITE_PORT > 65_534) {
  throw new Error(
    'SMG_REVIEW_PORT is the free port the run uses (and the next one): 1024 to 65534',
  );
}
const SERVER_PORT = SITE_PORT + 1;
// One database per port (`smg_review_<port>`): a run that starts right after another, or beside it on another port,
// neither shares nor drops the other's (./review/teardown).
const DATABASE = reviewDatabase(SITE_PORT);
// The spec's pages (./play/stage) read the site's port from this variable and, without it, go to the owner's
// preview on 4410: set here, in the runner's own process, so the test workers inherit it (the web server's
// copy is in `webServer.env` below).
process.env['SMG_PREVIEW_PORT'] = String(SITE_PORT);

export default defineConfig({
  testDir: '.',
  testMatch: 'review.spec.ts',
  outputDir: '../test-results',
  workers: 1,
  retries: 0,
  reporter: 'list',
  // The preview drops its database as it stops; this drops it again if it was cut short.
  globalTeardown: './review/teardown.ts',
  webServer: {
    command: 'pnpm preview:website',
    cwd: REPO_ROOT,
    url: `http://127.0.0.1:${String(SERVER_PORT)}/readyz`,
    env: {
      SMG_PREVIEW_PORT: String(SITE_PORT),
      SMG_PREVIEW_SERVER_PORT: String(SERVER_PORT),
      SMG_PREVIEW_DB: DATABASE,
    },
    reuseExistingServer: false,
    stdout: 'ignore',
    timeout: 600_000,
  },
});
