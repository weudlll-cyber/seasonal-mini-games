/**
 * @file   e2e/review/measure.ts
 * @module e2e
 * @brief  What the review run reads off a screen next to its picture: its fit scale and the docked chat strip.
 *
 * Responsibility: one `measureOf(page)` per shot, so a picture and its numbers come from the same moment of the same
 *                 page (HOW-TO-CHECK §10). The scale is the kit's `data-sk-fit-scale` on the result's fitted root
 *                 (`section[data-testid="result"]`, Mind Games' `mind-result`), or on the first fitted root of a
 *                 screen with no result (the round); `fits` lists every fitted root; the strip is the height in CSS px
 *                 (`getBoundingClientRect().height`) of the page's chat dock (`[data-testid="chat-dock"]`) and of each
 *                 frame the page embeds, with its title, so the strip's own element is named in the numbers, next to
 *                 the kit's tokens `--sk-dock-strip-height` and `--sk-dock-need` as the page has them.
 *                 `sideways` lists every box that scrolls sideways with more width inside than it shows.
 * Depends on:     @playwright/test (types)
 * Used by:        ../review.spec
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import type { Page } from '@playwright/test';

interface Frame {
  readonly selector: string;
  readonly height: number;
}

interface Fit {
  readonly selector: string;
  readonly scale: string;
}

export interface Measure {
  // The screen's own fit scale: the result's root where there is one, else the first fitted root on the page.
  readonly scale: string | null;
  // Every fitted root on the page (an element with the kit's `data-sk-fit-scale`), named by its test id or tag.
  readonly fits: readonly Fit[];
  readonly token: string;
  // The game page's own chat dock (`[data-testid="chat-dock"]`) and the room the kit keeps for it (`--sk-dock-need`).
  readonly dock: number | null;
  readonly need: string;
  readonly frames: readonly Frame[];
  // Every box that scrolls sideways (`overflow-x` auto or scroll) with more width inside than it shows: a column cut at its edge.
  readonly sideways: readonly Sideways[];
}

interface Sideways {
  readonly selector: string;
  readonly scrollWidth: number;
  readonly clientWidth: number;
}

export function measureOf(page: Page): Promise<Measure> {
  return page.evaluate(() => {
    const fits = [...document.querySelectorAll('[data-sk-fit-scale]')].map((e) => {
      const id = e.getAttribute('data-testid');
      return {
        selector: id === null ? e.tagName.toLowerCase() : `[data-testid="${id}"]`,
        scale: e.getAttribute('data-sk-fit-scale') ?? '',
      };
    });
    const result = document.querySelector('[data-testid="result"], [data-testid="mind-result"]');
    const frames = [...document.querySelectorAll('iframe')].map((f) => ({
      selector: `iframe${f.title === '' ? '' : `[title="${f.title}"]`}${f.name === '' ? '' : `[name="${f.name}"]`}`,
      height: f.getBoundingClientRect().height,
    }));
    const style = getComputedStyle(document.documentElement);
    const dock = document.querySelector('[data-testid="chat-dock"]');
    const sideways = [...document.querySelectorAll('*')]
      .filter(
        (e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth,
      )
      .map((e) => {
        const id = e.getAttribute('data-testid');
        const inside = e.querySelector('[data-testid]')?.getAttribute('data-testid');
        return {
          selector: `${e.tagName.toLowerCase()}${id === null ? '' : `[data-testid="${id}"]`}${inside ? ` > [data-testid="${inside}"]` : ''}`,
          scrollWidth: e.scrollWidth,
          clientWidth: e.clientWidth,
        };
      });
    return {
      sideways,
      scale: result?.getAttribute('data-sk-fit-scale') ?? fits[0]?.scale ?? null,
      fits,
      token: style.getPropertyValue('--sk-dock-strip-height').trim(),
      dock: dock === null ? null : dock.getBoundingClientRect().height,
      need: style.getPropertyValue('--sk-dock-need').trim(),
      frames,
    };
  });
}
