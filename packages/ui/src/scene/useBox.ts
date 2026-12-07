/**
 * @file   packages/ui/src/scene/useBox.ts
 * @module ui/scene
 * @brief  An element's size, followed as the window changes.
 *
 * Responsibility: the shared table scene (DECISIONS O203). The seat ring measures the table's box (and,
 *                 for names beside their figures, the widest seated name, O207), the cheering row its
 *                 own width. Measured in the next frame after a change, so what a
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
  // A full-size figure's width in px (the ring's `.smg-probe`, which follows the window), the root font
  // size in px and the air beside a seated figure (`.smg-probe-air`, which follows the widest name
  // where names stand beside their figures); 0 before they are measured.
  readonly figPx: number;
  readonly root: number;
  readonly air: number;
  // The widest seated name's width in px (`.smg-seat-name`), for a scene whose names stand beside
  // their figures (O207); 0 where none is drawn.
  readonly nameW: number;
}

const widthOf = (el: HTMLElement, selector: string): number =>
  el.querySelector<HTMLElement>(selector)?.offsetWidth ?? 0;

const widestName = (el: HTMLElement): number =>
  Math.max(0, ...[...el.querySelectorAll<HTMLElement>('.smg-seat-name')].map((n) => n.scrollWidth));

// `again`: measured anew whenever it changes (the seated players), besides every resize.
export function useBox(again: unknown = null): {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly size: Size;
} {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({
    width: 500,
    height: 200,
    figPx: 0,
    root: 0,
    air: 0,
    nameW: 0,
  });
  useEffect(() => {
    const el = ref.current;
    if (el == null || typeof ResizeObserver === 'undefined') return;
    // The widest name only grows while the box keeps its size: the names shown follow the air the
    // widest one sets, so a narrower set of names must not widen the rim again (that bounced
    // between two seat counts, a "loop completed" error a frame).
    let widest = { width: 0, height: 0, nameW: 0 };
    let frame = 0;
    const measure = (): void => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      if (widest.width !== width || widest.height !== height) widest = { width, height, nameW: 0 };
      const nameW = Math.max(widest.nameW, widestName(el));
      // A new widest name changes the air beside a figure (`--smg-name-w`, ./seats.css) once it is
      // drawn: measured again two frames later (after the ring has drawn it) rather than observed,
      // which kept the fit's observer from delivering in the same frame.
      if (nameW !== widest.nameW) {
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(measure);
        });
      }
      widest.nameW = nameW;
      const figPx = widthOf(el, '.smg-probe');
      const air = widthOf(el, '.smg-probe-air');
      const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const next = { width, height, figPx, root, air, nameW: widest.nameW };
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
  }, [again]);
  return { ref, size };
}
