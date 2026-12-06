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

export interface Size {
  readonly width: number;
  readonly height: number;
  // A full-size figure's width in px (the ring's `.smg-probe`, which follows the window) and the root font
  // size in px; 0 before they are measured.
  readonly figPx: number;
  readonly root: number;
}

export function useBox(): { readonly ref: RefObject<HTMLDivElement | null>; readonly size: Size } {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 500, height: 200, figPx: 0, root: 0 });
  useEffect(() => {
    const el = ref.current;
    if (el == null || typeof ResizeObserver === 'undefined') return;
    const measure = (): void => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const figPx = el.querySelector<HTMLElement>('.smg-probe')?.offsetWidth ?? 0;
      const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      setSize((s) =>
        s.width === width && s.height === height && s.figPx === figPx && s.root === root
          ? s
          : { width, height, figPx, root },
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
