/**
 * @file   games/bomb-defusal/web/BombSvg.tsx
 * @module games/bomb-defusal/web
 * @brief  The drawn bomb as one SVG: the dynamite bundle, the timer box, one curved cable per wire.
 *
 * Responsibility: 02c §11.1 (O208). Red sticks, shaded, with darker caps and brass contacts, held
 *                 by two black tape bands; the timer box on top with its dark display and a red
 *                 LED; per wire a cable (./bombGeometry) from its terminal under the timer to its
 *                 stick's cap, edged so every colour shows on the dark wall, with a thin highlight.
 *                 A harmless wire is dashed and dimmed; a cut one (the viewer's own, D4) is split
 *                 at its outermost point with copper ends and sparks. The digits, the names and the
 *                 badges are HTML laid over it (./BombArt), so their text keeps the 14 px floor. The
 *                 look is ./bombSvg.css.
 * Depends on:     react, @smg-game/bomb-defusal (Wire), ./bombGeometry, ./text (WIRE_COLORS)
 * Used by:        ./BombArt
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1
 */
import type { Wire } from '@smg-game/bomb-defusal';
import { useId, type CSSProperties, type ReactElement } from 'react';

import {
  BANDS,
  DISPLAY,
  STICK,
  TIMER,
  VIEW,
  cablesOf,
  cutParts,
  pathOf,
  sticksOf,
  type Bezier,
  type Cable,
} from './bombGeometry.js';
import { WIRE_COLORS } from './text.js';

export interface DrawnWire {
  readonly wire: Wire;
  // The cut's order number (1, 2, …), 0 for a whole cable.
  readonly order: number;
  readonly harmless: boolean;
  // The wire's name with its state in words ("yellow, cut 1"), the cable's tooltip.
  readonly said: string;
}

// A cable's three strokes: the edge on the wall, the colour, the highlight.
function Strand(p: { readonly curves: readonly Bezier[] }): ReactElement {
  const d = pathOf(p.curves);
  return (
    <>
      <path className="bd-cable-edge" d={d} />
      <path className="bd-cable-core" d={d} />
      <path className="bd-cable-shine" d={d} />
    </>
  );
}

// The small sparks round a cut's gap: four rays, flickering (./bombMotion.css).
function Sparks(p: { readonly x: number; readonly y: number }): ReactElement {
  const rays = [
    [-7, -6],
    [7, -4],
    [-6, 7],
    [6, 6],
  ] as const;
  return (
    <g className="bd-sparks">
      {rays.map(([dx, dy], i) => (
        <line key={i} x1={p.x + dx * 0.3} y1={p.y + dy * 0.3} x2={p.x + dx} y2={p.y + dy} />
      ))}
      <circle cx={p.x} cy={p.y} r={2.2} />
    </g>
  );
}

function CableArt(p: { readonly drawn: DrawnWire; readonly cable: Cable }): ReactElement {
  const { drawn, cable } = p;
  const start = cable.halves[0][0];
  const cut = drawn.order > 0;
  const [before, after] = cutParts(cable);
  const style = {
    '--bd-wire': WIRE_COLORS[drawn.wire],
    transformOrigin: `${String(start.x)}px ${String(start.y)}px`,
  } as CSSProperties;
  return (
    <g
      className="bd-cable"
      data-wire={drawn.wire}
      data-side={cable.side < 0 ? 'left' : 'right'}
      data-cut={cut ? 'true' : undefined}
      data-harmless={drawn.harmless ? 'true' : undefined}
      style={style}
    >
      <title>{drawn.said}</title>
      {cut ? (
        <>
          <Strand curves={[before]} />
          <Strand curves={[after]} />
          {/* The copper showing at both cut ends. */}
          <circle className="bd-cable-copper" cx={before[3].x} cy={before[3].y} r={2.6} />
          <circle className="bd-cable-copper" cx={after[0].x} cy={after[0].y} r={2.6} />
          <Sparks x={cable.mid.x} y={cable.mid.y} />
        </>
      ) : (
        <Strand curves={cable.halves} />
      )}
      <circle className="bd-terminal" cx={start.x} cy={start.y} r={2.4} />
    </g>
  );
}

