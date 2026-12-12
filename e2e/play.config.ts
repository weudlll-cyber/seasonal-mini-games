/**
 * @file   e2e/play.config.ts
 * @module e2e
 * @brief  Playwright config of the played match alone (`pnpm play`).
 *
 * Responsibility: runs ./play.spec in Chromium against the local preview in website mode, which
 *                 it starts itself on a fresh database (`pnpm preview:website`); a running preview
 *                 is never used, and its ports taken stop the run.
 * Depends on:     @playwright/test, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §7; kit HANDBOOK "The played match"
 */
import { defineConfig } from '@playwright/test';

import { REPO_ROOT } from './testStack.js';

export default defineConfig({
  testDir: '.',
  testMatch: 'play.spec.ts',
  outputDir: '../test-results',
  workers: 1,
  retries: 0,
  reporter: 'list',
  webServer: {
    command: 'pnpm preview:website',
    cwd: REPO_ROOT,
    url: 'http://127.0.0.1:3965/readyz',
    reuseExistingServer: false,
    stdout: 'ignore',
    timeout: 600_000,
  },
});
