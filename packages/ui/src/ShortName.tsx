/**
 * @file   packages/ui/src/ShortName.tsx
 * @module ui
 * @brief  A player's name on one line that may be shortened, never below its first 10 characters.
 *
 * Responsibility: DECISIONS O238. Where a name lacks room it ends in an ellipsis after its first
 *                 10 characters or more; a name of 10 or fewer is always whole. The head never
 *                 shrinks and the rest gives way (./shortName.css); the element's text stays the full
 *                 name, which is also its tooltip.
 * Depends on:     react, ./shortName.css
 * Used by:        ./scene/SeatRing
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { ReactElement } from 'react';

import './shortName.css';

// The characters of a name that are never cut (O238).
export const NAME_KEPT = 10;

// By what a reader sees as one character, so none is split.
const CHARACTERS = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function ShortName(p: { readonly name: string }): ReactElement {
  const characters = Array.from(CHARACTERS.segment(p.name), (part) => part.segment);
  const rest = characters.slice(NAME_KEPT).join('');
  return (
    <span className="smg-short-name" title={p.name}>
      <span className="smg-short-head">{characters.slice(0, NAME_KEPT).join('')}</span>
      {rest === '' ? null : <span className="smg-short-rest smg-ellipsis">{rest}</span>}
    </span>
  );
}
