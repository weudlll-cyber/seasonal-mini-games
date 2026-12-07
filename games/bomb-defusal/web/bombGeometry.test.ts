/**
 * @file   games/bomb-defusal/web/bombGeometry.test.ts
 * @module games/bomb-defusal/web
 * @brief  The drawn bomb's layout: deterministic, inside the drawing, the cables crossing.
 *
 * Responsibility: for every wire count of a round the sticks lie side by side under the timer, each
 *                 cable starts at its own terminal under the timer and ends at its own stick's cap,
 *                 swings out left or right in turn, stays inside the viewBox, and the outer cables
 *                 cross the inner ones; the same count gives the same paths; a split curve meets
 *                 itself at the split point; the timer's reading is the round bar's m:ss.
 * Depends on:     vitest, ./bombGeometry, ./bombClock
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1; docs/spec/09-testing-strategy.md §2
 */
import { describe, expect, it } from 'vitest';

import { NO_TIME, timerText } from './bombClock.js';
import {
  STICK,
  TIMER,
  VIEW,
  cablesOf,
  cutParts,
  pathOf,
  pointAt,
  splitAt,
  sticksOf,
  type Bezier,
} from './bombGeometry.js';

// A round's wires: 4 to 8 (bomb.wires).
const COUNTS = [4, 5, 6, 7, 8];

// The curve's sampled points, enough to find its extent.
const samples = (c: Bezier) => Array.from({ length: 41 }, (_, i) => pointAt(c, i / 40));

describe('the drawn bomb’s layout', () => {
  it.each(COUNTS)('lays out %i wires inside the drawing, one stick and cable each', (n) => {
    const sticks = sticksOf(n);
    const cables = cablesOf(n);
    expect(sticks).toHaveLength(n);
    expect(cables).toHaveLength(n);
    cables.forEach((cable, i) => {
      expect(cable.side).toBe(i % 2 === 0 ? -1 : 1);
      // From the timer's underside, inside the box's width, to its own stick's cap.
      expect(cable.curve[0].y).toBe(TIMER.y + TIMER.h);
      expect(cable.curve[0].x).toBeGreaterThan(TIMER.x);
      expect(cable.curve[0].x).toBeLessThan(TIMER.x + TIMER.w);
      expect(cable.curve[3]).toEqual({ x: sticks[i]?.cx, y: STICK.bottom + 4 });
      // Out past the bundle on its own side at its middle.
      const bundle = cable.side < 0 ? (sticks[0]?.x ?? 0) : (sticks.at(-1)?.x ?? 0) + STICK.w;
      expect((cable.mid.x - bundle) * cable.side).toBeGreaterThan(10);
      for (const p of samples(cable.curve)) {
        expect(p.x).toBeGreaterThan(8);
        expect(p.x).toBeLessThan(VIEW.w - 8);
        expect(p.y).toBeLessThan(VIEW.h - 4);
      }
    });
  });

  it('crosses the cables: an outer one starts inside an inner one of its side', () => {
    const cables = cablesOf(8);
    // Cable 6 (left, outermost) starts right of cable 0 (left, innermost) and swings out further.
    const [inner, outer] = [cables[0], cables[6]];
    expect(outer?.curve[0].x).toBeGreaterThan(inner?.curve[0].x ?? 0);
    expect(outer?.mid.x).toBeLessThan(inner?.mid.x ?? 0);
  });

  it('gives the same paths for the same count', () => {
    const paths = cablesOf(6).map((c) => pathOf(c.curve));
    expect(cablesOf(6).map((c) => pathOf(c.curve))).toEqual(paths);
    for (const d of paths)
      expect(d).toMatch(/^M[\d.]+ [\d.]+C[\d.-]+ [\d.]+ [\d.-]+ [\d.]+ [\d.]+ [\d.]+$/);
  });

  it('splits a curve where it passes, and cuts it round its middle', () => {
    const cable = cablesOf(5)[2];
    if (cable === undefined) throw new Error('no cable');
    const c = cable.curve;
    const [a, b] = splitAt(c, 0.3);
    expect(a[3]).toEqual(b[0]);
    expect(a[3].x).toBeCloseTo(pointAt(c, 0.3).x, 6);
    expect(pointAt(b, 0.5).y).toBeCloseTo(pointAt(c, 0.65).y, 6);
    const [before, after] = cutParts(c);
    expect(before[0]).toEqual(c[0]);
    expect(after[3]).toEqual(c[3]);
    expect(Math.hypot(after[0].x - before[3].x, after[0].y - before[3].y)).toBeGreaterThan(4);
  });
});

describe('the timer’s reading', () => {
  const at = (endsAt: number, now: number) => timerText({ endsAt, now: () => now });

  it('is m:ss in whole seconds down, never below 0:00, "--:--" without an end', () => {
    expect(at(591_400, 0)).toBe('9:51');
    expect(at(60_000, 0)).toBe('1:00');
    expect(at(59_999, 0)).toBe('0:59');
    expect(at(1_000, 5_000)).toBe('0:00');
    expect(timerText(null)).toBe(NO_TIME);
  });
});
