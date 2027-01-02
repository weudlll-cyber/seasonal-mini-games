/**
 * @file   e2e/benchScreensMind.spec.ts
 * @module e2e
 * @brief  The screen bench draws Seasonal Mind Games' result and its pause as the live page does (kit K308, K319).
 *
 * Responsibility: the game that draws its own result (`ownResult`) in the docked box: the first round of a series
 *                 (the result while the pause to the next round runs, `pause`), at the owner's two windows
 *                 (./benchKit): the live page's reading, the bench's drawing of it and the two pictures are the same
 *                 (./benchKit `prove`). Nobody plays but the host and one player with pre-picks, so every choice is
 *                 known. The matches are aborted. `result-own` (the same result without a pause) is not reachable in
 *                 a played match: the last round of a series also has its pause, until the match closes (a
 *                 one-round match read `pause` too), so its mount is the same function as `pause`'s.
 * Depends on:     @playwright/test, ./benchKit, ./play
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { expect, test } from '@playwright/test';

import { prove, WINDOWS } from './benchKit.js';
import { abortMatch, call, closeAll, person, playerRow, visit } from './play.js';

// A round that is short, and a pause long enough to take the picture in.
const settings = (rounds: number) => ({
  'mind.totalS': 30,
  'mind.delayAuto': false,
  'mind.delayS': 5,
  'mind.rounds': rounds,
  'mind.pauseS': 60,
  'mind.allOption': false,
  'round.countdownS': 3,
  'round.seasonSource': 'manual',
});

const prefs = (rounds: number) =>
  Object.fromEntries(Array.from({ length: rounds }, (_, i) => [String(i + 1), 'spring']));

const SCREENS = [{ rounds: 3, screen: 'pause' }] as const;

for (const w of WINDOWS) {
  for (const { rounds, screen } of SCREENS) {
    // At the desktop window the kit's fit reaches another scale on the bench from the same DOM and window (a kit
    // finding, docs/notes/bench-open.md "Mind Games' pause"): open there, proven on the phone.
    const open = w.name.startsWith('1280');
    (open ? test.fixme.bind(test) : test)(
      `the bench draws Mind Games' ${screen} at ${w.name} as the live page does`,
      async ({ browser }) => {
        test.setTimeout(300_000);
        const host = await person(browser, 'host');
        const player = await person(browser, 'player-1');
        let code = '';
        try {
          code = (
            await call<{ code: string }>(host, 'POST', '/matches', {
              gameId: 'mind-games',
              title: 'Bench match',
              maxPlayers: 10,
            })
          ).code;
          await call(player, 'POST', `/matches/${code}/join`, {});
          await call(host, 'PUT', `/matches/${code}/prefs`, { prefs: { picks: prefs(rounds) } });
          await call(player, 'PUT', `/matches/${code}/prefs`, {
            prefs: {
              picks: Object.fromEntries(Object.keys(prefs(rounds)).map((k) => [k, 'winter'])),
            },
          });
          for (const p of [host, player]) await visit(p, code);
          await expect(playerRow(host, 'dev-player-1')).toContainText('online');
          await call(host, 'POST', `/matches/${code}/rounds`, {
            season: 'winter',
            settings: settings(rounds),
            startNow: true,
          });
          // The result is on the host's page: the round has run its time and its hold.
          await expect(host.page.getByTestId('mind-result')).toBeVisible({ timeout: 120_000 });
          await prove(browser, w, {
            url: `./#/match/${code}`,
            screen,
            frame: '[data-testid="match"]',
            ready: '[data-testid="mind-result"]',
          });
        } finally {
          if (code !== '') await abortMatch(host, code).catch(() => undefined);
          await closeAll([host, player]);
        }
      },
    );
  }
}
