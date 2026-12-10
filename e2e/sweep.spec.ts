/**
 * @file   e2e/sweep.spec.ts
 * @module e2e
 * @brief  Journey 47: the layout sweep (K67) over every screen.
 *
 * Responsibility: the kit's `sweep` with axe over the player's pages signed out and in (the lobby
 *                 also as a host, with one open match made for it, O183), each
 *                 game's screens and the admin areas, at the kit's five windows (K128, down to
 *                 320 × 568) and, for the player's app, the sizes at its own layout switches
 *                 (./sweepLooks), at 100 % and 200 % root font in light and twice in dark: no
 *                 sideways scroll, nothing outside the window, no cut text, no control under
 *                 44 px, no text size outside the tokens, no clipped fitted screen, no control
 *                 over another, the guess lists' floors of rows and no axe violation, but for
 *                 what is declared with a decision. A signed-in test signs in afresh before each
 *                 window size of a screen (the sweep's `setup` with `setupPerSize`), within the
 *                 server's request limit. Chromium only: the same layout engine runs every look.
 *                 A push's CI leaves it out; it runs in .github/workflows/sweep.yml (O170). A
 *                 re-check after a fix sets SK_SWEEP_CHECKS (a comma list of the kit's `checks`:
 *                 probe, floors, axe, contrast; the workflow's input of the name): only those are
 *                 made; unset, it is the full run (kit v0.47.0, HANDBOOK "A screen meant to fit").
 *                 The owner's two 150 % windows (1280 × 630, 1279 × 663) are in the nightly run
 *                 and in the final sweep only: SK_SWEEP_OWNER_WINDOWS=1 (the workflow's input
 *                 `owner_windows`, set by the schedule), O223.
 * Depends on:     @playwright/test, @axe-core/playwright, @seasonal/kit/testing, ./play,
 *                 ./sweepAdmin, ./sweepLooks, ./sweepScreens, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 47); kit docs, K67
 */
import { AxeBuilder } from '@axe-core/playwright';
import { test } from '@playwright/test';
import { axeFinder, sweep, type SweepOptions, type SweepScreen } from '@seasonal/kit/testing';

import { abortMatch, closeAll, DPR, person, type Person } from './play.js';
import { DECLARED, EDGES, OWNER_WINDOWS } from './sweepLooks.js';
import { adminScreens, signInAdmin } from './sweepAdmin.js';
import { withOpenMatch } from './sweepMatches.js';
import { freshSession, gameScreens, HOST_PAGES, PLAYER_PAGES, SIGNED_OUT } from './sweepScreens.js';
import { ADMIN_URL, CLIENT_URL } from './testStack.js';

// What a run makes: all, or the kit's `checks` named by SK_SWEEP_CHECKS (a re-check, K129).
const CHECKS = (process.env['SK_SWEEP_CHECKS'] ?? '')
  .split(',')
  .map((name) => name.trim())
  .filter((name) => name !== '') as NonNullable<SweepOptions['checks']>;
const NARROWED: Partial<SweepOptions> = CHECKS.length > 0 ? { checks: CHECKS } : {};

// The admin app's layout has no switch of its own; the player's app is also seen at its edges.
const ADMIN_LOOKS: SweepOptions = { axe: axeFinder(AxeBuilder), ...DECLARED, ...NARROWED };
// The owner's two 150 % windows only where the run asks for them: the nightly and the final sweep (O223).
const OWNER = process.env['SK_SWEEP_OWNER_WINDOWS'] === '1' ? OWNER_WINDOWS : [];
const LOOKS: SweepOptions = { ...ADMIN_LOOKS, edges: [...EDGES, ...OWNER] };

// The screens with a new session before each window size's looks (the sweep's `setup` per
// size), since a screen's looks make more requests than one session may.
const signedInAnew = (p: Person, screens: readonly SweepScreen[]): readonly SweepScreen[] =>
  screens.map((screen) => ({ ...screen, setup: () => freshSession(p), setupPerSize: true }));
const GAMES = ['guess-the-number', 'safecracker', 'bomb-defusal', 'seasonal-target', 'mind-games'];

// A screen takes up to six minutes for its looks (Seasonal Target's 400 tiles), so the
// tests run side by side; they change no shared setting. No trace: hundreds of looks make one
// too large to keep, and the sweep's report names each finding.
test.describe.configure({ mode: 'parallel' });
test.setTimeout(3_600_000);
test.use({ trace: 'off' });

test('journey 47: the player pages pass the sweep, signed out', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: `${CLIENT_URL}/`, deviceScaleFactor: DPR });
  try {
    const page = await ctx.newPage();
    await withOpenMatch(browser, () => sweep(page, SIGNED_OUT, LOOKS));
  } finally {
    await ctx.close();
  }
});

test('journey 47: the player pages pass the sweep, signed in', async ({ browser }) => {
  const p = await person(browser, 'player-1');
  try {
    await withOpenMatch(browser, () => sweep(p.page, signedInAnew(p, PLAYER_PAGES), LOOKS));
  } finally {
    await closeAll([p]);
  }
});

test('journey 47: the lobby passes the sweep, as a host', async ({ browser }) => {
  const p = await person(browser, 'host');
  try {
    await withOpenMatch(browser, () => sweep(p.page, signedInAnew(p, HOST_PAGES), LOOKS));
  } finally {
    await closeAll([p]);
  }
});

for (const game of GAMES) {
  test(`journey 47: ${game} passes the sweep`, async ({ browser }) => {
    const p = await person(browser, 'host');
    const codes: string[] = [];
    try {
      await sweep(p.page, signedInAnew(p, gameScreens(p, game, codes)), LOOKS);
    } finally {
      await freshSession(p);
      for (const code of codes) await abortMatch(p, code);
      await closeAll([p]);
    }
  });
}

test('journey 47: the admin areas pass the sweep', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: `${ADMIN_URL}/`, deviceScaleFactor: DPR });
  try {
    const admin = await ctx.newPage();
    await signInAdmin(admin);
    await sweep(admin, adminScreens(admin), ADMIN_LOOKS);
  } finally {
    await ctx.close();
  }
});
