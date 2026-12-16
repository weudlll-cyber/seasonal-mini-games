/**
 * @file   e2e/targetTags.spec.ts
 * @module e2e
 * @brief  Journey 34: Seasonal Target with 20 bots: no other tile in the round, tags on the result.
 *
 * Responsibility: a shared summer round on the 20 × 20 grid with 20 Quick Test bots and the
 *                 viewer: while the round runs the viewer's board shows no tile another player
 *                 guessed, only the ranking's heat (O213 M5); once the host ends it (or a bot's
 *                 first guess has), the result's grid shows every guess, 15 tiles or more, each
 *                 with its first guesser's tag where the tile draws one (O62, T211); hovering a
 *                 guessed tile makes only its guesser's tiles bright, every other guessed tile
 *                 faded, and the bright tiles that draw a tag show the hovered one's; leaving
 *                 the grid clears it. The match is aborted.
 * Depends on:     @playwright/test, ./guessGames, ./play (hostMenu)
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 34); docs/spec/02d-game-seasonal-target.md §11, §11.1
 */
import { expect, test } from '@playwright/test';

import { WIDE } from './guessGames.js';
import { abortMatch, call, closeAll, hostMenu, person, type Person } from './play.js';

const ROUND = {
  seedText: 'acorn',
  fast: true,
  gameId: 'seasonal-target',
  season: 'summer',
  bots: 20,
  cooldownS: 3,
  // Each bot's first guess at once, then a minute's pause: a busy grid (T154).
  botDelayS: 60,
  settings: { 'target.size': 20, 'target.feedback': 'closeness' },
};

// The round over: ended by the host once the bots' first guesses are in (within 1.5 s of
// their start, dev/bots.ts), or already won by one of them (about one round in 20).
async function endedRound(p: Person, matchCode: string): Promise<void> {
  const page = p.page;
  const result = page.getByTestId('result');
  await page.goto(`./#/match/${matchCode}`);
  await page.reload();
  const open = page.locator('[data-testid="round-view"][data-status="open"]');
  await expect(open.or(result)).toBeVisible({ timeout: 60_000 });
  if (await open.isVisible()) {
    await page.waitForTimeout(3_000);
    // During the round no other player's tile is on the board (O213 M5): the viewer guessed
    // none, so no tile names a guesser.
    if (!(await result.isVisible())) {
      await expect(page.locator('[data-testid="tile"][data-who]')).toHaveCount(0);
      await hostMenu(p);
      const end = page.getByTestId('host-console').getByTestId('end-round');
      await end.click({ timeout: 10_000 }).catch(async (error: unknown) => {
        if (!(await result.isVisible())) throw error;
      });
    }
  }
  await expect(result).toBeVisible({ timeout: 15_000 });
}

test('journey 34: Seasonal Target with 20 players, the result shows and highlights their tiles', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const p = await person(browser, 'player-1', WIDE);
  let code = '';
  try {
    code = (await call<{ matchCode: string }>(p, 'POST', '/dev/quicktest', ROUND)).matchCode;
    await endedRound(p, code);
    const page = p.page;
    const guessed = page.locator('[data-testid="tile"][data-who]');
    await expect.poll(() => guessed.count()).toBeGreaterThanOrEqual(15);
    // Hovering a guessed tile lights its first guesser's tiles only.
    const first = guessed.first();
    // A tile under 20 px draws no tag, and the board may still be settling on its size: read
    // what is there in one step, which never waits for a tag (counting first and reading after
    // ran the journey into its timeout when the tag went in between).
    const [tag = null] = await first.locator('.smg-mark-tag').allTextContents();
    await first.hover();
    const on = page.locator('[data-testid="tile"][data-hl="on"]');
    await expect(on.first()).toBeVisible();
    const counts = await page.evaluate(() => ({
      on: document.querySelectorAll('[data-testid="tile"][data-hl="on"]').length,
      off: document.querySelectorAll('[data-testid="tile"][data-hl="off"]').length,
      guessed: document.querySelectorAll('[data-testid="tile"][data-who]').length,
    }));
    expect(counts.on + counts.off).toBe(counts.guessed);
    expect(counts.off).toBeGreaterThan(0);
    // Tiles under 20 px draw no tag; those that do show the hovered tile's.
    if (tag !== null) {
      for (const t of await on.locator('.smg-mark-tag').allTextContents()) expect(t).toBe(tag);
    }
    await page.mouse.move(1, 1);
    await expect(page.locator('[data-testid="tile"][data-hl]')).toHaveCount(0);
  } finally {
    if (code !== '') await abortMatch(p, code);
    await closeAll([p]);
  }
});
