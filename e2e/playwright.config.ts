/**
 * @file   e2e/playwright.config.ts
 * @module e2e
 * @brief  Playwright config: three browsers against the run's own server, client and admin app.
 *
 * Responsibility: start the run's own stack, never the developer's (09 §1.1): the test server
 *                 on 3740 on its fresh database smg_test (apps/server/tools/testServer, which
 *                 also starts the development PostgreSQL), the player client on 5740 and the
 *                 admin app on 5741, both pointed at it, and the test host site on 5420
 *                 (development only, ./host-page); a running `pnpm dev` (3910, 5410, 5411) is
 *                 neither reused nor touched, and a port already taken stops the run; the run's
 *                 server is stopped and its database dropped at its end (./globalTeardown). Then run
 *                 the specs in Chromium, Firefox and WebKit at a phone viewport. The specs that
 *                 leave that plain run, each with its reason, are in ./specClasses: TIMING run
 *                 afterwards, one at a time and one browser after the other, as Bingo learned
 *                 to (its NIGHT-3); WebKit records no trace there. CHROMIUM_ONLY run in
 *                 Chromium alone; LEFT_OUT are runs of their own.
 * Depends on:     @playwright/test, ./globalTeardown, ./specClasses, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §1.1, §4; Bingo 12 §7
 */
import { defineConfig, devices } from '@playwright/test';

import { CHROMIUM_ONLY, LEFT_OUT, TIMING, timingOf } from './specClasses.js';
import {
  ADMIN_PORT,
  ADMIN_URL,
  CLIENT_PORT,
  CLIENT_URL,
  HOST_PAGE_URL,
  REPO_ROOT,
  SERVER_PORT,
  SERVER_URL,
  STOP_FILE,
  databaseUrl,
} from './testStack.js';

const CI = process.env['CI'] !== undefined;

// The clients of the run, the only browser origins its server lets open a socket.
const ORIGINS = [CLIENT_PORT, ADMIN_PORT]
  .flatMap((port) => [`http://127.0.0.1:${String(port)}`, `http://localhost:${String(port)}`])
  .join(',');
// The Vite dev servers' port and the server they pass /api and /ws to (apps/*/vite.config.ts).
const viteEnv = (port: number) => ({ SMG_VITE_PORT: String(port), SMG_VITE_SERVER: SERVER_URL });

const BROWSERS = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit-mobile', use: { ...devices['iPhone 13'] } },
] as const;

export default defineConfig({
  testDir: '.',
  globalTeardown: './globalTeardown.ts',
  outputDir: '../test-results',
  timeout: 90_000,
  forbidOnly: CI,
  retries: 0,
  workers: 3,
  reporter: 'list',
  use: { baseURL: CLIENT_URL, trace: 'retain-on-failure' },
  projects: [
    ...BROWSERS.map((b) => ({
      ...b,
      testIgnore: [...TIMING, ...LEFT_OUT, ...(b.name === 'chromium' ? [] : CHROMIUM_ONLY)],
    })),
    // The timing specs: after all others, one test at a time, one browser after another.
    ...BROWSERS.map((b, i) => ({
      ...b,
      // WebKit on Windows records a trace at 1–3 s a step with several pages open, which
      // breaks the timing checks themselves: no trace there (found in night run P8).
      ...(b.name === 'webkit-mobile' ? { use: { ...b.use, trace: 'off' as const } } : {}),
      name: `${b.name}-timing`,
      // A CI runner sets its group (SMG_TIMING_GROUP); without it, every timing spec.
      testMatch: timingOf(process.env['SMG_TIMING_GROUP']),
      workers: 1,
      dependencies:
        i === 0 ? BROWSERS.map((x) => x.name) : [`${BROWSERS[i - 1]?.name ?? ''}-timing`],
    })),
  ],
  // Never an existing server: a run always uses the stack it started (09 §1.1).
  webServer: [
    {
      command: 'pnpm --filter @smg/server test-server',
      cwd: REPO_ROOT,
      url: `${SERVER_URL}/readyz`,
      // The specs use the development features (quick sign-in, Quick Test bots).
      env: {
        DATABASE_URL: databaseUrl(),
        SMG_PORT: String(SERVER_PORT),
        SMG_ALLOWED_ORIGINS: ORIGINS,
        SMG_LOG_LEVEL: 'warn',
        SMG_DEV: '1',
        SMG_AUTH_MODE: 'local',
        // The run's end asks the server to stop by this file, before its database is dropped.
        SMG_TEST_STOP_FILE: STOP_FILE,
      },
      reuseExistingServer: false,
      // Each server's start: about 25 s on a runner, one to two minutes on a loaded PC (2027-01-01: 120 s ran out once);
      // two to three times the loaded time (docs/HOW-TO-CHECK.md "Time limits and restarts").
      timeout: 240_000,
    },
    {
      command: 'pnpm --filter @smg/web dev',
      cwd: REPO_ROOT,
      url: CLIENT_URL,
      env: viteEnv(CLIENT_PORT),
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command: 'pnpm --filter @smg/admin dev',
      cwd: REPO_ROOT,
      url: ADMIN_URL,
      env: viteEnv(ADMIN_PORT),
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      // Development only: the test host site of journey 8 (never part of the image).
      command: 'node --experimental-strip-types e2e/host-page/server.ts',
      cwd: REPO_ROOT,
      url: `${HOST_PAGE_URL}/healthz`,
      env: { SMG_TEST_HOST_GAME: CLIENT_URL },
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
