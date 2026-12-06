/**
 * @file   packages/ui/src/scene/useBox.ts
 * @module ui/scene
 * @brief  An element's size, followed as the window changes.
 *
 * Responsibility: the shared table scene (DECISIONS O203). The seat ring measures the table's box, the
 *                 cheering row its own width. Measured in the next frame after a change, so what a
 *                 caller changes in response is never read inside the observer's own delivery ("loop
 *                 completed with undelivered notifications"). Before the first measure (a test's layout
 *                 has no size) the size is a 5:2 box.
 * Depends on:     react
 * Used by:        ./SeatRing, ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

import { SEAT_PX } from './ringMath.js';

export interface Size {
  readonly width: number;
  readonly height: number;
  // A seat's footprint along a rim in px: a figure's width as the window's height sets it (the ring's
  // `.smg-probe`) and some air, else the default.
  readonly seatPx: number;
}

export function useBox(): { readonly ref: RefObject<HTMLDivElement | null>; readonly size: Size } {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 500, height: 200, seatPx: SEAT_PX });
  useEffect(() => {
    const el = ref.current;
    if (el == null || typeof ResizeObserver === 'undefined') return;
    const measure = (): void => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      // A figure's width (the ring's probe, `--smg-fig-size`, which follows the window) and some air.
      const probe = el.querySelector<HTMLElement>('.smg-probe')?.offsetWidth ?? 0;
      const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const seatPx = probe > 0 && root > 0 ? probe + 0.6 * root : SEAT_PX;
      setSize((s) =>
        s.width === width && s.height === height && s.seatPx === seatPx
          ? s
          : { width, height, seatPx },
      );
    };
    measure();
    let frame = 0;
    const watch = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    watch.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, []);
  return { ref, size };
}
