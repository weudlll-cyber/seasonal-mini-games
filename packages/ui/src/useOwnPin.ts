/**
 * @file   packages/ui/src/useOwnPin.ts
 * @module ui
 * @brief  The viewer's pinned row: shown at a scrolling box's top edge only while their own row is not in sight.
 *
 * Responsibility: round 20 (kit v0.60.5 finding 2). A list box that holds the viewer's row marks it `data-own-row`,
 *                 the pinned head `data-pin="top"` and the head's copy of the row `data-own-pin` (hidden unless the
 *                 styles show it). This hook sets `data-own-seen` on the box: "true" while the row lies whole in the
 *                 rows' area (below the head, above the box's foot), "false" while it does not (scrolled above, or
 *                 below the foot). The styles show the copy when it is "false", so the row is pinned once, above
 *                 the rows where it covers none, and never a second time where it is in sight anyway (round 15,
 *                 rule b). The row's place is read as it would be without the copy (the copy's own height taken
 *                 off), so showing it moves nothing that decides it. It writes one attribute, never a size.
 * Used by:        ./RoomPanel, ../../../games/mind-games/web/Standings
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { type RefObject, useEffect } from 'react';

// Whether the viewer's row lies whole in the rows' area, or null where the box holds none.
function seenIn(box: HTMLElement): boolean | null {
  const own = box.querySelector<HTMLElement>('[data-own-row]');
  const pin = box.querySelector<HTMLElement>('[data-own-pin]');
  const head = box.querySelector<HTMLElement>('[data-pin="top"]');
  if (own === null || pin === null || head === null) return null;
  const b = box.getBoundingClientRect();
  const scale = box.offsetHeight > 0 ? b.height / box.offsetHeight : 1;
  const strip = parseFloat(getComputedStyle(box).borderBottomWidth);
  const foot = b.bottom - (Number.isNaN(strip) ? 0 : strip * scale);
  const row = own.getBoundingClientRect();
  // Below the head (the copy included while it shows), and, with the rows as low as they lie without the
  // copy (its height taken off), above the foot: the same answer whether the copy shows or not.
  const copy = pin.getBoundingClientRect().height;
  return row.top >= head.getBoundingClientRect().bottom - 0.5 && row.bottom - copy <= foot + 0.5;
}

export function useOwnPin(body: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const box = body.current;
    if (box === null) return undefined;
    let frame = 0;
    const update = (): void => {
      frame = 0;
      const seen = seenIn(box);
      if (seen === null) delete box.dataset.ownSeen;
      else if (box.dataset.ownSeen !== String(seen)) box.dataset.ownSeen = String(seen);
    };
    // One pass per frame, whatever called for it: a scroll, a new size, new rows.
    const soon = (): void => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    soon();
    box.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    const rows = new MutationObserver(soon);
    rows.observe(box, { childList: true, subtree: true, characterData: true });
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
    size?.observe(box);
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      box.removeEventListener('scroll', soon);
      window.removeEventListener('resize', soon);
      rows.disconnect();
      size?.disconnect();
    };
  }, [body]);
}
