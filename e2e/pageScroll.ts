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
  const { width, inner, wide, seen } = await page.evaluate(() => {
    const client = document.documentElement.clientWidth;
    // The elements that reach past the window (page coordinates), widest first: what a failure names.
    const reaching = [...document.querySelectorAll('body *')]
      .map((el) => ({ el, right: el.getBoundingClientRect().right + scrollX }))
      .filter(({ right }) => right > client + 0.5)
      .sort((a, b) => b.right - a.right)
      .slice(0, 6)
      .map(
        ({ el, right }) =>
          `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''} right ${String(Math.round(right))}`,
      );
    // The window as the page sees it, read only: the kit's view mark, the window, the layout and the visual viewport.
    const seen = [
      `view ${document.documentElement.getAttribute('data-sk-view') ?? 'none'}`,
      `innerWidth ${String(innerWidth)}`,
      `client ${String(client)}`,
      `visual ${String(Math.round(window.visualViewport?.width ?? 0))}`,
    ].join(', ');
    return {
      width: document.scrollingElement?.scrollWidth ?? 0,
      inner: client,
      wide: reaching,
      seen,
    };
  });
  expect(
    width,
    `${where} does not scroll sideways (${seen}; wide: ${wide.join('; ')})`,
  ).toBeLessThanOrEqual(inner);
}
