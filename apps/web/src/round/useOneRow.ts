/**
 * @file   apps/web/src/round/useOneRow.ts
 * @module web/round
 * @brief  A list box that shows at least one whole row, or nothing (O249 b).
 *
 * Responsibility: the kit's whole rows cut a box's foot to the last whole row and cut nothing where
 *                 not one fits (their stop point). There this marks the box's room `data-room="none"`,
 *                 and ./roundLog.css does not show it: the whole list stays behind "Log (N)". The
 *                 mark hides without changing any size, so it cannot call itself again.
 * Depends on:     react
 * Used by:        ./RoundLog
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { useCallback, useRef } from 'react';

// Whether the box's view holds its first row: the view is what the box shows above its strip.
function mark(room: HTMLElement): void {
  const box = room.firstElementChild;
  const row = box?.querySelector('li');
  if (!(box instanceof HTMLElement) || !row) return;
  if (row.offsetHeight > box.clientHeight + 1) room.dataset['room'] = 'none';
  else delete room.dataset['room'];
}

// The ref of the room around the list's box.
export function useOneRow(): (room: HTMLElement | null) => void {
  const stop = useRef<(() => void) | null>(null);
  return useCallback((room: HTMLElement | null) => {
    stop.current?.();
    stop.current = null;
    const box = room?.firstElementChild;
    if (!room || !box || typeof ResizeObserver === 'undefined') return;
    const run = (): void => {
      mark(room);
    };
    const size = new ResizeObserver(run);
    size.observe(box);
    const rows = new MutationObserver(run);
    rows.observe(box, { childList: true, subtree: true, characterData: true });
    stop.current = () => {
      size.disconnect();
      rows.disconnect();
    };
  }, []);
}
