/**
 * @file   games/bomb-defusal/web/BombArt.tsx
 * @module games/bomb-defusal/web
 * @brief  The bunker's drawn bomb: the beacon, the bomb as one SVG, the wires' names, the stripe.
 *
 * Responsibility: 02c §11.1 (O208). A rotating red beacon on the bunker wall and a warning stripe
 *                 under the bomb; the bomb (./BombSvg): dynamite, a timer box reading the round's
 *                 time left (./bombClock, the round bar's time; "--:--" without one) with a blinking
 *                 colon and LED, one curved cable per colour of the round in palette order, swaying
 *                 slightly. Its names stand beside it, each on its cable's side (on a phone for
 *                 screen readers and as a tooltip only, as the slots there, T193). A wire Leaf Fall
 *                 marked is dashed and dimmed, "harmless" in its text. O208 (D4): only the viewer's own
 *                 correct cuts, from their own best attempt (`ownCuts`, the server's
 *                 `ranking.own.best`): those cables split with sparks and a green badge with the
 *                 cut's order number; nothing about another player, no cut for a spectator. Meaning
 *                 is in words and numbers, never in colour alone. The digits and the badges are HTML
 *                 over the drawing, placed in its units, so their text keeps the 14 px floor. The
 *                 look is ./bombArt.css, the motion ./bombMotion.css (none under reduced motion).
 * Depends on:     react, @smg-game/bomb-defusal (types), ./BombSvg, ./bombGeometry, ./bombClock,
 *                 ./text (WIRE_COLORS)
 * Used by:        ./Bunker
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView, Wire } from '@smg-game/bomb-defusal';
import type { CSSProperties, ReactElement } from 'react';

import { useTimerText, type RoundClock } from './bombClock.js';
import { DISPLAY, cablesOf, shareOf } from './bombGeometry.js';
import { BombSvg, type DrawnWire } from './BombSvg.js';
import { WIRE_COLORS } from './text.js';

type OwnRow = PlayerView['ranking']['own'];

// The viewer's own right start, in cutting order: their best attempt's first `correct` wires
// (O208, D4); none without an own row or an answered attempt.
export function ownCuts(own: OwnRow): readonly Wire[] {
  const best = own?.best ?? null;
  return best === null ? [] : best.value.slice(0, best.feedback.correct);
}

// A wire's name in the row under the bomb, its state in words for screen readers and tooltips.
function WireName(p: { readonly drawn: DrawnWire }): ReactElement {
  const { drawn } = p;
  const state = drawn.said.slice(drawn.wire.length);
  return (
    <li
      className="bd-art-wire"
      data-wire={drawn.wire}
      data-cut={drawn.order > 0 ? 'true' : undefined}
      data-harmless={drawn.harmless ? 'true' : undefined}
      title={drawn.said}
      style={{ '--bd-wire': WIRE_COLORS[drawn.wire] } as CSSProperties}
    >
      <span className="bd-art-swatch" aria-hidden="true" />
      <span className="bd-art-name">
        {drawn.wire}
        <span className="smg-visually-hidden">{state}</span>
      </span>
    </li>
  );
}

// The display's digits: minutes, the blinking colon, seconds.
function Digits(p: { readonly clock: RoundClock | null }): ReactElement {
  const [min, sec] = useTimerText(p.clock).split(':');
  const centre = shareOf({ x: DISPLAY.x + DISPLAY.w / 2, y: DISPLAY.y + DISPLAY.h / 2 });
  return (
    <span className="bd-art-timer" style={centre} data-testid="bomb-timer">
      {min}
      <span className="bd-colon">:</span>
      {sec}
    </span>
  );
}

// Each cut's order badge, beside its cable's gap, outside the loop.
function Badges(p: { readonly wires: readonly DrawnWire[] }): ReactElement {
  const cables = cablesOf(p.wires.length);
  return (
    <>
      {p.wires.map((w, i) => {
        const cable = cables[i];
        if (w.order === 0 || cable === undefined) return null;
        const at = shareOf({ x: cable.mid.x + cable.side * 15, y: cable.mid.y });
        return (
          <span key={w.wire} className="bd-art-badge" data-wire={w.wire} style={at}>
            {w.order}
          </span>
        );
      })}
    </>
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
  return (
    <section
      className="bd-art"
      aria-label={p.label}
      data-testid="bomb-art"
      style={{ '--bd-rows': Math.ceil(p.wires.length / 2) } as CSSProperties}
    >
      {/* The wall's rotating beacon, for the eye only (still under reduced motion). */}
      <span className="bd-beacon" aria-hidden="true" />
      {/* The names beside the drawing, each on its cable's side, in the room the object leaves
          (./bombArt.css); the rows are the larger side's names. */}
      <div className="bd-art-room">
        <ul className="bd-art-wires" data-count={p.wires.length}>
          {drawn.map((d) => (
            <WireName key={d.wire} drawn={d} />
          ))}
          {/* The drawing's box between the two columns, hidden from the list: the drawing keeps
            its proportions within it, the HTML parts over it. */}
          <li className="bd-art-box" aria-hidden="true">
            <div className="bd-art-draw" key={p.attempt ?? 'none'}>
              <BombSvg wires={drawn} />
              <Digits clock={p.clock} />
              <Badges wires={drawn} />
            </div>
          </li>
        </ul>
      </div>
      <span className="bd-stripe" aria-hidden="true" />
    </section>
  );
}
