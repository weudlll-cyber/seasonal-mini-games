/**
 * @file   packages/ui/src/scene/Figure.tsx
 * @module ui/scene
 * @brief  A player in the scene: the kit's player figure, standing on a disc in an accent colour.
 *
 * Responsibility: the shared table scene (DECISIONS O203, O212 K2). The figure is the kit's player
 *                 figure (K153, `Figure` of @seasonal/kit/react), full view, from the player's
 *                 figure code as the server sends it; a code that does not parse draws the random
 *                 figure of `seed` (the player's key), so a player is never left without one. The
 *                 figure stands on a small disc whose colour is the accent the game gives (a
 *                 season's: the player's visible choice in Mind Games), neutral where the view shows
 *                 nothing yet. The viewer's figure wears a gold crown over its head, so it is marked
 *                 by shape, never by colour alone. `cheer` (the result's winners) shows the figure
 *                 laughing; ./figure.css jumps it once, not under reduced motion (the kit offers no
 *                 cheering pose yet). Decorative for a screen reader: the names and lines around it
 *                 say the same in words.
 * Depends on:     react, @seasonal/kit/react (Figure), ./scene.css, ./figure.css
 * Used by:        ./SeatRing, ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { Figure as KitFigure } from '@seasonal/kit/react';
import type { CSSProperties, ReactElement } from 'react';

import './scene.css';
import './figure.css';

export interface FigureProps {
  // The player's figure code (the server's); undefined or invalid draws `seed`'s random figure.
  readonly code: string | undefined;
  readonly seed: string;
  // The disc's accent colour; null draws the neutral disc (nothing to show yet).
  readonly color: string | null;
  // The viewer's own figure: a crown.
  readonly own?: boolean;
  // A winner on the result: laughing, and jumping once (./figure.css).
  readonly cheer?: boolean;
}

export function Figure(p: FigureProps): ReactElement {
  const style = p.color === null ? undefined : ({ '--smg-fig': p.color } as CSSProperties);
  return (
    <span
      className="smg-fig"
      aria-hidden="true"
      data-own={p.own === true ? 'true' : 'false'}
      data-cheer={p.cheer === true ? 'true' : 'false'}
      data-hidden={p.color === null ? 'true' : 'false'}
      style={style}
    >
      <KitFigure
        className="smg-fig-person"
        {...(p.code === undefined ? {} : { code: p.code })}
        fallbackSeed={p.seed}
        name=""
        size="100%"
        decorative
        {...(p.cheer === true ? { expression: 'laugh' as const } : {})}
      />
      {p.own === true ? (
        <svg className="smg-fig-crown" viewBox="0 0 16 9" focusable="false">
          <path d="M1 8 L2.5 1 L6 4.5 L8 0.5 L10 4.5 L13.5 1 L15 8 Z" />
        </svg>
      ) : null}
    </span>
  );
}