// The dynamite: one stick per wire, shaded, darker caps with brass contacts, two tape bands.
function Bundle(p: { readonly n: number; readonly shade: string }): ReactElement {
  const sticks = sticksOf(p.n);
  const left = (sticks[0]?.x ?? 0) - 3;
  const width = p.n * STICK.w + (p.n - 1) * STICK.gap + 6;
  const body = STICK.bottom - STICK.top;
  return (
    <g className="bd-bundle">
      {sticks.map((s) => (
        <g key={s.x}>
          <rect
            x={s.x}
            y={STICK.top}
            width={STICK.w}
            height={body}
            rx={5}
            fill={`url(#${p.shade})`}
          />
          <rect
            className="bd-cap"
            x={s.x}
            y={STICK.top}
            width={STICK.w}
            height={STICK.cap}
            rx={4}
          />
          <rect
            className="bd-cap"
            x={s.x}
            y={STICK.bottom - STICK.cap}
            width={STICK.w}
            height={STICK.cap}
            rx={4}
          />
          <rect className="bd-brass" x={s.cx - 4} y={STICK.top - 3} width={8} height={4} rx={1} />
          <rect
            className="bd-brass"
            x={s.cx - 4}
            y={STICK.bottom - 1}
            width={8}
            height={4}
            rx={1}
          />
        </g>
      ))}
      {BANDS.map((y) => (
        <g key={y}>
          <rect className="bd-tape" x={left} y={y} width={width} height={10} rx={2} />
          <rect className="bd-tape-shine" x={left} y={y + 2} width={width} height={1.5} />
        </g>
      ))}
    </g>
  );
}

// The timer box on the bundle: screws, the dark display (its digits are HTML over it) and the LED.
function TimerBox(): ReactElement {
  const screws = [
    [TIMER.x + 6, TIMER.y + 6],
    [TIMER.x + TIMER.w - 6, TIMER.y + 6],
    [TIMER.x + 6, TIMER.y + TIMER.h - 6],
    [TIMER.x + TIMER.w - 6, TIMER.y + TIMER.h - 6],
  ] as const;
  return (
    <g className="bd-timer-box">
      <rect
        className="bd-housing"
        x={TIMER.x}
        y={TIMER.y}
        width={TIMER.w}
        height={TIMER.h}
        rx={6}
      />
      {screws.map(([x, y]) => (
        <circle key={`${String(x)}-${String(y)}`} className="bd-screw" cx={x} cy={y} r={2} />
      ))}
      <rect
        className="bd-display"
        x={DISPLAY.x}
        y={DISPLAY.y}
        width={DISPLAY.w}
        height={DISPLAY.h}
        rx={3}
      />
      <circle
        className="bd-led sk-after-fit"
        cx={DISPLAY.x + DISPLAY.w + 13}
        cy={DISPLAY.y + DISPLAY.h / 2}
        r={5}
      />
    </g>
  );
}

export function BombSvg(p: { readonly wires: readonly DrawnWire[] }): ReactElement {
  // Unique per drawing, so a second bomb on the page keeps its own gradient.
  const shade = `bd-shade${useId().replace(/[^\w-]/g, '')}`;
  const cables = cablesOf(p.wires.length);
  return (
    <svg
      className="bd-svg"
      viewBox={`0 0 ${String(VIEW.w)} ${String(VIEW.h)}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={shade} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--art-7d1710)" />
          <stop offset="0.45" stopColor="var(--art-e0483a)" />
          <stop offset="0.6" stopColor="var(--art-c6352a)" />
          <stop offset="1" stopColor="var(--art-6a120c)" />
        </linearGradient>
      </defs>
      <Bundle n={p.wires.length} shade={shade} />
      <TimerBox />
      {p.wires.map((w, i) => {
        const cable = cables[i];
        return cable === undefined ? null : <CableArt key={w.wire} drawn={w} cable={cable} />;
      })}
    </svg>
  );
}
