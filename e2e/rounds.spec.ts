/**
 * @file   e2e/rounds.spec.ts
 * @module e2e
 * @brief  Journeys 1 and 2: a shared round of two players and a host; an individual round of three.
 *
 * Responsibility: journey 1 — the host creates and starts a shared round (cooldown 3 s), Guess
 *                 waits for the open and for the cooldown, both players search from what the
 *                 screen shows, one wins, both see the result with the revealed secret; one
 *                 player plays on a 390 × 844 screen. Journey 2 — an individual round: placings
 *                 follow the solve order, a solved player can guess no more and keeps their own
 *                 rows with a notice and their place (O25), the others are rows of the studio's
 *                 ranking with their tries and "solved" and in "Just in" no more than that they
 *                 guessed (T260, O208), the round ends with
 *                 "time is up" and a "not solved" row for the player who did not play (the
 *                 inactivity limit set to 0, off, in the host form, O71).
 * Depends on:     @playwright/test, ./play, @seasonal/kit/testing
 * Spec:           docs/spec/09-testing-strategy.md §4 (journeys 1, 2); docs/spec/02-game-guess-the-number.md §4–§9
 */
import { expect, test } from '@playwright/test';
import { PHONE } from '@seasonal/kit/testing';

import {
  abortMatch,
  ANSWER,
  closeAll,
  COMMENT,
  fitsScreen,
  hostRound,
  openMatch,
  ownRankRow,
  ownRows,
  person,
  search,
  type Person,
} from './play.js';

test('journey 1: a shared round from start to result, also on a phone', async ({ browser }) => {
  const host = await person(browser, 'host');
  const one = await person(browser, 'player-1');
  const two = await person(browser, 'player-2', PHONE);
  const code = await openMatch(host, [one, two], 'journey 1');
  try {
    await hostRound(host, {
      Cooldown: '3',
      // Long enough that a slow browser still sees the intro before the round opens.
      'Countdown before opening': '8',
      'Highest number': '30',
      Secret: 'shared',
    });
    // The countdown is the intro screen (O36): no guess can be typed before the round opens.
    for (const p of [one, two]) {
      await expect(p.page.getByTestId('start-card')).toBeVisible();
      await expect(p.page.getByTestId('guess-button')).toHaveCount(0);
    }
    await expect(one.page.getByTestId('guess-button')).toBeEnabled({ timeout: 15_000 });
    // The cooldown ring holds Guess after an accepted guess (02 §7).
    await one.page.getByTestId('guess-input').fill('15');
    await one.page.getByTestId('guess-button').click();
    // 15 may be the secret (1 in 30): then the round is over at once and the result follows.
    const won = one.page.getByTestId('result');
    await expect(ownRows(one.page).first().or(won)).toBeVisible();
    if (!(await won.isVisible())) {
      await expect(ownRows(one.page).first()).toContainText('15');
      // The closeness comment with the guess (O21), in smaller text (O35: on its line if it fits).
      await expect(ownRows(one.page).first().locator(COMMENT)).not.toBeEmpty();
      await expect(one.page.getByTestId('guess-button')).toBeDisabled();
      // The round view is one screen on the phone (02 §12).
      await fitsScreen(two.page);
    }
    await Promise.all([search(one), search(two)]);
    for (const p of [one, two, host]) {
      await expect(p.page.getByTestId('result')).toBeVisible();
      await expect(p.page.getByTestId('secret')).toHaveText(/^\d+$/);
      await expect(p.page.getByTestId('result').getByRole('heading', { level: 1 })).toContainText(
        'found it first',
      );
    }
    const width = await two.page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, 'no sideways scrolling at 390 px').toBeLessThanOrEqual(PHONE.width);
  } finally {
    await abortMatch(host, code);
    await closeAll([host, one, two]);
  }
});

