/**
 * @file   packages/ui/src/scene/useBox.ts
 * @module ui/scene
 * @brief  An element's width, followed as the window changes.
 *
 * Responsibility: the shared table scene (DECISIONS O203): the cheering row measures its own width (in
 *                 the scene's own sizes, so in a scaled picture it scales along, O211). Measured in the
 *                 next frame after a change, so what a caller changes in response is never read inside
 *                 the observer's own delivery ("loop completed with undelivered notifications").
 *                 Before the first measure (a test's layout has no size) the width is 500.
 * Depends on:     react
 * Used by:        ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

export function useBox(): {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly width: number;
} {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(500);
  useEffect(() => {
    const el = ref.current;
    if (el == null || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const measure = (): void => {
      if (el.offsetWidth > 0) setWidth(el.offsetWidth);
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
  return { ref, width };
}
