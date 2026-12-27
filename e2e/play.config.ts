/**
 * @file   e2e/play.config.ts
 * @module e2e
 * @brief  Playwright config of the played match alone (`pnpm play`).
 *
 * Responsibility: runs ./play.spec in Chromium against the local preview in website mode, which
 *                 it starts itself on a fresh database (`pnpm preview:website`); a running preview
 *                 is never used, and its ports taken stop the run. `SMG_PLAY_MODE=standalone`
 *                 plays without the website instead: the browser tests' own test server (3740,
 *                 smg_test, local sign-in and the development features) as ./playwright.config
 *                 starts it, behind the player client on the game's fixed port (4410), the server
 *                 stopped and its database dropped at the end (./globalTeardown).
 * Depends on:     @playwright/test, ./play/stage, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §7; kit HANDBOOK "The played match"
 */
import { defineConfig } from '@playwright/test';

import { PLAY_PORT, SITE, STANDALONE } from './play/stage.js';
import { REPO_ROOT, SERVER_PORT, SERVER_URL, STOP_FILE, databaseUrl } from './testStack.js';

const PREVIEW = {
  command: 'pnpm preview:website',
  cwd: REPO_ROOT,
  url: 'http://127.0.0.1:3965/readyz',
  reuseExistingServer: false,
  stdout: 'ignore' as const,
  timeout: 600_000,
};

// The game on its own, started as the browser tests start it (./playwright.config), its player
// client on the game's fixed port, the only one sk-play measures.
const STANDALONE_STACK = [
  {
    command: 'pnpm --filter @smg/server test-server',
    cwd: REPO_ROOT,
    url: `${SERVER_URL}/readyz`,
    env: {
      DATABASE_URL: databaseUrl(),
      SMG_PORT: String(SERVER_PORT),
      SMG_ALLOWED_ORIGINS: [SITE, `http://localhost:${String(PLAY_PORT)}`].join(','),
      SMG_LOG_LEVEL: 'warn',
      SMG_DEV: '1',
      SMG_AUTH_MODE: 'local',
      SMG_TEST_STOP_FILE: STOP_FILE,
    },
    reuseExistingServer: false,
    timeout: 120_000,
  },
  {
    command: 'pnpm --filter @smg/web dev',
    cwd: REPO_ROOT,
    url: SITE,
    env: { SMG_VITE_PORT: String(PLAY_PORT), SMG_VITE_SERVER: SERVER_URL },
    reuseExistingServer: false,
    timeout: 120_000,
  },
];

export default defineConfig({
  testDir: '.',
  testMatch: 'play.spec.ts',
  outputDir: '../test-results',
  workers: 1,
  retries: 0,
  reporter: 'list',
  ...(STANDALONE ? { globalTeardown: './globalTeardown.ts' } : {}),
  webServer: STANDALONE ? STANDALONE_STACK : PREVIEW,
});
