/**
 * @file   e2e/pageScroll.ts
 * @module e2e
 * @brief  The check every normal page that scrolls shares: it never scrolls sideways (step B).
 *
 * Responsibility: `noSideways` reads the page's scroll width against the window's; the running round is the one
 *                 screen that is held to one screen height instead (`fitsScreen` in ./play).
 * Depends on:     @playwright/test
 * Spec:           docs/spec/09-testing-strategy.md §4
 */
import { expect, type Page } from '@playwright/test';

export async function noSideways(page: Page, where = 'the page'): Promise<void> {
  const [width, inner] = await page.evaluate(() => [
    document.scrollingElement?.scrollWidth ?? 0,
    document.documentElement.clientWidth,
  ]);
  expect(width, `${where} does not scroll sideways`).toBeLessThanOrEqual(inner);
}
