/**
 * @file   games/seasonal-target/web/measure.ts
 * @module games/seasonal-target/web
 * @brief  React hooks: how large a grid's tiles are drawn, whether the screen is a phone's, and
 *         whether it may move.
 *
 * Responsibility: `useTileSize` measures a grid wherever it is drawn (the room's board, the
 *                 result's box) with a ResizeObserver and turns its content
 *                 width into one tile's width, so a tile under `NUMBER_MIN_PX` leaves its number
 *                 out (the tooltip and the loupe still give it, O51) and a phone knows when to
 *                 open the loupe (02d §11); `useCompact` follows the phone media query (narrow
 *                 viewport under 900 px or a coarse pointer); `useMotion` whether the screen asks
 *                 for no reduced motion (the room's dart and pops, O208). All are guarded for
 *                 environments without the API (jsdom in tests): the size is then unknown (null),
 *                 the screen not compact and still, so every tile shows its number and a tap
 *                 selects directly.
 * Depends on:     react
 * Used by:        ./TargetInput, ./PlayerPanel, ./SpectatorPanel, ./ResultPanel, ./BoardFx
 * Spec:           docs/spec/02d-game-seasonal-target.md §6, §11, §11.1
 */
import { useEffect, useState } from 'react';

// The smallest tile, in CSS pixels, whose number is still drawn (O51): below it a tile shows
// its colour and marks only.
export const NUMBER_MIN_PX = 20;
// The smallest tile a finger hits reliably (the platform's hit target).
export const TOUCH_PX = 44;
// The gap between two tiles, as `.st-grid` in ./tiles.css.
const GAP_PX = 2;

const COMPACT = '(max-width: 899px), (pointer: coarse)';
const MOTION = '(prefers-reduced-motion: no-preference)';

interface TileSize {
  // A callback ref: the grid may mount later, or move into the stage through a portal.
  readonly ref: (el: HTMLDivElement | null) => void;
  // One tile's width in CSS pixels, or null while unmeasured.
  readonly px: number | null;
}

// One tile of `columns` in a grid whose content box (inside its padding) is `width` wide.
const tileWidth = (width: number, columns: number): number =>
  (width - (columns - 1) * GAP_PX) / columns;

export function useTileSize(columns: number): TileSize {
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  const [px, setPx] = useState<number | null>(null);
  useEffect(() => {
    if (grid === null || typeof ResizeObserver === 'undefined') return undefined;
    let frame = 0;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      // Written in the next frame, never inside the observer's own delivery (the kit's rule since
      // v0.60.4: a size written there is a "ResizeObserver loop" notice).
      cancelAnimationFrame(frame);
      if (width > 0) {
        frame = requestAnimationFrame(() => {
          setPx(tileWidth(width, columns));
        });
      }
    });
    observer.observe(grid);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [grid, columns]);
  return { ref: setGrid, px };
}

// Whether numbers fit on the tiles: unknown sizes count as readable.
export const readable = (px: number | null): boolean => px === null || px >= NUMBER_MIN_PX;

const mediaQuery = (media: string): MediaQueryList | null =>
  typeof window.matchMedia === 'function' ? window.matchMedia(media) : null;

// Whether a media query matches now, followed as it changes; false without the API.
function useMedia(media: string): boolean {
  const [matches, setMatches] = useState(() => mediaQuery(media)?.matches ?? false);
  useEffect(() => {
    const query = mediaQuery(media);
    if (query === null) return undefined;
    const change = (e: MediaQueryListEvent): void => {
      setMatches(e.matches);
    };
    query.addEventListener('change', change);
    return () => {
      query.removeEventListener('change', change);
    };
  }, [media]);
  return matches;
}

export const useCompact = (): boolean => useMedia(COMPACT);

// Whether the room may move (O208): only where the screen asks for no reduced motion, so a
// reduced-motion screen, and one without the API, is a still frame.
export const useMotion = (): boolean => useMedia(MOTION);
