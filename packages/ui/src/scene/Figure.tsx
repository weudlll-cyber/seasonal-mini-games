/**
 * @file   packages/ui/src/scene/Figure.tsx
 * @module ui/scene
 * @brief  A seated player as a small friendly figure: a round body, a head, a cap in an accent colour.
 *
 * Responsibility: the shared table scene (DECISIONS O203). Original art in SVG, readable from about
 *                 28 px. The cap and its pom are the accent (`color`, a CSS colour: a season's, say);
 *                 neutral grey where the view shows nothing yet. The viewer's figure wears a gold
 *                 crown, so it is marked by shape, never by colour alone. `cheer` raises both arms
 *                 (the result's winners; ./figure.css jumps them once, not under reduced motion).
 *                 Decorative for a screen reader: the names and lines around it say the same in words.
 *                 Three variants were drawn and photographed (a pawn on a coloured base, a scarf, this
 *                 cap); the cap read best at 28 px because the accent sits on top, away from the
 *                 table's own colours (DECISIONS O203).
 * Depends on:     react, ./scene.css, ./figure.css
 * Used by:        ./SeatRing, ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { CSSProperties, ReactElement } from 'react';

import './scene.css';
import './figure.css';

export interface FigureProps {
  // The accent colour; null draws the neutral figure (nothing to show yet).
  readonly color: string | null;
  // The viewer's own figure: a crown.
  readonly own?: boolean;
  // Both arms up.
  readonly cheer?: boolean;
}

// The arms, drawn behind the body: a stroke from the shoulder up, a hand at the end.
function Arms(): ReactElement {
  return (
    <g className="smg-fig-arms">
      <path className="smg-fig-limb" d="M10 34 L5 12" />
      <path className="smg-fig-limb" d="M30 34 L35 12" />
      <circle className="smg-fig-skin" cx="5" cy="10" r="2.8" />
      <circle className="smg-fig-skin" cx="35" cy="10" r="2.8" />
    </g>
  );
}

export function Figure(p: FigureProps): ReactElement {
  const style = p.color === null ? undefined : ({ '--smg-fig': p.color } as CSSProperties);
  return (
    <svg
      className="smg-fig"
      viewBox="-2 -7 44 56"
      aria-hidden="true"
      focusable="false"
      data-own={p.own === true ? 'true' : 'false'}
      data-cheer={p.cheer === true ? 'true' : 'false'}
      data-hidden={p.color === null ? 'true' : 'false'}
      style={style}
    >
      {p.cheer === true ? <Arms /> : null}
      <circle className="smg-fig-body" cx="20" cy="33" r="13" />
      <circle className="smg-fig-skin" cx="20" cy="20" r="10.5" />
      <path className="smg-fig-accent" d="M9.5 18 A10.5 10.5 0 0 1 30.5 18 Z" />
      <circle className="smg-fig-accent" cx="20" cy="7.5" r="2.4" />
      <circle className="smg-fig-eye" cx="16.5" cy="22" r="1.3" />
      <circle className="smg-fig-eye" cx="23.5" cy="22" r="1.3" />
      <path className="smg-fig-mouth" d="M16.5 25.5 Q20 28.5 23.5 25.5" />
      {p.own === true ? (
        <path
          className="smg-fig-crown"
          d="M12 4 L13.5 -3 L17 0.5 L20 -4.5 L23 0.5 L26.5 -3 L28 4 Z"
        />
      ) : null}
    </svg>
  );
}
