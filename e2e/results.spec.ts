/**
 * @file   e2e/results.spec.ts
 * @module e2e
 * @brief  Journey 28: each game's result page under the slim bar, a normal page that scrolls (step B).
 *
 * Responsibility: for Guess The Number, Safecracker, Bomb Defusal and Seasonal Target a round
 *                 started at once and ended by the host: the result page has the slim game bar
 *                 instead of the app header, at 1280 × 720 and 390 × 844; its headline is at most two
 *                 lines on a desktop; it never scrolls sideways at any size. The window scrolls: the
 *                 result is not fitted or held (step B). The list games (O110): the waiting area
 *                 stands in the result (no column beside it), "Closest to winning" follows with
 *                 "All guesses", which opens every guess; at 1536 × 768, 1280 × 720 and 375 × 667 its
 *                 ten rows are in the page, the last one reachable by scrolling; no closest-miss
 *                 line shows. The matches are aborted.
 * Depends on:     @playwright/test, ./guessGames, ./play, @seasonal/kit/testing
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 28); docs/spec/02-game-guess-the-number.md §9
 */
import { expect, test, type Page } from '@playwright/test';
import { PHONE } from '@seasonal/kit/testing';

import { direct, WIDE } from './guessGames.js';
import { noSideways } from './pageScroll.js';
import { abortMatch, closeAll, hostButton, hostMenu, person, roundOpen } from './play.js';

// The slim bar, not the header; on a desktop the headline at most two lines.
async function firstPart(page: Page, desktop: boolean): Promise<void> {
  await expect(page.getByTestId('app-header')).toBeHidden();
  await expect(page.getByTestId('result-bar')).toBeVisible();
  const first = page.getByTestId('result-first');
  await expect(first).toBeVisible();
  const lines = await first.evaluate((el) => {
    const h1 = el.querySelector('h1');
    return h1 === null
      ? 0
      : h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight);
  });
  if (desktop) expect(Math.round(lines), 'the headline').toBeLessThanOrEqual(2);
  await noSideways(page, 'the result');
}

// A list game's result room (O110, O214 N5): the waiting area in the result (no column beside it),
// "Closest to winning" and its "All guesses".
async function closestShown(page: Page): Promise<void> {
  const m = await page.evaluate(() => ({
    side: document.querySelector('.match-after > .match-side') !== null,
    next: document.querySelector('.room-result-next [data-testid="waiting-area"]') !== null,
  }));
  expect(m.side, 'no column beside the result').toBe(false);
  expect(m.next, 'the waiting area in the result').toBe(true);
  const closest = page.getByTestId('result-closest');
  await closest.scrollIntoViewIfNeeded();
  await expect(closest.getByRole('heading', { name: 'Closest to winning' })).toBeVisible();
  await expect(page.getByTestId('result-history')).toHaveCount(0);
  await closest.getByTestId('all-guesses').click();
  await expect(page.getByTestId('result-history')).toBeVisible();
  await closest.getByTestId('all-guesses').click();
}

// The result is a normal page at every size: "Closest to winning" shows every row in the page (none scrolling in
// a box of its own), the last one reachable by scrolling, and the page never scrolls sideways; no closest-miss line.
const SIZES = [
  { width: 1536, height: 768 },
  { width: 1280, height: 720 },
  { width: 375, height: 667 },
];

async function closestInPage(page: Page): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.reload();
    const at = `${String(size.width)} × ${String(size.height)}`;
    await expect(page.getByTestId('chat-dock')).toBeVisible({ timeout: 15_000 });
    const rows = page.getByTestId('result-closest').locator('li');
    await expect(rows.first()).toBeVisible();
    await rows.last().scrollIntoViewIfNeeded();
    await expect(rows.last(), `${at}: the last row reachable`).toBeInViewport();
    const cut = await page
      .getByTestId('result-closest')
      .evaluate(
        (el) =>
          (el.querySelector('.sk-scroll-box') ?? el).scrollHeight -
          (el.querySelector('.sk-scroll-box') ?? el).clientHeight,
      );
    expect(cut, `${at}: every row in the page`).toBeLessThanOrEqual(1);
    await noSideways(page, at);
    await expect(page.getByTestId('closest-miss')).toHaveCount(0);
  }
}

for (const gameId of ['guess-the-number', 'safecracker', 'bomb-defusal', 'seasonal-target']) {
  test(`journey 28 (${gameId}): the result is a normal page that scrolls`, async ({ browser }) => {
    test.setTimeout(90_000);
    const p = await person(browser, 'player-1', WIDE);
    let code = '';
    try {
      const list = gameId !== 'seasonal-target';
      // A list game with twelve bots: their first guesses fill "Closest to winning" (ten rows).
      const bots = list ? 12 : 1;
      // Bomb Defusal's default 6 wires and 4 cuts are 360 sequences: one of twelve first
      // guesses hits now and then and ends the round before it is seen open; 8 and 6 are 20 160.
      const settings = gameId === 'bomb-defusal' ? { 'bomb.wires': 8, 'bomb.cuts': 6 } : {};
      code = (await direct(p, { gameId, season: 'summer', cooldownS: 30, bots, settings }))
        .matchCode;
      await roundOpen(p.page);
      if (list) {
        // A scene has no guess list: its Log panel's list holds every guess (O208), opened for
        // the count.
        await p.page.getByTestId('list-all').click();
        const rows = p.page.getByTestId('all-list').locator('li');
        await expect.poll(() => rows.count(), { timeout: 15_000 }).toBeGreaterThanOrEqual(10);
        await p.page.keyboard.press('Escape');
      }
      await hostMenu(p);
      await hostButton(p.page, 'End round').click();
      await expect(p.page.getByTestId('result')).toBeVisible({ timeout: 15_000 });
      // Standalone there is no website: no shared call is framed (kit K77).
      await expect(p.page.getByTestId('shared-call-slot')).toHaveCount(0);
      await firstPart(p.page, true);
      if (list) await closestShown(p.page);
      await p.page.setViewportSize(PHONE);
      await p.page.reload();
      await expect(p.page.getByTestId('result')).toBeVisible({ timeout: 15_000 });
      await firstPart(p.page, false);
      if (list) await closestShown(p.page);
      if (list) await closestInPage(p.page);
    } finally {
      if (code !== '') await abortMatch(p, code);
      await closeAll([p]);
    }
  });
}
