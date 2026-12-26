/**
 * @file   e2e/focus.spec.ts
 * @module e2e
 * @brief  Journeys 24–27: each game's round in focus mode at 1280 × 720 and 390 × 844 (O46).
 *
 * Responsibility: for Guess The Number (24), Safecracker (25), Bomb Defusal (26) and Seasonal
 *                 Target (27), a shared summer round started at once: at each size the app
 *                 header is hidden and the round's bar is one slim row without a waiting time
 *                 (44 px on a desktop, 52 px on a phone, O47); every game's chat is docked under the
 *                 round without a Chat button (on a desktop the dock with its field under the round
 *                 view, on a phone the one-line bar under the input row whose tap opens the chat with
 *                 its field above it, O109, Seasonal Target too, O271); Players and the whole list ("All") open as panels (a
 *                 scene game has no info line on a phone, O208) and close with Escape (the focus
 *                 back on their button) and with Close; while each is open the game's action
 *                 button (Guess, Cut, Try) is visible and enabled or waiting, the panel covers
 *                 nothing of the game on a desktop and nothing of the action dock on a phone
 *                 (O48), and the page has no scrollbar; one guess is played and comes back in the
 *                 viewer's own ranking row (its tries); each scene's ranking has room for 4 rows
 *                 on the desktop and 3 on the phone (O208), Seasonal Target's 20 × 20 tiles at
 *                 least 15 px and 12 px apart (O271, the room's board, 02d §11.1); Seasonal
 *                 Target is played on the phone through the loupe, in a match of its own. The
 *                 round's bot waits 60 s after each of its tries, so it cannot end the round while
 *                 the journey runs, however slow the machine (T373). The matches are aborted. The
 *                 panels and the docked chat are checked by ./focusPanels.
 * Depends on:     @playwright/test, ./focusPanels, ./guessGames, ./play, @seasonal/kit/testing
 * Spec:           docs/spec/09-testing-strategy.md §4 (journeys 24–27); docs/spec/02-game-guess-the-number.md §12, §12.1
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { PHONE } from '@seasonal/kit/testing';

import { dockedChat, panel } from './focusPanels.js';
import { direct, WIDE } from './guessGames.js';
import { abortMatch, closeAll, fitsScreen, ownRankRow, person, roundOpen } from './play.js';

type Size = typeof WIDE;
// What each size must reach (T144, O208): rows the ranking has room for, a tile's size.
interface Targets {
  readonly ranking: readonly [number, number];
  readonly tile?: readonly [number, number];
}
// One guess of the game, different at each size (`n` is 0 on the desktop, 1 on the phone).
type Play = (page: Page, n: number) => Promise<void>;

async function slimBar(page: Page, size: Size): Promise<void> {
  await expect(page.getByTestId('app-header')).toBeHidden();
  const bar = page.getByTestId('game-bar');
  const box = await bar.boundingBox();
  expect(box?.height ?? Infinity, 'the round bar').toBeLessThanOrEqual(size === WIDE ? 44 : 52);
  // No waiting time in the bar: the ring and the button at the input show it (O47).
  await expect(bar).not.toContainText(/Wait/);
}

// The sizes reached at one screen size: the ranking's rows after a guess, the tiles before
// (journey 27).
async function reaches(page: Page, targets: Targets, n: number, played: boolean): Promise<void> {
  if (played) {
    // A scene's ranking (O208): the rows its box holds, by the height of its lowest row, not of the
    // first one on the page: that is the viewer's own, taller once a guess's trail is in it (journey 26
    // read 2 rows on the phone and 3 on the desktop in CI, runs 48344823395 and 48374534350, though the
    // box had its floor of ordinary rows). The kit's floor counts the rows there are (K261): a ranking of
    // two players holds two rows, not a third's blank room.
    const { room, rows } = await page.locator('.smg-scene-rank-box').evaluate((box) => {
      const heights = [...box.querySelectorAll('li')].map(
        (li) => li.getBoundingClientRect().height,
      );
      return {
        room: Math.floor((box.clientHeight + 0.5) / (Math.min(...heights, 20) + 2)),
        rows: heights.length,
      };
    });
    expect(room, 'ranking rows in view').toBeGreaterThanOrEqual(
      Math.min(targets.ranking[n] ?? 0, rows),
    );
  }
  const tile = targets.tile?.[n];
  if (!played && tile !== undefined) {
    // A tile's pitch, its fill and one gap: the grid's width over its columns (T144).
    // Polled: the fit settles the board a moment after the round opens.
    const pitch = (): Promise<number> =>
      page.getByTestId('tile-grid').evaluate((grid) => {
        const columns = grid.querySelectorAll('[data-testid="tile"][data-y="1"]').length;
        return grid.getBoundingClientRect().width / Math.max(1, columns);
      });
    await expect.poll(pitch, { message: 'a tile' }).toBeGreaterThanOrEqual(tile);
  }
}

async function focusJourney(
  browser: Browser,
  gameId: string,
  play: Play,
  // The sizes to reach, the round's own settings, a match for each size.
  opts: {
    readonly targets: Targets;
    readonly round?: Readonly<Record<string, unknown>>;
    readonly matchPerSize?: boolean;
  },
): Promise<void> {
  const { targets, round = {} } = opts;
  const p = await person(browser, 'player-1', WIDE);
  const codes: string[] = [];
  try {
    // The bot plays at most one try a minute: at its cooldown alone it opened Safecracker's
    // code in 5 tries (15 s) and ended the round under a slow journey (T373).
    const body = { gameId, season: 'summer', botDelayS: 60, ...round };
    codes.push((await direct(p, body)).matchCode);
    for (const [n, size] of [WIDE, PHONE].entries()) {
      if (n > 0 && opts.matchPerSize === true) codes.push((await direct(p, body)).matchCode);
      await p.page.setViewportSize(size);
      await p.page.reload();
      await roundOpen(p.page);
      await slimBar(p.page, size);
      await dockedChat(p.page, size);
      await panel(p.page, 'focus-players', 'Players', size);
      await panel(p.page, 'list-all', 'Guesses and events', size);
      // A scene game has no info line on a phone (O208).
      await expect(p.page.getByTestId('info-line')).toHaveCount(0);
      await fitsScreen(p.page);
      // The cooldown of the guess before has run out.
      await expect(p.page.getByTestId('cooldown')).toHaveAttribute('aria-label', 'Ready', {
        timeout: 40_000,
      });
      await reaches(p.page, targets, n, false);
      await play(p.page, n);
      // The guess comes back in the viewer's own ranking row: their tries in this match so far.
      const tries = opts.matchPerSize === true ? 1 : n + 1;
      await expect(ownRankRow(p.page)).toContainText(
        tries === 1 ? '1 try' : `${String(tries)} tries`,
        { timeout: 10_000 },
      );
      await reaches(p.page, targets, n, true);
      await fitsScreen(p.page);
    }
  } finally {
    for (const code of codes) await abortMatch(p, code);
    await closeAll([p]);
  }
}

test('journey 24: Guess The Number in focus mode', async ({ browser }) => {
  test.setTimeout(120_000);
  // The studio scene (O208): its ranking keeps the frame's floor of rows in sight, 4 at
  // 1280 × 720 with the chat docked under the round, 2 on a phone under the viewer's own (O280; the
  // guess list's 26 and 18 before, O109).
  await focusJourney(
    browser,
    'guess-the-number',
    async (page, n) => {
      await page.getByTestId('guess-input').fill(n === 0 ? '40' : '60');
      await page.getByTestId('guess-button').click();
    },
    { targets: { ranking: [4, 2] } },
  );
});

test('journey 25: Safecracker in focus mode', async ({ browser }) => {
  test.setTimeout(120_000);
  // The vault scene (O208, 02b §10.1): its ranking keeps 4 rows in sight at 1280 × 720 with the
  // chat docked under the round, 1 on a phone, under the viewer's pinned own row (O283).
  await focusJourney(
    browser,
    'safecracker',
    async (page, n) => {
      await page.getByTestId('code-box-0').click();
      await page.keyboard.type(n === 0 ? '0123' : '4567');
      await page.getByTestId('guess-button').click();
    },
    { targets: { ranking: [4, 1] } },
  );
});

test('journey 26: Bomb Defusal in focus mode', async ({ browser }) => {
  test.setTimeout(120_000);
  // Eight wires and six cuts: the bot does not defuse the bomb before the player plays (as in
  // journey 21).
  const wires = ['red', 'blue', 'yellow', 'green', 'white', 'black', 'orange', 'purple'];
  await focusJourney(
    browser,
    'bomb-defusal',
    async (page, n) => {
      const order = n === 0 ? wires.slice(0, 6) : wires.slice(2);
      for (const wire of order) await page.getByTestId(`wire-${wire}`).click();
      await page.getByTestId('cut-button').click();
    },
    // The bunker scene (O208, 02c §11.1): with its larger picker in the bar, the ranking keeps 4
    // rows in sight at 1280 × 720 with the chat docked under the round, 3 on a phone.
    {
      targets: { ranking: [4, 3] },
      round: { settings: { 'bomb.wires': 8, 'bomb.cuts': 6 } },
    },
  );
});

test('journey 27: Seasonal Target in focus mode, the loupe on a phone', async ({ browser }) => {
  test.setTimeout(120_000);
  await focusJourney(
    browser,
    'seasonal-target',
    async (page, n) => {
      const tile = (x: number, y: number) =>
        page.locator(`[data-testid="tile"][data-x="${String(x)}"][data-y="${String(y)}"]`);
      if (n === 0) {
        await tile(4, 4).click();
        await expect(page.getByTestId('selected')).toHaveText('Selected: column 4, row 4');
        await page.getByTestId('guess-button').click();
        return;
      }
      // A phone: the first tap opens the loupe around the tile; a tap in it selects.
      await tile(15, 15).click();
      const loupe = page.getByTestId('loupe');
      await expect(loupe).toBeVisible();
      const pick = loupe.locator('[data-testid="loupe-tile"][data-x="16"][data-y="14"]');
      const box = await pick.boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0), 'a loupe tile').toBeGreaterThanOrEqual(
        44,
      );
      await pick.click();
      await expect(page.getByTestId('selected')).toHaveText('Selected: column 16, row 14');
      await page.getByTestId('guess-button').click();
      await expect(loupe).toBeHidden();
    },
    // 20 × 20 tiles under the docked chat and call (O271): at least 15 px in the room's board at 1280 × 720,
    // 12 px on a phone, where the first tap opens the loupe at 44 px (02d §11.1); the ranking 4 rows and 3
    // (O208). Warm/cold
    // only, 30 s cooldowns: by distances the bot once found the target in two 20 s ones (CI).
    // Individual targets: a find ends only its finder's round, and takes their board (the
    // player's first guess, 1 in 400, twice in CI on 2026-11-22), so each size has its match.
    {
      targets: { tile: [15, 12], ranking: [4, 3] },
      matchPerSize: true,
      round: {
        mode: 'individual',
        cooldownS: 30,
        settings: { 'target.size': 20, 'target.feedback': 'closeness' },
      },
    },
  );
});
