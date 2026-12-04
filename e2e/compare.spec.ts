/**
 * @file   e2e/compare.spec.ts
 * @module e2e
 * @brief  The capture test of the kit's before/after images (K140): the sweep's screens as pictures.
 *
 * Responsibility: `pnpm exec sk-compare --game mini-games --run "<this test>"` runs it on the old
 *                 state and on the adoption branch; the kit's `captureScreens` takes each screen
 *                 the sweep declares (the player's pages, each game's screens; ./sweepScreens) at
 *                 1920 × 950 and 390 × 844 in light at a 16 px font and writes them under
 *                 `SK_COMPARE_OUT`. Without that variable the test is skipped, so every other run
 *                 leaves it out. The screens' names carry their game, since a picture's file is
 *                 named by its screen. The old state's kit has no `captureScreens`: when
 *                 `SK_COMPARE_KIT` names the adoption's kit folder both sides take it from there.
 *                 Matches the screens make are aborted at the end, never deleted. The data is
 *                 fixed (the dev accounts' names, the kit's fixed clock); what no data can pin,
 *                 the match code and the lobby's list of open matches, carries `data-sk-volatile`.
 * Depends on:     @playwright/test, @seasonal/kit/testing, ./play, ./sweepScreens
 * Spec:           docs/spec/09-testing-strategy.md §4; kit HANDBOOK "Before/after images" (K140)
 */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { test } from '@playwright/test';
import type * as KitTesting from '@seasonal/kit/testing';
import type { SweepScreen } from '@seasonal/kit/testing';

import { abortMatch, closeAll, person, type Person } from './play.js';
import { freshSession, gameScreens, PLAYER_PAGES } from './sweepScreens.js';

const OUT = process.env['SK_COMPARE_OUT'];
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

async function kitTesting(): Promise<typeof KitTesting> {
  const folder = process.env['SK_COMPARE_KIT'];
  const target =
    folder === undefined
      ? '@seasonal/kit/testing'
      : pathToFileURL(join(folder, 'dist', 'testing', 'index.js')).href;
  return (await import(target)) as typeof KitTesting;
}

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
    const { captureScreens } = await kitTesting();
    await captureScreens(p.page, screens, { out: OUT ?? '' });
  } finally {
    await freshSession(p);
    for (const code of codes) await abortMatch(p, code);
    await closeAll([p]);
  }
});
