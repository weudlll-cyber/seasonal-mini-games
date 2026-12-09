/**
 * @file   packages/ui/src/scene/useBox.ts
 * @module ui/scene
 * @brief  An element's size, followed as the window changes.
 *
 * Responsibility: the shared table scene (DECISIONS O203). The seat ring measures the table's box and
 *                 its figure and air probes (all in the scene's own sizes, so in a scaled picture they
 *                 scale together, O211), the cheering row its own width. Measured in the next frame
 *                 after a change, so what a caller changes in response is never read inside the
 *                 observer's own delivery ("loop completed with undelivered notifications"). Before
 *                 the first measure (a test's layout has no size) the size is a 5:2 box.
 * Depends on:     react
 * Used by:        ./SeatRing, ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

export interface Size {
  readonly width: number;
  readonly height: number;
  // A full-size figure's width in px (the ring's `.smg-probe`) and the air beside a seated figure
  // (`.smg-probe-air`); 0 before they are measured or where there are none.
  readonly figPx: number;
  readonly air: number;
  // The least distance between two seats on a straight side where their names do not touch
  // (`.smg-probe-line`), in px; 0 before it is measured.
  readonly line: number;
}

const widthOf = (el: HTMLElement, selector: string): number =>
  el.querySelector<HTMLElement>(selector)?.offsetWidth ?? 0;

export function useBox(): {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly size: Size;
} {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 500, height: 200, figPx: 0, air: 0, line: 0 });
  useEffect(() => {
    const el = ref.current;
    if (el == null || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const measure = (): void => {
      // In the page's px, as the figures' sizes (a zoomed page, ../screenScale).
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      if (width <= 0 || height <= 0) return;
      const next = {
        width,
        height,
        figPx: widthOf(el, '.smg-probe'),
        air: widthOf(el, '.smg-probe-air'),
        line: widthOf(el, '.smg-probe-line'),
      };
      setSize((s) =>
        (Object.keys(next) as (keyof Size)[]).every((k) => s[k] === next[k]) ? s : next,
      );
    };
    measure();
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
