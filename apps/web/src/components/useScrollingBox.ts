/**
 * @file   apps/web/src/components/useScrollingBox.ts
 * @module web/components
 * @brief  One ref for an element that scrolls inside its column: a Tab stop while it scrolls.
 *
 * Responsibility: the kit's part every scrolling box of ours needs, as a callback ref: the Tab stop
 *                 while it scrolls (`useScrollTabStop`, WCAG 2.1.1). The element also takes the class
 *                 `sk-scroll-box`. Where the element is a `div`, `section` or `aside` with nothing else
 *                 to hang on it, the kit's `ScrollBox` does the same; this is for the element a page
 *                 already has (a form).
 * Depends on:     @seasonal/kit/react (useScrollTabStop), @seasonal/kit/scroll-box.css
 * Used by:        ../lobby (Lobby, OpenMatch), ../match/WaitingArea
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { useScrollTabStop } from '@seasonal/kit/react';

import '@seasonal/kit/scroll-box.css';

export function useScrollingBox(): (el: HTMLElement | null) => void {
  return useScrollTabStop();
}
