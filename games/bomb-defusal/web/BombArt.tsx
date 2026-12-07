/**
 * @file   games/bomb-defusal/web/BombArt.tsx
 * @module games/bomb-defusal/web
 * @brief  The bunker's drawn bomb: the beacon, the bomb as one SVG, the wires' names, the stripe.
 *
 * Responsibility: 02c §11.1 (O208). A rotating red beacon on the bunker wall and a warning stripe
 *                 under the bomb; the bomb (./BombSvg): dynamite, a timer box reading the round's
 *                 time left (./bombClock, the round bar's time; "--:--" without one) with a blinking
 *                 colon and LED, one curved cable per colour of the round in palette order, swaying
 *                 slightly. Each wire's tag stands right outside its own cable's outermost point (on
 *                 a phone the name is for screen readers and a tooltip only, as the slots there,
 *                 T193). A wire Leaf Fall marked is dashed and dimmed, "harmless" in its text. O208
 *                 (D4): only the viewer's own correct cuts, from their own best attempt (`ownCuts`,
 *                 the server's `ranking.own.best`): those cables split with sparks at that point and
 *                 a green badge with the cut's order number first in the tag, next to the gap;
 *                 nothing about another player, no cut for a spectator. Meaning is in words and
 *                 numbers, never in colour alone. The digits and the tags are HTML over the drawing,
 *                 placed in its units, so their text keeps the 14 px floor (O209). The look is
 *                 ./bombArt.css, the motion ./bombMotion.css (none under reduced motion).
 * Depends on:     react, @smg-game/bomb-defusal (types), ./BombSvg, ./bombGeometry, ./bombClock,
 *                 ./text (WIRE_COLORS)
 * Used by:        ./Bunker
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView, Wire } from '@smg-game/bomb-defusal';
import type { CSSProperties, ReactElement } from 'react';

import { useTimerText, type RoundClock } from './bombClock.js';
import { DISPLAY, cablesOf, shareOf, type Cable } from './bombGeometry.js';
import { BombSvg, type DrawnWire } from './BombSvg.js';
import { WIRE_COLORS } from './text.js';

type OwnRow = PlayerView['ranking']['own'];

// The viewer's own right start, in cutting order: their best attempt's first `correct` wires
// (O208, D4); none without an own row or an answered attempt.
export function ownCuts(own: OwnRow): readonly Wire[] {
  const best = own?.best ?? null;
  return best === null ? [] : best.value.slice(0, best.feedback.correct);
}

// A wire's tag right outside its cable's outermost point (./bombGeometry: no other cable lies
// further out at that height, and each cable of a side has its own height, so no two tags of a side
// meet): a cut's order badge next to the cable, then the name, its state in words for screen
// readers and tooltips. On a phone the name is for those only (./bombArt.css).
function WireTag(p: {
  readonly drawn: DrawnWire;
  readonly cable: Cable | undefined;
}): ReactElement {
  const { drawn, cable } = p;
  const state = drawn.said.slice(drawn.wire.length);
  const at = cable === undefined ? {} : shareOf(cable.mid);
  return (
    <li
      className="bd-art-wire"
      data-wire={drawn.wire}
      data-cut={drawn.order > 0 ? 'true' : undefined}
      data-harmless={drawn.harmless ? 'true' : undefined}
      data-side={cable !== undefined && cable.side < 0 ? 'left' : 'right'}
      title={drawn.said}
      style={{ ...at, '--bd-wire': WIRE_COLORS[drawn.wire] } as CSSProperties}
    >
      {drawn.order > 0 ? (
        <span className="bd-art-badge" data-wire={drawn.wire} aria-hidden="true">
          {drawn.order}
        </span>
      ) : null}
      <span className="bd-art-swatch" aria-hidden="true" />
      <span className="bd-art-name">
        {drawn.wire}
        <span className="smg-visually-hidden">{state}</span>
      </span>
    </li>
  );
}

// The display's digits: minutes, the blinking colon, seconds; the round bar says the time in words.
function Digits(p: { readonly clock: RoundClock | null }): ReactElement {
  const [min, sec] = useTimerText(p.clock).split(':');
  const centre = shareOf({ x: DISPLAY.x + DISPLAY.w / 2, y: DISPLAY.y + DISPLAY.h / 2 });
  return (
    <span className="bd-art-timer" style={centre} data-testid="bomb-timer" aria-hidden="true">
      {min}
      <span className="bd-colon">:</span>
      {sec}
    </span>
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
  // The round's end and the server's time, for the timer; null reads "--:--".
  readonly clock: RoundClock | null;
}): ReactElement {
  const drawn: readonly DrawnWire[] = p.wires.map((wire) => {
    const order = p.cuts.indexOf(wire) + 1;
    const harmless = p.harmless.includes(wire);
    const said = order > 0 ? `, cut ${String(order)}` : harmless ? ', harmless' : '';
    return { wire, order, harmless, said: `${wire}${said}` };
  });
  const cables = cablesOf(drawn.length);
  return (
    <section
      className="bd-art"
      aria-label={p.label}
      data-testid="bomb-art"
      style={{ '--bd-rows': Math.ceil(p.wires.length / 2) } as CSSProperties}
    >
      {/* The wall's rotating beacon, for the eye only (still under reduced motion). */}
      <span className="bd-beacon" aria-hidden="true" />
      {/* The room the object leaves for the drawing (./bombArt.css): the drawing keeps its
          proportions within it, the HTML parts over it; the tags reach out beside it. */}
      <div className="bd-art-room">
        <div className="bd-art-draw" key={p.attempt ?? 'none'}>
          <BombSvg wires={drawn} />
          <Digits clock={p.clock} />
          <ul className="bd-art-wires" data-count={p.wires.length}>
            {drawn.map((d, i) => (
              <WireTag key={d.wire} drawn={d} cable={cables[i]} />
            ))}
          </ul>
        </div>
      </div>
      <span className="bd-stripe" aria-hidden="true" />
    </section>
  );
}
