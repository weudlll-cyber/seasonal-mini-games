/**
 * @file   e2e/review/measure.ts
 * @module e2e
 * @brief  What the review run reads off a screen next to its picture: the result's fit scale and the docked chat strip.
 *
 * Responsibility: one `measureOf(page)` per shot, so a picture and its numbers come from the same moment of the same
 *                 page (HOW-TO-CHECK §10). The scale is the kit's `data-sk-fit-scale` on the result's fitted root
 *                 (`section[data-testid="result"]`, Mind Games' `mind-result`); the strip is the height in CSS px
 *                 (`getBoundingClientRect().height`) of the page's chat dock (`[data-testid="chat-dock"]`) and of each
 *                 frame the page embeds, with its title, so the strip's own element is named in the numbers, next to
 *                 the kit's tokens `--sk-dock-strip-height` and `--sk-dock-need` as the page has them.
 * Depends on:     @playwright/test (types)
 * Used by:        ../review.spec
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import type { Page } from '@playwright/test';

export interface Frame {
  readonly selector: string;
  readonly height: number;
}

export interface Measure {
  readonly scale: string | null;
  readonly token: string;
  // The game page's own chat dock (`[data-testid="chat-dock"]`) and the room the kit keeps for it (`--sk-dock-need`).
  readonly dock: number | null;
  readonly need: string;
  readonly frames: readonly Frame[];
}

export function measureOf(page: Page): Promise<Measure> {
  return page.evaluate(() => {
    const fitted = document.querySelector('[data-testid="result"], [data-testid="mind-result"]');
    const frames = [...document.querySelectorAll('iframe')].map((f) => ({
      selector: `iframe${f.title === '' ? '' : `[title="${f.title}"]`}${f.name === '' ? '' : `[name="${f.name}"]`}`,
      height: f.getBoundingClientRect().height,
    }));
    const style = getComputedStyle(document.documentElement);
    const dock = document.querySelector('[data-testid="chat-dock"]');
    return {
      scale: fitted?.getAttribute('data-sk-fit-scale') ?? null,
      token: style.getPropertyValue('--sk-dock-strip-height').trim(),
      dock: dock === null ? null : dock.getBoundingClientRect().height,
      need: style.getPropertyValue('--sk-dock-need').trim(),
      frames,
    };
  });
}
