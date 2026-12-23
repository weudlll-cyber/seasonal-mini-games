/**
 * @file   e2e/compare.spec.ts
 * @module e2e
 * @brief  The capture test of the kit's before/after images (K140): the sweep's screens as pictures.
 *
 * Responsibility: `pnpm exec sk-compare --game mini-games --run "<this test>"` runs it on the old
 *                 state and on the adoption branch; the kit's `captureScreens` takes each screen
 *                 the sweep declares (the player's pages, each game's screens; ./sweepScreens) at
 *                 1920 × 950, 390 × 844, 1280 × 630 and 1279 × 663 in light at a 16 px font and writes them under
 *                 `SK_COMPARE_OUT`. Without that variable the test is skipped, so every other run
 *                 leaves it out. The screens' names carry their game, since a picture's file is
 *                 named by its screen. `sk-compare --capture` copies this file into the base
 *                 clone and gives it the adoption's `captureScreens` (kit v0.52.1). Matches the screens make are aborted at the end, never deleted. The data is
 *                 fixed (the dev accounts' names, the kit's fixed clock); what no data can pin
 *                 (the match code, the lobby's list of open matches, the build badge, the bots'
 *                 guess lists and the placings and standings tables) carries `data-sk-volatile`.
 * Depends on:     @playwright/test, @seasonal/kit/testing, ./play, ./sweepScreens
 * Spec:           docs/spec/09-testing-strategy.md §4; kit HANDBOOK "Before/after images" (K140)
 */
import { test } from '@playwright/test';
import { captureScreens, COMPARE_SIZES, type SweepScreen } from '@seasonal/kit/testing';

import { OWNER_DESKTOP } from './ownerWindows.js';
import { abortMatch, closeAll, person, type Person } from './play.js';
import { freshSession, gameScreens, PLAYER_PAGES } from './sweepScreens.js';

const OUT = process.env['SK_COMPARE_OUT'];
// The kit's two sizes and the owner's page (1920 x 1200 at Windows 150 %); run with SK_SWEEP_DPR=1.5 the
// pictures are at the owner's pixel ratio on both sides (O221).
const SIZES = [...COMPARE_SIZES, ...OWNER_DESKTOP.map(({ width, height }) => ({ width, height }))];
const GAMES = ['guess-the-number', 'safecracker', 'bomb-defusal', 'seasonal-target', 'mind-games'];

// A screen with a new session before each window size, within the server's request limit, and
// its game in its name.
const named = (p: Person, prefix: string, screens: readonly SweepScreen[]): SweepScreen[] =>
  screens.map((screen) => ({
    ...screen,
    name: `${prefix} ${screen.name}`,
    setup: () => freshSession(p),
    setupPerSize: true,
  }));

test.skip(OUT === undefined, 'a capture for sk-compare runs only with SK_COMPARE_OUT');
test.setTimeout(3_600_000);
test.use({ trace: 'off' });

test('capture for sk-compare: the screens of the sweep', async ({ browser }) => {
  const p = await person(browser, 'host');
  const codes: string[] = [];
  try {
    const screens = [
      ...named(p, 'player', PLAYER_PAGES),
      ...GAMES.flatMap((game) => named(p, game, gameScreens(p, game, codes))),
    ];
    await captureScreens(p.page, screens, { out: OUT ?? '', sizes: SIZES });
  } finally {
    await freshSession(p);
    for (const code of codes) await abortMatch(p, code);
    await closeAll([p]);
  }
});
