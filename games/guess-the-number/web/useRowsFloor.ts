/**
 * @file   games/guess-the-number/web/useRowsFloor.ts
 * @module games/guess-the-number/web
 * @brief  A list section's floor of whole rows: its title and its first rows, measured.
 *
 * Responsibility: 02 §12.1 (O209, E1). "Just in" gives its rows to the stage down to two whole
 *                 rows; a row is one line or two (with its comment), so the floor is measured, not
 *                 guessed: the section's own parts (the title, the gap, the padding) and its list's
 *                 first rows go to the section's `--gtn-rows-floor`, its least height in
 *                 ./studio.css. Measured again in the next frame after the section's or the list's
 *                 size changes (a new row, the object's fit), so the observer never sees its own
 *                 change in the same delivery. Without ResizeObserver (a test's layout) nothing is set.
 *                 Measured in the page's own pixels: the window's are divided by the page zoom.
 * Depends on:     react
 * Used by:        ./JustIn
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import { useCallback, type RefCallback } from 'react';

// The section's height with only the list's first `rows` rows in its box; null without rows.
function floorOf(section: HTMLElement, rows: number): number | null {
  const list = section.querySelector('ol');
  const box = list?.parentElement;
  const first = list?.firstElementChild;
  const last = list?.children[Math.min(rows, list.children.length) - 1];
  if (box == null || first == null || last == null) return null;
  const height = section.getBoundingClientRect().height;
  const own = height - box.getBoundingClientRect().height;
  // The window's pixels in the page's own: the page zoom (@smg/ui screenScale) scales the rects.
  const zoom = section.offsetHeight > 0 ? height / section.offsetHeight : 1;
  return (own + last.getBoundingClientRect().bottom - first.getBoundingClientRect().top) / zoom;
}

export function useRowsFloor(rows: number): RefCallback<HTMLElement> {
  return useCallback(
    (section: HTMLElement | null) => {
      if (section == null || typeof ResizeObserver === 'undefined') return undefined;
      let frame = 0;
      let list: Element | null = null;
      // Called only once `watch` below exists.
      const measure = (): void => {
        // The list too: at its floor the section keeps its size while a new row changes the list.
        const now = section.querySelector('ol');
        if (now !== list) {
          if (list !== null) watch.unobserve(list);
          if (now !== null) watch.observe(now);
          list = now;
        }
        const px = floorOf(section, rows);
        if (px === null) section.style.removeProperty('--gtn-rows-floor');
        else section.style.setProperty('--gtn-rows-floor', `${String(Math.ceil(px))}px`);
      };
      const watch = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
      });
      watch.observe(section);
      measure();
      return () => {
        cancelAnimationFrame(frame);
        watch.disconnect();
      };
    },
    [rows],
  );
}
