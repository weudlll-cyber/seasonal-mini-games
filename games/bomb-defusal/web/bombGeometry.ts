/**
 * @file   games/bomb-defusal/web/bombGeometry.ts
 * @module games/bomb-defusal/web
 * @brief  The drawn bomb's layout: the sticks, the timer's terminals, one curved cable per wire.
 *
 * Responsibility: pure and deterministic from the number of wires (no randomness, 02c §11.1): the
 *                 viewBox, the sticks side by side under the timer, and for wire i a cubic Bézier
 *                 from terminal i under the timer, swinging out left (even i) or right (odd i) round
 *                 the bundle, to stick i's bottom cap; a cut cable's two parts round its middle.
 * Depends on:     nothing
 * Used by:        ./BombSvg, ./BombArt
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1
 */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

// A cubic Bézier: start, two control points, end.
export type Bezier = readonly [Pt, Pt, Pt, Pt];

export interface Stick {
  readonly x: number;
  readonly cx: number;
}

export interface Cable {
  // -1: the cable swings out left of the bundle, 1: right.
  readonly side: -1 | 1;
  readonly curve: Bezier;
  // Its middle (t = 0.5): where a cut parts it and its badge stands.
  readonly mid: Pt;
}

// The drawing's user units; every other number below is in them.
export const VIEW = { w: 400, h: 230 } as const;
export const TIMER = { x: 130, y: 4, w: 140, h: 56 } as const;
export const DISPLAY = { x: 142, y: 14, w: 94, h: 36 } as const;
export const STICK = { w: 18, gap: 2, top: 76, bottom: 190, cap: 10 } as const;
// The tape bands' tops; each band is 10 high.
export const BANDS = [100, 156] as const;

const TERMINALS = { left: 148, span: 104 } as const;
// A cable's end below its stick's bottom cap (under the brass contact).
const CAP_END = STICK.bottom + 4;

// The sticks, centred under the timer, one per wire.
export function sticksOf(n: number): readonly Stick[] {
  const total = n * STICK.w + (n - 1) * STICK.gap;
  const left = VIEW.w / 2 - total / 2;
  return Array.from({ length: n }, (_, j) => {
    const x = left + j * (STICK.w + STICK.gap);
    return { x, cx: x + STICK.w / 2 };
  });
}

// Terminal i's point on the timer's underside, evenly spread.
export const terminalOf = (i: number, n: number): Pt => ({
  x: TERMINALS.left + ((i + 0.5) * TERMINALS.span) / n,
  y: TIMER.y + TIMER.h,
});

export function pointAt(c: Bezier, t: number): Pt {
  const u = 1 - t;
  const [a, b, d, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return {
    x: a * c[0].x + b * c[1].x + d * c[2].x + e * c[3].x,
    y: a * c[0].y + b * c[1].y + d * c[2].y + e * c[3].y,
  };
}

const lerp = (p: Pt, q: Pt, t: number): Pt => ({
  x: p.x + (q.x - p.x) * t,
  y: p.y + (q.y - p.y) * t,
});

// De Casteljau: the curve split at t into the part before and the part after.
export function splitAt(c: Bezier, t: number): readonly [Bezier, Bezier] {
  const ab = lerp(c[0], c[1], t);
  const bc = lerp(c[1], c[2], t);
  const cd = lerp(c[2], c[3], t);
  const abc = lerp(ab, bc, t);
  const bcd = lerp(bc, cd, t);
  const m = lerp(abc, bcd, t);
  return [
    [c[0], ab, abc, m],
    [m, bcd, cd, c[3]],
  ];
}

// The cables: wire i from terminal i to stick i's cap. The k-th cable of a side swings out further
// (15 units more each) and dips lower, so the outer cables cross the inner ones like real wiring.
export function cablesOf(n: number): readonly Cable[] {
  const sticks = sticksOf(n);
  const edge = { left: sticks[0]?.x ?? VIEW.w / 2, right: (sticks.at(-1)?.x ?? 0) + STICK.w };
  return sticks.map((stick, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const k = Math.floor(i / 2);
    const p0 = terminalOf(i, n);
    const p3 = { x: stick.cx, y: CAP_END };
    // The middle's x on the curve is 0.75 X + 0.125 (p0.x + p3.x) for both control points at X.
    const midX = (side < 0 ? edge.left : edge.right) + side * (14 + 15 * k);
    const x = (midX - 0.125 * (p0.x + p3.x)) / 0.75;
    const curve: Bezier = [p0, { x, y: 68 + 4 * k }, { x, y: 222 + 7 * k }, p3];
    return { side, curve, mid: pointAt(curve, 0.5) };
  });
}

// A cut cable: the part to the gap and the part after it, the gap round the middle.
export function cutParts(c: Bezier): readonly [Bezier, Bezier] {
  return [splitAt(c, 0.44)[0], splitAt(c, 0.56)[1]];
}

const n1 = (v: number): string => String(Math.round(v * 10) / 10);

// The SVG path of a curve.
export function pathOf(c: Bezier): string {
  const [a, b, d, e] = c;
  return `M${n1(a.x)} ${n1(a.y)}C${n1(b.x)} ${n1(b.y)} ${n1(d.x)} ${n1(d.y)} ${n1(e.x)} ${n1(e.y)}`;
}

// A point as a share of the drawing, for the HTML parts laid over it (the badges, the digits).
export const shareOf = (p: Pt): { readonly left: string; readonly top: string } => ({
  left: `${n1((p.x / VIEW.w) * 100)}%`,
  top: `${n1((p.y / VIEW.h) * 100)}%`,
});
