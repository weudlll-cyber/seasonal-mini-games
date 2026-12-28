/**
 * @file   apps/web/src/round/useComposition.ts
 * @module web/round
 * @brief  Where a desktop round scene's picture stands in its frame, for a part drawn over its edge (O211).
 *
 * Responsibility: a game marks its desktop scene's picture with `data-composition` (and draws
 *                 @smg/ui's PictureBox in it, the fit's fixed part) and gives its size at the design
 *                 size, 1280 × 720, in rem (`--composition-width` and `--composition-height`,
 *                 unitless). Its parent is the frame
 *                 the picture fills, a fitted root of the kit (`useFitScale`, `self`): the kit finds the
 *                 scale and writes it as `--fit` and `data-sk-fit-scale` on the frame (O221; there is no
 *                 scale of our own here). This hook only reads it, with the ground left beside and above
 *                 the picture and the picture's height, for a part the platform draws over the scene's
 *                 edge (the split layout's info column, ./roundSplit.css), which scales with it.
 *                 Followed on the frame's and the picture's resize (the kit's new scale changes the
 *                 picture's size), a new root font (the kit's `ROOT_FONT_EVENT`) and a picture that comes
 *                 or goes (a game's scene drawn later through a portal, or switched).
 * Depends on:     react, @seasonal/kit (ROOT_FONT_EVENT)
 * Used by:        ./RoundBody
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02e-game-mind-games.md §11
 */
import { ROOT_FONT_EVENT } from '@seasonal/kit';
import { useLayoutEffect, useState } from 'react';

export interface Composition {
  // The kit's scale on the frame (1 where the kit has not set one yet).
  readonly scale: number;
  // The empty ground left of the picture and above it, in px of the frame, and the picture's height.
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

const px = (value: string): number => Number.parseFloat(value) || 0;

// The picture and its frame as they stand now; null where the stage holds none.
function settle(stage: HTMLElement): Composition | null {
  const picture = stage.querySelector<HTMLElement>('[data-composition]');
  const frame = picture?.parentElement;
  if (picture == null || frame == null) return null;
  const rem = px(getComputedStyle(document.documentElement).fontSize) || 16;
  const own = getComputedStyle(picture);
  const scale = Number.parseFloat(frame.dataset['skFitScale'] ?? '') || 1;
  const w = px(own.getPropertyValue('--composition-width')) * rem * scale;
  const h = px(own.getPropertyValue('--composition-height')) * rem * scale;
  const box = getComputedStyle(frame);
  const fw = frame.clientWidth - px(box.paddingLeft) - px(box.paddingRight);
  const fh = frame.clientHeight - px(box.paddingTop) - px(box.paddingBottom);
  return {
    scale,
    x: px(box.paddingLeft) + Math.max(0, (fw - w) / 2),
    y: px(box.paddingTop) + Math.max(0, (fh - h) / 2),
    height: h,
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

// The stage's picture placed (`on`: a desktop view); null on a phone or before there is one.
export function useComposition(stage: HTMLElement | null, on: boolean): Composition | null {
  const [state, setState] = useState<Composition | null>(null);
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
    // A resize in the next frame, never inside the observer's own delivery.
    const again = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(now);
    };
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again);
    sizes?.observe(stage);
    // The picture and its frame, once there; a picture drawn later or switched is found again
    // (before its paint: a mutation's delivery comes first). Changes inside the picture (its
    // flights, its seats) leave it as it is. The kit's new scale resizes the picture.
    let picture: Element | null = null;
    const watchFrame = (): void => {
      const found = stage.querySelector('[data-composition]');
      if (found === picture) return;
      picture = found;
      if (found !== null) sizes?.observe(found);
      if (found?.parentElement != null) sizes?.observe(found.parentElement);
      now();
    };
    const parts = typeof MutationObserver === 'undefined' ? null : new MutationObserver(watchFrame);
    parts?.observe(stage, { childList: true, subtree: true });
    watchFrame();
    now();
    document.addEventListener(ROOT_FONT_EVENT, again);
    return () => {
      cancelAnimationFrame(frame);
      sizes?.disconnect();
      parts?.disconnect();
      document.removeEventListener(ROOT_FONT_EVENT, again);
    };
  }, [stage, on]);
  return state;
}
