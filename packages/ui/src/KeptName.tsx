/**
 * @file   packages/ui/src/KeptName.tsx
 * @module ui
 * @brief  A player's name on one line that keeps its first ten characters (the kit's name rule K177).
 *
 * Responsibility: the name ends in an ellipsis where its place lacks room, never under its first ten
 *                 characters; the whole name is its title. Two hidden copies state its widths, the
 *                 kept characters the least and the whole name the most (./keptName.css), so it is as
 *                 wide as the name where there is room and needs no rule of its row.
 * Depends on:     react, ./keptName.css
 * Used by:        ./scene/SceneFrame, games/mind-games/web (Standings),
 *                 apps/web/src/round (PlayerName, in the result's tables)
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import type { ReactElement } from 'react';

import './keptName.css';

const KEPT = 10;

// What stays in sight at least: the first ten characters, with the ellipsis where the name is longer.
function kept(name: string): string {
  const chars = Array.from(name);
  return chars.length <= KEPT ? name : `${chars.slice(0, KEPT).join('')}…`;
}

export function KeptName(p: {
  readonly name: string;
  readonly className?: string | undefined;
}): ReactElement {
  return (
    <span
      className={p.className === undefined ? 'smg-kept-name' : `smg-kept-name ${p.className}`}
      title={p.name}
      data-keep={kept(p.name)}
      data-name={p.name}
    >
      <span>{p.name}</span>
    </span>
  );
}
