/**
 * @file   e2e/range.spec.ts
 * @module e2e
 * @brief  Journeys 10 and 11: a hidden range, and a range with negative bounds.
 *
 * Responsibility: journey 10 (1280 × 720) — with the range hidden the round view says "Any
 *                 whole number", no bound is anywhere on the page, a guess far outside the
 *                 range is accepted and answered, and the result reveals the range (O19,
 *                 DECISIONS T52, T53). Journey 11 (390 × 844) — the Quick Test form takes
 *                 "-500" typed key by key into Lowest number and starts a round from −500 to
 *                 500 at once ("Start from the lobby" off), the range is shown in the studio
 *                 (O208), the ± button turns a typed number negative, the guess is answered,
 *                 and the round plays to its result (O18). Both check that the round view fits
 *                 the screen without a page scrollbar (02 §12) and that every text on it keeps
 *                 4.5:1 in light and dark (./contrast); on the phone the app header is hidden
 *                 and the round's own bar is one row of at most 64 px (O46). The Quick Test
 *                 player hosts and plays (O16).
 * Depends on:     @playwright/test, ./contrast, ./play, @seasonal/kit/testing
 * Spec:           docs/spec/02-game-guess-the-number.md §3, §5.1, §12; docs/spec/09-testing-strategy.md §4
 */
import { expect, test, type Page } from '@playwright/test';
import { PHONE } from '@seasonal/kit/testing';

import { readable } from './contrast.js';
import {
  abortMatch,
  ANSWER,
  call,
  closeAll,
  fitsScreen,
  hostMenu,
  ownRows,
  NUMBER,
  person,
  roundOpen,
  search,
  shownNumber,
} from './play.js';

interface Started {
  readonly matchCode: string;
}

test('journey 10: a hidden range reaches no screen and a guess outside it is answered', async ({
  browser,
}) => {
  const p = await person(browser, 'player-1', { width: 1280, height: 720 });
  const started = await call<Started>(p, 'POST', '/dev/quicktest', {
    seedText: 'acorn',
    bots: 1,
    cooldownS: 3,
    rangeLow: -4_321,
    rangeHigh: 8_765,
    rangeVisible: false,
    fast: false,
  });
  try {
    await p.page.goto(`./#/match/${started.matchCode}`);
    await expect(p.page.getByTestId('range')).toContainText('Any whole number');
    await expect(p.page.getByTestId('guess-button')).toBeEnabled({ timeout: 10_000 });
    await fitsScreen(p.page);
    await readable(p.page, 'round view with a hidden range');
    // Every whole number on the page, so a guess like -14644321 does not count as -4321.
    const shown =
      ((await p.page.locator('body').textContent()) ?? '').match(new RegExp(NUMBER, 'g')) ?? [];
    const numbers = shown.map((n) => Math.abs(shownNumber(n)));
    expect(numbers).not.toContain(4_321);
    expect(numbers).not.toContain(8_765);
    await p.page.getByTestId('guess-input').fill('900000000');
    await p.page.getByTestId('guess-button').click();
    const row = ownRows(p.page).first();
    await expect(row.locator(ANSWER)).toHaveAttribute('data-feedback', 'lower');
    await expect(row).toContainText('900,000,000');
    // Outside the hidden range: the farthest tier on the LED panel's heat bar (O21, O208).
    await expect(p.page.getByTestId('led').locator('.gtn-heat')).toHaveAttribute(
      'data-tier',
      'wayOff',
    );
    await hostMenu(p);
    await p.page.getByRole('button', { name: 'End round', exact: true }).click();
    await expect(p.page.getByTestId('result-range')).toHaveText('The range was -4,321 to 8,765.', {
      timeout: 10_000,
    });
  } finally {
    await abortMatch(p, started.matchCode);
    await closeAll([p]);
  }
});

// The Quick Test form, filled the way a person types: "-500" key by key into Lowest number
// (a lone "-" used to turn into 0). A fixed seed, so the secret and the bot's guesses are the
// same every run: by chance the bot once hit the number before the player's first guess and ended
// the round. Returns the code of the match it opened.
async function quickTestForm(page: Page): Promise<string> {
  await page.goto('./#/quick-test');
  const form = page.getByTestId('quick-test');
  await form.getByLabel('Seed', { exact: true }).fill('acorn');
  await form.getByLabel('Bots', { exact: true }).fill('1');
  await form.getByLabel('Cooldown', { exact: true }).fill('3');
  const low = form.getByLabel('Lowest number', { exact: true });
  await low.fill('');
  await low.pressSequentially('-500');
  await expect(low).toHaveValue('-500');
  await form.getByLabel('Highest number', { exact: true }).fill('500');
  await form.getByLabel('Fast specials', { exact: true }).uncheck();
  // The direct start (the lobby start has journey 12).
  await form.getByLabel('Start from the lobby', { exact: true }).uncheck();
  await page.getByTestId('start-quick-test').click();
  await page.waitForURL(/#\/match\/[A-Z0-9]+$/);
  return new URL(page.url()).hash.split('/').pop() ?? '';
}

test('journey 11: a range from -500 to 500 takes negative guesses on a phone', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const p = await person(browser, 'player-1', PHONE);
  let code = '';
  try {
    code = await quickTestForm(p.page);
    // The intro names the range first (O36); the form's countdown is the setting's default.
    await expect(p.page.getByTestId('intro-secret')).toHaveText(
      'Shared number between -500 and 500',
    );
    await roundOpen(p.page);
    // The studio names the range on a phone too (O208).
    await expect(p.page.getByTestId('range')).toContainText('between -500 and 500');
    await expect(p.page.getByTestId('guess-button')).toBeEnabled({ timeout: 10_000 });
    await fitsScreen(p.page);
    // During a round the app header is hidden and the round's own bar is one row of at most
    // 64 px on a phone (focus mode, O46).
    await expect(p.page.getByTestId('app-header')).toBeHidden();
    const bar = await p.page.getByTestId('game-bar').boundingBox();
    expect(bar?.height ?? Infinity, 'the round bar on a phone').toBeLessThanOrEqual(64);
    await readable(p.page, 'round view on a phone');
    await p.page.getByTestId('guess-input').fill('250');
    await p.page.getByRole('button', { name: 'Change the sign', exact: true }).click();
    await expect(p.page.getByTestId('guess-input')).toHaveValue('-250');
    await p.page.getByTestId('guess-button').click();
    await expect(ownRows(p.page).first()).toContainText('-250');
    await search(p);
    await expect(p.page.getByTestId('result-range')).toHaveText('The range was -500 to 500.', {
      timeout: 15_000,
    });
  } finally {
    if (code !== '') await abortMatch(p, code);
    await closeAll([p]);
  }
});
