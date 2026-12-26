/**
 * @file   e2e/focusPanels.ts
 * @module e2e
 * @brief  The focus journeys' panels and docked chat (./focus.spec): opened, checked, closed.
 *
 * Responsibility: `panel` opens a panel from the round's bar, checks the game stays playable
 *                 while it is open (the action button visible and enabled or waiting, the panel
 *                 over no part of the game on a desktop and not over the input row on a phone,
 *                 O48, no page scroll), then closes it with Escape (the focus back on its button)
 *                 and with Close; `dockedChat` checks each game's chat docked under the round
 *                 (O109, O271): on a desktop the dock with its field, on a phone the one-line bar whose
 *                 sheet opens above it.
 * Depends on:     @playwright/test, ./guessGames, ./play
 * Used by:        ./focus.spec
 * Spec:           docs/spec/09-testing-strategy.md §4 (journeys 24–27); docs/spec/02-game-guess-the-number.md §12, §12.1
 */
import { expect, type Locator, type Page } from '@playwright/test';

import { WIDE } from './guessGames.js';
import { fitsScreen } from './play.js';

type Size = typeof WIDE;

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// While a panel is open the game stays playable (O48): the action button visible and enabled
// or waiting ("Wait 6 s"); on a desktop the panel overlaps no part of the game, on a phone it
// ends above the input row.
async function stillPlayable(page: Page, dialog: Box, size: Size): Promise<void> {
  const action = page.getByTestId('guess-button').or(page.getByTestId('cut-button'));
  await expect(action).toBeVisible();
  // Disabled only while waiting, or until the input is complete (Safecracker's whole code,
  // Bomb Defusal's chosen wires): then it is still named by its own word (Cut's scissors are for
  // the eye only, 02c §11.1).
  if (!(await action.isEnabled()))
    await expect(action).toHaveAccessibleName(/^(Wait \d+ s|Try code|Cut)$/);
  // The parts of the round (T141): which ones there are depends on the game and the layout.
  const parts = ['.round-stage', '.round-column', '.round-main', '.round-line', '.round-input'];
  for (const part of parts) {
    // Count first: a bounding box would wait for a part this layout does not have.
    const found = page.locator(part);
    if ((await found.count()) === 0) continue;
    const box = await found.first().boundingBox();
    if (box === null) continue;
    if (size === WIDE) expect(overlap(dialog, box), `the panel over ${part}`).toBe(false);
    else if (part === '.round-input') {
      // Above the dock, or in a scene game below it, over the ranking only (O208).
      const clear = { ...box, y: box.y + 1, height: Math.max(0, box.height - 2) };
      expect(overlap(dialog, clear), 'the sheet over the dock').toBe(false);
    }
  }
  await fitsScreen(page);
}

// The top and the bottom edge of what a locator shows (0 for nothing).
async function edges(target: Locator): Promise<{ top: number; bottom: number }> {
  const box = (await target.boundingBox()) ?? { y: 0, height: 0 };
  return { top: box.y, bottom: box.y + box.height };
}

// On a phone the docked chat's one-line bar, no field in it, opens the chat with its field as a
// sheet above the bar; Escape (focus back on the bar), then Close.
async function chatSheet(page: Page, barTop: number): Promise<void> {
  const bar = page.getByTestId('chat-bar');
  await expect(
    page.getByTestId('chat-dock').locator('.sk-chat-dock-row > .chat-writer'),
  ).toHaveCount(0);
  const sheet = page.getByRole('dialog', { name: 'Chat' });
  await bar.click();
  await expect(sheet.getByRole('textbox')).toBeVisible();
  expect((await edges(sheet)).bottom, 'the sheet above the bar').toBeLessThanOrEqual(barTop + 1);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(bar).toBeFocused();
  await bar.click();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();
}

// A game's chat, docked under the round (O109, O271): no Chat button; on a desktop the dock
// with its field under the round view; on a phone the bar under the input row, nothing behind
// it (`chatSheet` below).
export async function dockedChat(page: Page, size: Size): Promise<void> {
  await expect(page.getByTestId('focus-chat')).toHaveCount(0);
  const dock = page.getByTestId('chat-dock');
  await expect(dock).toBeVisible();
  const top = (await edges(dock)).top;
  const wide = size === WIDE;
  const above = wide ? page.getByTestId('round-view') : page.locator('.round-input');
  expect((await edges(above)).bottom, 'the chat under the round').toBeLessThanOrEqual(top + 1);
  if (!wide) return chatSheet(page, top);
  await expect(page.getByTestId('chat-bar')).toHaveCount(0);
  await expect(dock.getByRole('textbox')).toBeVisible();
}

// A panel from the bar: open (the game still playable), Escape (focus back), open, Close.
export async function panel(page: Page, button: string, name: string, size: Size): Promise<void> {
  const opener = page.getByTestId(button);
  const dialog = page.getByRole('dialog', { name });
  await opener.click();
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  if (box !== null) await stillPlayable(page, box, size);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
}
