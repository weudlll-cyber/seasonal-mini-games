/**
 * @file   e2e/bombDefusal.spec.ts
 * @module e2e
 * @brief  Journey 21: Seasonal Bomb Defusal through the lobby, shared and individual, with its specials.
 *
 * Responsibility: a shared spring round from the Quick Test form through the lobby: the intro
 *                 names the bomb, Spring's free hint names the first cut, whose colour stands
 *                 locked in slot 1 (O60); tapping wires builds the rest, Undo takes the last one
 *                 back and Clear empties it, the hint staying; a shared summer round: a cut,
 *                 and if its first wire was right one with another first wire, so a wrong
 *                 first cut is made: the bunker's own ranking row says "BOOM" or the Log
 *                 panel's newest row "Boom!" (the scene, O208), the explosion's flash covers the
 *                 whole screen (02c §5.2), and the cooldown ring counts the
 *                 round's cooldown plus the explosion's 5 s (O40); an individual autumn round: a wire
 *                 is marked harmless (its button "red, harmless", from the round's state: a fall
 *                 before the page loaded has no live row). Each round view fits 1280 × 720 and
 *                 390 × 844. The
 *                 matches are aborted.
 * Depends on:     @playwright/test, ./guessGames, ./play
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 21); docs/spec/02c-game-bomb-defusal.md §11.1
 */
import { expect, test, type Page } from '@playwright/test';

import { direct, fitsBoth, fromLobby, WIDE } from './guessGames.js';
import { abortMatch, closeAll, person, roundOpen } from './play.js';

const WIRES = ['red', 'blue', 'yellow', 'green', 'white', 'black', 'orange', 'purple'];

const tap = (page: Page, wire: string) => page.getByTestId(`wire-${wire}`).click();

// A shared summer round with eight wires and six cuts: no hint, and the bot is no quick winner.
const SUMMER = { mode: 'shared', season: 'summer', settings: { 'bomb.wires': 8, 'bomb.cuts': 6 } };

// The explosion is a flash of about 1 s over the whole screen (02c §5.2), not over the input row
// it is drawn from: the page notes the box of the first one it shows, read after the cuts.
async function watchExplosion(page: Page): Promise<void> {
  await page.evaluate(() => {
    const seen = new MutationObserver(() => {
      const boom = document.querySelector('[data-testid="explosion"]');
      if (boom === null) return;
      const r = boom.getBoundingClientRect();
      document.body.dataset['boomBox'] = [r.x, r.y, r.width, r.height].map(Math.round).join(' ');
      seen.disconnect();
    });
    seen.observe(document.body, { childList: true, subtree: true });
  });
}

async function explosionCoversScreen(page: Page): Promise<void> {
  const size = page.viewportSize();
  const box = `0 0 ${String(size?.width)} ${String(size?.height)}`;
  await expect(page.locator('body'), 'the explosion over the screen').toHaveAttribute(
    'data-boom-box',
    box,
  );
}

// Cuts six wires in palette order; if the first was right, cuts again with another first wire,
// which then is wrong. The bunker's own ranking row (O208) shows the best attempt: "BOOM" after a
// first attempt with no right cut; after a second, the newest answer is the Log panel's row.
async function wrongFirstCut(page: Page): Promise<void> {
  await watchExplosion(page);
  const own = page.getByTestId('ranking-own');
  const cut = async (order: readonly string[], tries: string) => {
    for (const w of order) await tap(page, w);
    // Enabled once the sequence is full and the cooldown is over.
    await expect(page.getByTestId('cut-button')).toBeEnabled({ timeout: 10_000 });
    await page.getByTestId('cut-button').click();
    // The own row counts the cut and shows its answer ("3 of 6" or "BOOM").
    await expect(own).toContainText(tries, { timeout: 10_000 });
    return (await own.locator('.bd-rank-score').textContent({ timeout: 10_000 })) ?? '';
  };
  const order = WIRES.slice(0, 6);
  if ((await cut(order, '1 try')).includes('BOOM')) return;
  await cut([order[1] ?? '', order[0] ?? '', ...order.slice(2)], '2 tries');
  // The scene has no guess list: the Log panel's newest own row, opened for the read and closed.
  await page.getByTestId('list-all').click();
  await expect(
    page.locator('[data-testid="all-list"] li[data-own="true"]').first().locator('.round-answer'),
  ).toContainText('Boom!');
  await page.getByTestId('list-all').click();
}

test('journey 21: Seasonal Bomb Defusal, shared through the lobby and individual', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const p = await person(browser, 'player-1', WIDE);
  const codes: string[] = [];
  try {
    // Eight wires, six cuts: after Spring's hint 2,520 orders are left, so the bot does not
    // defuse the bomb with its first cut (it did with 6 wires and 4 cuts, 60 orders, in CI).
    codes.push(await fromLobby(p, 'bomb-defusal', 'spring', { Wires: '8', Cuts: '6' }));
    await expect(p.page.getByTestId('intro-secret')).toHaveText('Shared bomb: 8 wires, 6 cuts');
    await roundOpen(p.page);
    const hint = await p.page.getByTestId('hint').textContent();
    const first = WIRES.find((w) => hint?.includes(w)) ?? '';
    expect(first, 'the hint names a wire').not.toBe('');
    // The hint's colour stands locked in slot 1 (O60). Build, take back, clear: it stays.
    const slots = p.page.getByTestId('slots');
    await expect(p.page.getByLabel(`hint: ${first} in place 1`)).toBeVisible();
    const [one = '', two = ''] = WIRES.filter((w) => w !== first);
    await tap(p.page, one);
    await tap(p.page, two);
    await p.page.getByRole('button', { name: 'Undo' }).click();
    await expect(slots).not.toContainText(two);
    await p.page.getByRole('button', { name: 'Clear' }).click();
    await expect(slots).not.toContainText(one);
    await expect(slots).toContainText(first);
    await fitsBoth(p.page);

    codes.push((await direct(p, { ...SUMMER, gameId: 'bomb-defusal' })).matchCode);
    await wrongFirstCut(p.page);
    await explosionCoversScreen(p.page);
    // The round's cooldown of 3 s plus the explosion's 5 s.
    const left = Number(
      /\d+/.exec((await p.page.getByTestId('cooldown').textContent()) ?? '')?.[0],
    );
    expect(left).toBeGreaterThan(3);
    await fitsBoth(p.page);

    // Individual, autumn: a wire is marked harmless.
    const started = await direct(p, {
      gameId: 'bomb-defusal',
      mode: 'individual',
      season: 'autumn',
      // Eight wires and three cuts: two sequences leave at least two wires outside both, so
      // Leaf Fall has wires to mark (O42 counts only wires outside every sequence).
      settings: { 'bomb.wires': 8, 'bomb.cuts': 3 },
    });
    codes.push(started.matchCode);
    // From the round's state, not the live row: a fall before the page had loaded would never
    // show its row (CI, night 6).
    await expect(p.page.getByRole('button', { name: /^\w+, harmless$/ }).first()).toBeVisible({
      timeout: 30_000,
    });
    await fitsBoth(p.page);
  } finally {
    for (const code of codes) await abortMatch(p, code);
    await closeAll([p]);
  }
});
