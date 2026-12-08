/**
 * @file   apps/web/src/round/useComposition.ts
 * @module web/round
 * @brief  A desktop round scene as one composition, shrunk as a whole where its frame is smaller (O211).
 *
 * Responsibility: a game marks its desktop scene's picture with `data-composition` and gives its
 *                 size at the reference window, 1280 × 720, in rem (`--composition-width` and
 *                 `--composition-height`, unitless). Its parent is the frame the picture fills.
 *                 The page is already the reference picture scaled to the window (@smg/ui
 *                 screenScale, N1), so the frame is the reference's size or larger and the picture
 *                 keeps its scale 1; only where the frame is smaller (a scene game's open panel
 *                 beside it, O48) the picture shrinks as a whole to fit, never below the kit's
 *                 scale floor of 0.6, and never grows. The scale is set as `--fit` and
 *                 `data-sk-fit-scale` on it, as the kit's fit does (./composition.css turns it
 *                 into the picture's size and its unit `--u`). The frame centres the picture; what
 *                 is left round it is empty ground. It returns the scale and the ground beside and
 *                 above the picture, for a part the platform draws over the scene's edge (the
 *                 split layout's info column, ./roundSplit.css), which scales with it. Followed on
 *                 the frame's resize, a new root font (the kit's `sk-root-font`) and a picture that
 *                 comes or goes (a game's scene drawn later through a portal, or switched).
 * Depends on:     react
 * Used by:        ./RoundBody, ./composition.test
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02e-game-mind-games.md §11
 */
import { useLayoutEffect, useState } from 'react';

export interface Composition {
  readonly scale: number;
  // The empty ground left of the picture and above it, in px of the frame, and the picture's height.
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

// The kit's scale floor (@seasonal/kit src/fit.ts `FLOORS.scale`, the owner's 0.6 of 2026-11-28; the
// kit does not export it): below it the picture keeps this scale and its frame scrolls.
export const SCALE_FLOOR = 0.6;

const px = (value: string): number => Number.parseFloat(value) || 0;

// The scale that fits a picture `w` × `h` into a frame `fw` × `fh`, in thousandths: at most 1, never
// below the floor.
export function scaleFor(w: number, h: number, fw: number, fh: number): number {
  if (w <= 0 || h <= 0 || fw <= 0 || fh <= 0) return 1;
  const fit = Math.floor(Math.min(fw / w, fh / h) * 1000) / 1000;
  return Math.max(SCALE_FLOOR, Math.min(1, fit));
}

// The picture measured and scaled now; null where the stage holds none.
function settle(stage: HTMLElement): Composition | null {
  const picture = stage.querySelector<HTMLElement>('[data-composition]');
  const frame = picture?.parentElement;
  if (picture == null || frame == null) return null;
  const rem = px(getComputedStyle(document.documentElement).fontSize) || 16;
  const own = getComputedStyle(picture);
  const w = px(own.getPropertyValue('--composition-width')) * rem;
  const h = px(own.getPropertyValue('--composition-height')) * rem;
  const box = getComputedStyle(frame);
  const fw = frame.clientWidth - px(box.paddingLeft) - px(box.paddingRight);
  const fh = frame.clientHeight - px(box.paddingTop) - px(box.paddingBottom);
  const scale = scaleFor(w, h, fw, fh);
  // Written only when it changes, so a measure with the same result restyles nothing.
  if (picture.dataset['skFitScale'] !== String(scale)) {
    picture.style.setProperty('--fit', String(scale));
    picture.dataset['skFitScale'] = String(scale);
  }
  return {
    scale,
    x: px(box.paddingLeft) + Math.max(0, (fw - w * scale) / 2),
    y: px(box.paddingTop) + Math.max(0, (fh - h * scale) / 2),
    height: h * scale,
  };
}

const same = (a: Composition | null, b: Composition | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.scale === b.scale &&
    a.x === b.x &&
    a.y === b.y &&
    a.height === b.height);

// The stage's picture scaled (`on`: a desktop view); null on a phone or before there is one.
export function useComposition(stage: HTMLElement | null, on: boolean): Composition | null {
  const [state, setState] = useState<Composition | null>(null);
  // Before the first paint, as the kit's fit, so the picture never shows unscaled.
  useLayoutEffect(() => {
    if (stage === null || !on) {
      setState(null);
      return undefined;
    }
    const now = (): void => {
      const next = settle(stage);
      setState((was) => (same(was, next) ? was : next));
    };
    let frame = 0;
    // A resize in the next frame, never inside the observer's own delivery: the scale changes the
    // picture's size, never the frame's, so nothing loops.
    const again = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(now);
    };
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again);
    sizes?.observe(stage);
    // The picture's frame, once there; a picture drawn later or switched is found again (before
    // its paint: a mutation's delivery comes first). Changes inside the picture (its flights, its
    // seats) leave it as it is.
    let picture: Element | null = null;
    const watchFrame = (): void => {
      const found = stage.querySelector('[data-composition]');
      if (found === picture) return;
      picture = found;
      if (found?.parentElement != null) sizes?.observe(found.parentElement);
      now();
    };
    const parts = typeof MutationObserver === 'undefined' ? null : new MutationObserver(watchFrame);
    parts?.observe(stage, { childList: true, subtree: true });
    watchFrame();
    now();
    document.addEventListener('sk-root-font', again);
    return () => {
      cancelAnimationFrame(frame);
      sizes?.disconnect();
      parts?.disconnect();
      document.removeEventListener('sk-root-font', again);
    };
  }, [stage, on]);
  return state;
}
