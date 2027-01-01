/**
 * @file   e2e/benchScreens.spec.ts
 * @module e2e
 * @brief  The screen bench draws the match page's screens as the live page does, pixel for pixel (kit K308, K319).
 *
 * Responsibility: for the waiting page, a result in a game's room and the match's summary of Guess The Number (and
 *                 the result and the pause of Seasonal Mind Games, ./benchScreensMind.spec), at the owner's two
 *                 windows (./benchKit): a viewer's page shows the screen with the clock held, the page's own reading
 *                 of it is taken (`window.__game.read`, what the played match's recorder writes), a second page draws
 *                 that reading with the bench (`#/bench/<name>`, apps/web/src/bench) and the picture of the whole
 *                 window and the box of the screen's frame are the same. The matches are aborted or closed.
 * Depends on:     @playwright/test, ./benchKit, ./guessGames, ./play, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { expect, test } from '@playwright/test';

import { prove, WINDOWS } from './benchKit.js';
import { direct } from './guessGames.js';
import { abortMatch, call, closeAll, endRound, person, visit, type Person } from './play.js';

// A round, two pages and a bench page on a shared runner: more than the default 90 s.
test.describe.configure({ timeout: 240_000 });

const MATCH = '[data-testid="match"]';
const SUMMARY = '[data-testid="match-summary"]';

for (const w of WINDOWS) {
  test(`the bench draws the waiting page at ${w.name} as the live page does`, async ({
    browser,
  }) => {
    const host = await person(browser, 'host');
    let code = '';
    try {
      code = (
        await call<{ code: string }>(host, 'POST', '/matches', {
          gameId: 'guess-the-number',
          title: 'Bench match',
          maxPlayers: 10,
        })
      ).code;
      await prove(browser, w, { url: `./#/match/${code}`, screen: 'waiting', frame: MATCH });
    } finally {
      if (code !== '') await abortMatch(host, code);
      await closeAll([host]);
    }
  });

  test(`the bench draws the result and the summary of a room at ${w.name} as the live page does`, async ({
    browser,
  }) => {
    const host: Person = await person(browser, 'host');
    let code = '';
    try {
      // A round that ends by the host's hand, then the match closed.
      code = (
        await direct(host, {
          gameId: 'guess-the-number',
          bots: 3,
          fast: false,
          botDelayS: 120,
          settings: { 'round.inactivityLimitS': 0 },
        })
      ).matchCode;
      await endRound(host, host.page.getByTestId('result'));
      await expect(host.page.getByTestId('result')).toBeVisible({ timeout: 20_000 });
      await prove(browser, w, { url: `./#/match/${code}`, screen: 'result-room', frame: MATCH });
      await call(host, 'POST', `/matches/${code}/close`, {});
      await visit(host, code);
      await prove(browser, w, { url: `./#/match/${code}`, screen: 'match-over', frame: SUMMARY });
    } finally {
      if (code !== '') await abortMatch(host, code).catch(() => undefined);
      await closeAll([host]);
    }
  });
}

// The pages that need no match: the lobby (a host's has the form that opens a match, `start`) and the account page.
for (const w of WINDOWS) {
  test(`the bench draws the lobby, the start page and the account page at ${w.name} as the live page does`, async ({
    browser,
  }) => {
    await prove(browser, w, { url: './#/', screen: 'lobby', frame: '[data-testid="lobby"]' });
    await prove(browser, w, {
      url: './#/',
      who: 'host',
      screen: 'start',
      frame: '[data-testid="lobby"]',
    });
    await prove(browser, w, { url: './#/account', screen: 'account', frame: 'main.shell-main' });
  });
}