// Journey 2's result: the placings follow the solve order, the time is up. Four players: the
// first part shows the top three, "All placings" every one (T145).
async function solveOrder(host: Person): Promise<void> {
  await host.page.getByTestId('all-placings').click();
  const rows = await host.page
    .getByTestId('placings')
    .locator('tbody tr:not([data-sk-own-pin])')
    .allTextContents();
  expect(rows[0]).toMatch(/^1\s*dev-player-1/);
  expect(rows[1]).toMatch(/^2\s*dev-player-2/);
  // The host plays too (O16) and, like player 3, did not guess.
  expect(rows.slice(2).sort()).toEqual([
    expect.stringMatching(/^not solved\s*dev-host/),
    expect.stringMatching(/^not solved\s*dev-player-3/),
  ]);
  await expect(host.page.getByTestId('result').getByRole('heading', { level: 1 })).toHaveText(
    'Time is up.',
  );
}

// Individual mode, seen by player 1 once player 2 solved too: player 1 learns nothing of player 2's
// guesses: "Just in" says only that they guessed, the studio's ranking their tries (T142, O208),
// with "solved" once they found theirs.
async function firstSolverSees(one: Person): Promise<void> {
  const others = one.page.getByTestId('ranking-rows').getByRole('listitem');
  await expect(others.filter({ hasText: 'dev-player-2' })).toContainText(/[1-9] tr(y|ies)solved/);
  await expect(others.filter({ hasText: 'dev-player-3' })).toContainText('0 tries');
  const theirs = one.page.locator('[data-testid="just-in"] li[data-own="false"]');
  for (const value of await theirs.locator('.gtn-value').allTextContents()) {
    expect(value).toBe('a guess');
  }
  await expect(theirs.locator(`${ANSWER}, ${COMMENT}`)).toHaveCount(0);
  // Player 1's own guesses stay theirs on screen: the LED panel's last guess and the own ranking
  // row with the place ("Just in" holds the newest four of anyone's, O25, O208); in sight at its
  // place, its pinned copy is not shown (O229).
  await expect(one.page.getByTestId('led-number')).toBeVisible();
  await expect(ownRankRow(one.page)).toContainText('solved · place 1');
  await expect(one.page.getByTestId('ranking-own')).toBeHidden();
}

test('journey 2: an individual round places solvers in order and ends with time up', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const host = await person(browser, 'host');
  const players = [
    await person(browser, 'player-1'),
    await person(browser, 'player-2'),
    await person(browser, 'player-3'),
  ];
  const code = await openMatch(host, players, 'journey 2');
  try {
    await hostRound(host, {
      Secret: 'individual',
      Cooldown: '3',
      'Countdown before opening': '3',
      'Longest round': '1',
      'Highest number': '20',
      // The host and player 3 stay idle for the whole minute: with the inactivity limit off
      // they stay in the round without a countdown (O71; the default 60 s, as long as the
      // round, would not apply either, 02 §5.3). The form takes the 0.
      'Inactivity limit': '0',
    });
    const [one, two, idle] = players;
    if (one === undefined || two === undefined || idle === undefined)
      throw new Error('three players');
    // Player 1 solves before player 2 starts, so the solve order is known.
    await expect(one.page.getByTestId('guess-button')).toBeEnabled({ timeout: 10_000 });
    await search(one);
    // Solved: the notice with the place stands where the input row was, and the player's own
    // rows stay, the correct one with its comment (O25).
    await expect(one.page.getByTestId('solved-notice')).toContainText('place 1');
    await expect(one.page.getByTestId('guess-button')).toHaveCount(0);
    const solvedRow = ownRows(one.page).filter({
      has: one.page.locator('[data-feedback="correct"]'),
    });
    await expect(solvedRow.locator(COMMENT)).not.toBeEmpty();
    await search(two);
    await firstSolverSees(one);
    for (const p of [one, two, idle, host])
      await expect(p.page.getByTestId('result')).toBeVisible({ timeout: 90_000 });
    await solveOrder(host);
  } finally {
    await abortMatch(host, code);
    await closeAll([host, ...players]);
  }
});
