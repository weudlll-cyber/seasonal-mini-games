/**
 * @file   e2e/fit.spec.ts
 * @module e2e
 * @brief  Journey 48: the screens meant to fit show no page scroll on a desktop (kit K127).
 *
 * Responsibility: the lobby with one open match, and each game's waiting area, start card,
 *                 running round, result and closing page, opened as the layout sweep opens them
 *                 (./sweepScreens), at 1024 × 600, the tightest desktop corner, and 1920 × 950:
 *                 the page does not scroll, and in a running round no box clips the glyphs of a
 *                 list title ("7 choices", O207) or a scene's caption ("Ranking", O208), measured
 *                 by their ink. In the low window's 100 px chat strip (Guess The
 *                 Number's round) three messages are sent and at least two show whole, at 16 and
 *                 32 px root text. The matches
 *                 are aborted. Chromium only: a layout check.
 * Depends on:     @playwright/test, ./play, ./sweepScreens
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 48)
 */
import { expect, test, type Page } from '@playwright/test';

import { abortMatch, closeAll, person, type Person } from './play.js';
import { freshSession, gameScreens, PLAYER_PAGES } from './sweepScreens.js';

const TIGHT = { width: 1024, height: 600 };
const SIZES = [TIGHT, { width: 1920, height: 950 }];
const FITTING = new Set(['waiting', 'start card', 'round', 'result', 'match over']);
const GAMES = ['guess-the-number', 'safecracker', 'bomb-defusal', 'seasonal-target', 'mind-games'];
const CHAT_GAME = 'guess-the-number';

// How far the page scrolls: nothing on a screen that fits.
const pageScroll = (page: Page): Promise<number> =>
  page.evaluate(() => (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight);

async function fits(page: Page, what: string): Promise<void> {
  await expect.poll(() => pageScroll(page), { message: what }).toBeLessThanOrEqual(0);
}

// How many px of a list title's glyphs a box that clips them takes away, the most over the shown
// titles (O207: never clipped). The glyphs' box is the text's own (a Range over it) widened by how
// far the font's ink reaches past it (the canvas's measure in the title's font), for its own words
// and for any digit as its count, so a later count is covered too; each clipping box (the title's
// own included) clips at its padding box. The kit's "cut text" compares the Range's box with a
// clipping box's border box, so ink past the text's box escapes it: a "7" whose bar was cut read
// as "/" (kit finding).
// A list's title, or in a scene game, which has no list, its parts' captions ("Ranking", O208).
const TITLES = ':is([data-testid="list-title"], .smg-scene-caption)';

const titleClipped = (page: Page): Promise<number> =>
  page.locator(TITLES).evaluateAll(async (titles) => {
    await document.fonts.ready;
    const font = document.createElement('canvas').getContext('2d');
    if (font === null) return Number.POSITIVE_INFINITY;
    let lost = 0;
    for (const title of titles) {
      const range = document.createRange();
      range.selectNodeContents(title);
      const text = range.getBoundingClientRect();
      if (text.width === 0) continue;
      const style = getComputedStyle(title);
      font.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const words = title.textContent;
      const own = font.measureText(words);
      const digits = Array.from({ length: 10 }, (_, d) => String(d));
      const before = [words, ...digits].map((t) => font.measureText(t).actualBoundingBoxLeft);
      const ink = {
        left: text.left - Math.max(0, ...before),
        right: text.right + Math.max(0, own.actualBoundingBoxRight - own.width),
      };
      for (let box: Element | null = title; box !== null; box = box.parentElement) {
        const flow = getComputedStyle(box);
        if (!/hidden|clip|auto|scroll/.test(`${flow.overflowX} ${flow.overflowY}`)) continue;
        const left = box.getBoundingClientRect().left + box.clientLeft;
        lost = Math.max(lost, left - ink.left, ink.right - (left + box.clientWidth));
      }
    }
    return lost;
  });

// A running round's list titles, once shown (a special's banner takes the main one's place for
// 5 s).
async function titlesWhole(page: Page, what: string): Promise<void> {
  await expect(page.locator(TITLES).first()).toBeVisible({ timeout: 10_000 });
  expect(await titleClipped(page), `${what}: px of a list title clipped`).toBeLessThanOrEqual(0.5);
}

// The chat's messages whole inside its list, as the reader sees them.
const wholeLines = (page: Page): Promise<number> =>
  page.getByTestId('chat-messages').evaluate((list) => {
    const box = list.getBoundingClientRect();
    return [...list.querySelectorAll('li')].filter((li) => {
      const r = li.getBoundingClientRect();
      return r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
    }).length;
  });

// Sends a message; a new account waits 10 s between two (chat's slow mode), and a refused text
// stays in the field.
async function say(page: Page, text: string): Promise<void> {
  const input = page.getByTestId('chat-input');
  await expect(async () => {
    await input.fill(text);
    await input.press('Enter');
    await expect(page.getByTestId('chat-messages')).toContainText(text, { timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
}

// Three short messages in the low strip; at both root fonts two or more show whole.
async function lowStrip(page: Page): Promise<void> {
  for (const text of ['one', 'two', 'three']) await say(page, text);
  for (const font of [16, 32]) {
    await page.evaluate((px) => {
      document.documentElement.style.fontSize = `${String(px)}px`;
    }, font);
    await expect
      .poll(() => wholeLines(page), { message: `messages whole at ${String(font)} px` })
      .toBeGreaterThanOrEqual(2);
    await fits(page, `the chat at ${String(font)} px`);
  }
}

test.describe.configure({ mode: 'parallel' });
test.setTimeout(240_000);

test('journey 48: the lobby with an open match fits a desktop', async ({ browser }) => {
  const p: Person = await person(browser, 'player-1', TIGHT);
  const codes: string[] = [];
  try {
    // One open match in the list.
    const waiting = gameScreens(p, 'guess-the-number', codes).find((s) => s.name === 'waiting');
    await waiting?.open(p.page);
    const lobby = PLAYER_PAGES.find((s) => s.name === 'lobby');
    for (const size of SIZES) {
      await p.page.setViewportSize(size);
      await lobby?.open(p.page);
      await fits(p.page, `the lobby at ${String(size.width)} × ${String(size.height)}`);
    }
  } finally {
    await freshSession(p);
    for (const code of codes) await abortMatch(p, code);
    await closeAll([p]);
  }
});

for (const game of GAMES) {
  test(`journey 48: ${game}'s screens fit a desktop`, async ({ browser }) => {
    const p = await person(browser, 'host', TIGHT);
    const codes: string[] = [];
    try {
      const screens = gameScreens(p, game, codes).filter((s) => FITTING.has(s.name));
      for (const screen of screens) {
        await freshSession(p);
        for (const size of SIZES) {
          await p.page.setViewportSize(size);
          await screen.open(p.page);
          const at = `${screen.name} at ${String(size.width)} × ${String(size.height)}`;
          await fits(p.page, at);
          if (screen.name === 'round') await titlesWhole(p.page, at);
          // The chat is the platform's, the same in every game: looked at in one.
          if (game === CHAT_GAME && screen.name === 'round' && size === TIGHT)
            await lowStrip(p.page);
        }
      }
    } finally {
      await freshSession(p);
      for (const code of codes) await abortMatch(p, code);
      await closeAll([p]);
    }
  });
}
