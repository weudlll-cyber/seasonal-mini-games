/**
 * @file   games/bomb-defusal/web/bombGeometry.test.ts
 * @module games/bomb-defusal/web
 * @brief  The drawn bomb's layout: deterministic, inside the drawing, the cables crossing.
 *
 * Responsibility: for every wire count of a round the sticks lie side by side under the timer, each
 *                 cable starts at its own terminal under the timer and ends at its own stick's cap,
 *                 swings out left or right in turn and stays inside the viewBox; the cables of a
 *                 side reach out equally far, each at its own height, so nothing lies further out
 *                 where its tag stands; the same count gives the same paths; a split curve meets
 *                 itself at the split point, a cut leaves a gap; the timer's reading is m:ss.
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
  type Cable,
} from './bombGeometry.js';

// A round's wires: 4 to 8 (bomb.wires).
const COUNTS = [4, 5, 6, 7, 8];

// A cable's sampled points, both halves, enough to find its extent.
const samples = (c: Cable) =>
  c.halves.flatMap((h) => Array.from({ length: 41 }, (_, i) => pointAt(h, i / 40)));

describe('the drawn bomb’s layout', () => {
  it.each(COUNTS)('lays out %i wires inside the drawing, one stick and cable each', (n) => {
    const sticks = sticksOf(n);
    const cables = cablesOf(n);
    expect(sticks).toHaveLength(n);
    expect(cables).toHaveLength(n);
    cables.forEach((cable, i) => {
      const [first, second] = cable.halves;
      expect(cable.side).toBe(i % 2 === 0 ? -1 : 1);
      // From the timer's underside, inside the box's width, to its own stick's cap.
      expect(first[0].y).toBe(TIMER.y + TIMER.h);
      expect(first[0].x).toBeGreaterThan(TIMER.x);
      expect(first[0].x).toBeLessThan(TIMER.x + TIMER.w);
      expect(second[3]).toEqual({ x: sticks[i]?.cx, y: STICK.bottom + 4 });
      // The halves meet at the outermost point, out past the bundle on its own side.
      expect(first[3]).toEqual(cable.mid);
      expect(second[0]).toEqual(cable.mid);
      const bundle = cable.side < 0 ? (sticks[0]?.x ?? 0) : (sticks.at(-1)?.x ?? 0) + STICK.w;
      expect((cable.mid.x - bundle) * cable.side).toBeGreaterThan(10);
      for (const p of samples(cable)) {
        expect(p.x).toBeGreaterThan(8);
        expect(p.x).toBeLessThan(VIEW.w - 8);
        expect(p.y).toBeLessThan(VIEW.h - 2);
      }
    });
  });
});

describe('the cables’ outermost points, where the tags stand', () => {
  it.each(COUNTS)('gives every cable of a side its own height, no cable further out (%i)', (n) => {
    const cables = cablesOf(n);
    for (const side of [-1, 1] as const) {
      const own = cables.filter((c) => c.side === side);
      const heights = own.map((c) => c.mid.y);
      // Apart by more than a tag's height at the drawing's floor (1.6 rem of 6.8 rem: 54 units).
      heights.slice(1).forEach((y, k) => {
        expect(y - (heights[k] ?? 0)).toBeGreaterThan(40);
      });
      // At its own height a cable is its side's outermost: nothing lies further out than it.
      const edge = own[0]?.mid.x ?? 0;
      for (const c of own) {
        expect(c.mid.x).toBe(edge);
        for (const p of samples(c)) expect((p.x - edge) * side).toBeLessThanOrEqual(1e-9);
      }
    }
  });

  it('gives the same paths for the same count', () => {
    const paths = cablesOf(6).map((c) => pathOf(c.halves));
    expect(cablesOf(6).map((c) => pathOf(c.halves))).toEqual(paths);
    const point = String.raw`[\d.-]+ [\d.-]+`;
    const tail = `C${point} ${point} ${point}`;
    for (const d of paths) expect(d).toMatch(new RegExp(`^M${point}${tail}${tail}$`));
  });

  it('splits a curve where it passes, and cuts a cable round its outermost point', () => {
    const cable = cablesOf(5)[2];
    if (cable === undefined) throw new Error('no cable');
    const c = cable.halves[1];
    const [a, b] = splitAt(c, 0.3);
    expect(a[3]).toEqual(b[0]);
    expect(a[3].x).toBeCloseTo(pointAt(c, 0.3).x, 6);
    expect(pointAt(b, 0.5).y).toBeCloseTo(pointAt(c, 0.65).y, 6);
    const [before, after] = cutParts(cable);
    expect(before[0]).toEqual(cable.halves[0][0]);
    expect(after[3]).toEqual(c[3]);
    expect(Math.hypot(after[0].x - before[3].x, after[0].y - before[3].y)).toBeGreaterThan(8);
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
