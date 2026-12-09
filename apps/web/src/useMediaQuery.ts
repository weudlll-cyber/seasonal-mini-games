/**
 * @file   apps/web/src/useMediaQuery.ts
 * @module web
 * @brief  React hook: does a media query match, followed as it changes?
 *
 * Responsibility: read a media query once and follow its `change` events; without matchMedia
 *                 (a non-browser environment such as jsdom) the query counts as not matching.
 *                 The round view's layout is the kit's useDockView. `PHONE` is the kit's one
 *                 switch (O214 N1): a phone under 900 px or in portrait.
 * Depends on:     react
 * Used by:        ./round/ResultParts, ./round/RoomResult
 * Spec:           docs/spec/02-game-guess-the-number.md §12; Bingo 01 §13
 */
import { useEffect, useState } from 'react';

// The kit's desktop or phone switch, as the style sheets' `@media` (O214 N1, K155).
export const PHONE = '(max-width: 899px), (orientation: portrait)';

const matches = (query: string): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

export function useMediaQuery(query: string): boolean {
  const [on, setOn] = useState(() => matches(query));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia(query);
    const onChange = (): void => {
      setOn(media.matches);
    };
    // The query may have changed between the first render and this effect.
    onChange();
    media.addEventListener('change', onChange);
    return () => {
      media.removeEventListener('change', onChange);
    };
  }, [query]);
  return on;
}
