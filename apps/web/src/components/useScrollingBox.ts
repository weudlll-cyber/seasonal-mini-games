/**
 * @file   apps/web/src/components/useScrollingBox.ts
 * @module web/components
 * @brief  One ref for an element that scrolls inside its column: a Tab stop that says "More below".
 *
 * Responsibility: the kit's two parts every scrolling box of ours needs, in one callback ref: the
 *                 Tab stop while it scrolls (`useScrollTabStop`, WCAG 2.1.1) and the mark that makes the
 *                 kit's sign draw (`useScrollHint`; the element also takes the class `sk-scroll-box`).
 *                 Where the element is a `div`, `section` or `aside` with nothing else to hang on it, the
 *                 kit's `ScrollBox` does the same; this is for the element a page already has (a form).
 * Depends on:     react, @seasonal/kit/react (useScrollHint, useScrollTabStop), @seasonal/kit/scroll-box.css
 * Used by:        ../lobby (Lobby, OpenMatch), ../match/WaitingArea
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { useScrollHint, useScrollTabStop } from '@seasonal/kit/react';
import { useCallback, useRef } from 'react';

import '@seasonal/kit/scroll-box.css';

export function useScrollingBox(): (el: HTMLElement | null) => void {
  const stop = useScrollTabStop();
  const box = useRef<HTMLElement | null>(null);
  useScrollHint(box);
  return useCallback(
    (el: HTMLElement | null) => {
      box.current = el;
      return stop(el);
    },
    [stop],
  );
}
