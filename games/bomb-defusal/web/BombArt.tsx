/**
 * @file   games/bomb-defusal/web/BombArt.tsx
 * @module games/bomb-defusal/web
 * @brief  The bunker's drawn bomb: the beacon, the dynamite with its timer, one wire per colour.
 *
 * Responsibility: 02c §11.1 (O208). A rotating red beacon on the bunker wall and a warning stripe
 *                 under the bomb; sticks of dynamite with a timer whose colon blinks (for the eye
 *                 only: it counts nothing); one wire per colour of the round in palette order, each
 *                 swaying slightly, its name under it (on a phone for screen readers and as a
 *                 tooltip only, as the slots there, T193: the wire buttons under it name them). A
 *                 wire Leaf Fall marked is drawn dashed and dimmed, "harmless" in its text. Owner
 *                 decision O208 (D4): the drawn bomb shows only the viewer's own correct cuts,
 *                 from their own best attempt (`ownCuts`, the server's `ranking.own.best`): those
 *                 wires cut with a gap, sparks and a green badge with the cut's order number;
 *                 nothing about another player, and a spectator sees no cut at all. Meaning is in
 *                 words and numbers, never in colour alone. The look is ./bombArt.css; every motion
 *                 stops under `prefers-reduced-motion`.
 * Depends on:     react, @smg-game/bomb-defusal (types), ./text (WIRE_COLORS)
 * Used by:        ./Bunker
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView, Wire } from '@smg-game/bomb-defusal';
import type { CSSProperties, ReactElement } from 'react';

import { WIRE_COLORS } from './text.js';

type OwnRow = PlayerView['ranking']['own'];

// The viewer's own right start, in cutting order: their best attempt's first `correct` wires
// (O208, D4); none without an own row or an answered attempt.
export function ownCuts(own: OwnRow): readonly Wire[] {
  const best = own?.best ?? null;
  return best === null ? [] : best.value.slice(0, best.feedback.correct);
}

// One drawn wire: whole, or cut with a gap, sparks and its order badge.
function ArtWire(p: {
  readonly wire: Wire;
  readonly order: number;
  readonly harmless: boolean;
}): ReactElement {
  const cut = p.order > 0;
  const said = cut ? `, cut ${String(p.order)}` : p.harmless ? ', harmless' : '';
  return (
    <li
      className="bd-art-wire"
      data-wire={p.wire}
      data-cut={cut ? 'true' : undefined}
      data-harmless={p.harmless ? 'true' : undefined}
      title={`${p.wire}${said}`}
      style={{ '--bd-wire': WIRE_COLORS[p.wire] } as CSSProperties}
    >
      <span className="bd-art-line" aria-hidden="true">
        <span className="bd-art-end" />
        {cut ? (
          <span className="bd-art-gap">
            <span className="bd-art-spark" />
            <span className="bd-art-spark" />
            <span className="bd-art-badge">{p.order}</span>
          </span>
        ) : null}
        <span className="bd-art-end" />
      </span>
      <span className="bd-art-name">
        {p.wire}
        <span className="smg-visually-hidden">{said}</span>
      </span>
    </li>
  );
}

export function BombArt(p: {
  readonly wires: readonly Wire[];
  readonly harmless: readonly Wire[];
  // The viewer's own correct cuts in order (`ownCuts`); none for a spectator.
  readonly cuts: readonly Wire[];
  // The best attempt's receive number: a new one replays the badges' short pop.
  readonly attempt: number | null;
  readonly label: string;
}): ReactElement {
  return (
    <section className="bd-art" aria-label={p.label} data-testid="bomb-art">
      {/* The wall's rotating beacon, for the eye only (still under reduced motion). */}
      <span className="bd-beacon" aria-hidden="true">
        <span className="bd-beacon-light" />
      </span>
      <div className="bd-dynamite" aria-hidden="true">
        <span className="bd-stick" />
        <span className="bd-stick" />
        <span className="bd-timer">
          --<span className="bd-colon">:</span>--
        </span>
        <span className="bd-stick" />
      </div>
      <ul className="bd-art-wires" key={p.attempt ?? 'none'} data-count={p.wires.length}>
        {p.wires.map((w) => (
          <ArtWire
            key={w}
            wire={w}
            order={p.cuts.indexOf(w) + 1}
            harmless={p.harmless.includes(w)}
          />
        ))}
      </ul>
      <span className="bd-stripe" aria-hidden="true" />
    </section>
  );
}
