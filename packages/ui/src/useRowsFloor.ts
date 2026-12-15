/**
 * @file   packages/ui/src/useRowsFloor.ts
 * @module ui
 * @brief  A list's floor of whole rows: everything above its first rows and those rows, measured.
 *
 * Responsibility: put on a list's part (a ref callback), it measures where the part's `rows`th row ends
 *                 (the title, the gap and a table's head above the rows are in it, whatever number of
 *                 lines a row has), adds the part's own bottom padding and border and writes it on the
 *                 part as `--smg-rows-floor`, with the part's vertical padding and border, which it holds, as
 *                 `--smg-rows-frame`, and the same with the first row only as `--smg-rows-first` (the
 *                 floor of a screen fitted down to the kit's floor, `data-sk-fit-floor`, K185: the
 *                 list gives way to its first row under "More below"); the part's styles make it the least height and add the
 *                 kit's "More below" strip (./RoomPanel, O241). The viewer's pinned line (./useOwnPin)
 *                 counts as their own row's height below the floor's rows, shown or not (O247). Fewer rows
 *                 give the height of those there are; none removes the property. The rows are inside
 *                 the part's scroll box (`.sk-scroll-box`).
 *                 A floor that changes size is said by the event `smg-floor`, which bubbles: a screen's scale
 *                 is found with the floor as it was at the scale before, so the screen fits again with the
 *                 new one (./useFloorFits).
 *                 Measured again in the next frame after the part or the box's content changes size, or
 *                 a row comes or goes, so the observer never sees its own change in the same delivery.
 *                 Without ResizeObserver (a test's layout) nothing is set.
 *                 The kit measures its own result's placings this way (usePlacingsFloor) but does not
 *                 export it from `@seasonal/kit/react`.
 * Depends on:     react
 * Used by:        ./RoomPanel, ./useFloorFits
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useCallback, type RefCallback } from 'react';

// What counts as a row (as the kit's placings).
const ROWS = '[data-sk-row], li, tbody tr, [role="row"]';
// Said by a part whose floor changed (./useFloorFits).
export const FLOOR_EVENT = 'smg-floor';

interface Last {
  readonly row: HTMLElement;
  readonly box: Element;
}

// The `rows`th shown row of the part and the scroll box it is in; null without rows.
function lastRow(part: HTMLElement, rows: number): Last | null {
  const shown = [...part.querySelectorAll<HTMLElement>(ROWS)].filter(
    (row) => !row.parentElement?.closest(ROWS) && row.getClientRects().length > 0,
  );
  const row = shown[Math.min(rows, shown.length) - 1];
  const box = row?.closest('.sk-scroll-box');
  return row === undefined || box == null || !part.contains(box) ? null : { row, box };
}

// What the viewer's pinned line takes of the floor (./useOwnPin): the copy in the head is left out of
// the rows' place, and their own row's height counted where that row lies below the floor's rows. So
// the floor is the same whether the copy shows or not; one that counted the shown copy would show it
// and hide it in turn (O247).
function pinnedRoom(last: Last): number {
  const own = last.box.querySelector('[data-own-row]');
  const copy = last.box.querySelector('[data-own-pin]');
  if (own === null || copy === null) return 0;
  const row = own.getBoundingClientRect();
  const below = row.top >= last.row.getBoundingClientRect().bottom - 0.5;
  return (below ? row.height : 0) - copy.getBoundingClientRect().height;
}

// The part's height with only the rows up to `last` in its scroll box, and its frame: the part's own
// vertical padding and border, which that height holds.
function floorOf(part: HTMLElement, last: Last): { floor: number; frame: number } {
  const style = getComputedStyle(part);
  const px = (value: string): number => parseFloat(value) || 0;
  const head = px(style.paddingTop) + px(style.borderTopWidth);
  const foot = px(style.paddingBottom) + px(style.borderBottomWidth);
  const top = part.getBoundingClientRect().top;
  const rows = last.row.getBoundingClientRect().bottom + last.box.scrollTop - top;
  const floor = rows + pinnedRoom(last) + foot;
  return { floor: Math.ceil(floor), frame: head + foot };
}

// Watches the part and writes its floor until stopped.
function watchFloor(part: HTMLElement, rows: number): () => void {
  let frame = 0;
  let written = '';
  const seen = new WeakSet<Element>();
  // Writes the floor and the frame and, where the floor moved, says so.
  const write = (at: { floor: number; frame: number; first: number } | null): void => {
    const px = at?.floor ?? 0;
    // The first row's floor is never above the floor (a part with one row has the same).
    const first = at === null ? 0 : Math.min(at.first, px);
    for (const [name, value] of [
      ['--smg-rows-floor', px],
      ['--smg-rows-frame', at?.frame ?? 0],
      ['--smg-rows-first', first],
    ] as const) {
      if (value === 0) part.style.removeProperty(name);
      else part.style.setProperty(name, `${String(value)}px`);
    }
    // Every move counts, a pixel too: the screen's content grows by it (./useFloorFits caps the fits).
    const key = `${String(px)}/${String(first)}`;
    if (key === written) return;
    written = key;
    part.dispatchEvent(new CustomEvent(FLOOR_EVENT, { bubbles: true }));
  };
  const measure = (): void => {
    const last = lastRow(part, rows);
    // The content too: at its floor the part keeps its size while a new scale changes its rows.
    for (const child of last?.box.children ?? []) {
      if (seen.has(child)) continue;
      seen.add(child);
      size.observe(child);
    }
    const first = last === null ? null : lastRow(part, 1);
    write(
      last === null || first === null
        ? null
        : { ...floorOf(part, last), first: floorOf(part, first).floor },
    );
  };
  const again = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  const size = new ResizeObserver(again);
  const content = new MutationObserver(again);
  size.observe(part);
  content.observe(part, { childList: true, subtree: true, characterData: true });
  void document.fonts.ready.then(again);
  measure();
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    content.disconnect();
  };
}

export function useRowsFloor(rows: number): RefCallback<HTMLElement> {
  return useCallback(
    (part: HTMLElement | null) => {
      if (part == null || typeof ResizeObserver === 'undefined') return undefined;
      return watchFloor(part, rows);
    },
    [rows],
  );
}
