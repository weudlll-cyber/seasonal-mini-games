/**
 * @file   games/bomb-defusal/web/bombGeometry.ts
 * @module games/bomb-defusal/web
 * @brief  The drawn bomb's layout: the sticks, the timer's terminals, one curved cable per wire.
 *
 * Responsibility: pure and deterministic from the number of wires (no randomness, 02c §11.1): the
 *                 viewBox, the sticks side by side under the timer, and for wire i two cubic
 *                 Béziers from terminal i under the timer, out left (even i) or right (odd i) of the
 *                 bundle to its outermost point (every cable of a side equally far out, each at its
 *                 own height), and round the bundle's foot to stick i's bottom cap; a cut cable's
 *                 two parts round its outermost point, where its name and badge stand (./BombArt).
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
  // From the terminal to its outermost point, and from there to its stick's cap.
  readonly halves: readonly [Bezier, Bezier];
  // Its outermost point: where a cut parts it, and its name and badge stand outside it.
  readonly mid: Pt;
}

// The drawing's user units; every other number below is in them.
export const VIEW = { w: 400, h: 230 } as const;
// The display is wide (0.31 of the drawing), so its digits keep 14 px in a low drawing (./bombArt.css).
export const TIMER = { x: 115, y: 4, w: 170, h: 56 } as const;
export const DISPLAY = { x: 125, y: 12, w: 124, h: 40 } as const;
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

// How far out of the bundle every cable's outermost point lies, and the heights those points are
// spread over, top to bottom, the first cable of a side highest.
const OUT = 22;
const BULGE = { top: 74, bottom: 210 } as const;
// A cut's gap, in units along the cable either side of its outermost point.
const GAP = 8;

// The height of the k-th of `count` cables' outermost point on its side.
const bulgeY = (k: number, count: number): number =>
  count < 2
    ? (BULGE.top + BULGE.bottom) / 2
    : BULGE.top + (k * (BULGE.bottom - BULGE.top)) / (count - 1);

// The cables: wire i from terminal i to stick i's cap, in two halves that meet at its outermost
// point, upright there. Every cable of a side reaches out equally far, each at its own height, so
// at that height it is the side's outermost and its name and badge stand right beside it
// (./BombArt); between those points the cables cross like real wiring. Each half's x runs one way
// only (its control points share its ends' x), so no cable ever lies further out than that line.
export function cablesOf(n: number): readonly Cable[] {
  const sticks = sticksOf(n);
  const edge = { left: sticks[0]?.x ?? VIEW.w / 2, right: (sticks.at(-1)?.x ?? 0) + STICK.w };
  const perSide = { left: Math.ceil(n / 2), right: Math.floor(n / 2) };
  return sticks.map((stick, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const k = Math.floor(i / 2);
    const p0 = terminalOf(i, n);
    const p3 = { x: stick.cx, y: CAP_END };
    const mid = {
      x: (side < 0 ? edge.left : edge.right) + side * OUT,
      y: bulgeY(k, side < 0 ? perSide.left : perSide.right),
    };
    // Down from the terminal to the outermost point; then down round the bundle's foot, dipping
    // the lower the further the cable is from the top, and up into the cap from below.
    const lift = (mid.y - p0.y) / 2;
    const dip = 18 + 8 * k;
    const fall = 0.8 * (p3.y + dip - mid.y);
    const halves: readonly [Bezier, Bezier] = [
      [p0, { x: p0.x, y: p0.y + lift }, { x: mid.x, y: mid.y - lift }, mid],
      [mid, { x: mid.x, y: mid.y + fall }, { x: p3.x, y: p3.y + dip }, p3],
    ];
    return { side, halves, mid };
  });
}

// A curve's length, near enough for a gap: between its chord and its control polygon.
function lengthOf(c: Bezier): number {
  const d = (p: Pt, q: Pt): number => Math.hypot(q.x - p.x, q.y - p.y);
  return (d(c[0], c[3]) + d(c[0], c[1]) + d(c[1], c[2]) + d(c[2], c[3])) / 2;
}

// A cut cable: the part to the gap and the part after it, the gap round its outermost point.
export function cutParts(c: Cable): readonly [Bezier, Bezier] {
  const [first, second] = c.halves;
  const before = splitAt(first, 1 - Math.min(0.45, GAP / lengthOf(first)))[0];
  const after = splitAt(second, Math.min(0.45, GAP / lengthOf(second)))[1];
  return [before, after];
}

const n1 = (v: number): string => String(Math.round(v * 10) / 10);

// The SVG path of curves joined end to end.
export function pathOf(curves: readonly Bezier[]): string {
  const start = curves[0]?.[0];
  if (start === undefined) return '';
  const tails = curves.map(
    ([, b, d, e]) => `C${n1(b.x)} ${n1(b.y)} ${n1(d.x)} ${n1(d.y)} ${n1(e.x)} ${n1(e.y)}`,
  );
  return `M${n1(start.x)} ${n1(start.y)}${tails.join('')}`;
}

// A point as a share of the drawing, for the HTML parts laid over it (the badges, the digits).
export const shareOf = (p: Pt): { readonly left: string; readonly top: string } => ({
  left: `${n1((p.x / VIEW.w) * 100)}%`,
  top: `${n1((p.y / VIEW.h) * 100)}%`,
});
