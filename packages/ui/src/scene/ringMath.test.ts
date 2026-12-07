/**
 * @file   packages/ui/src/scene/ringMath.test.ts
 * @module ui/scene
 * @brief  The seat ring's pure logic: a stable order, the capacity, the ring, the places, the cheer fit.
 *
 * Responsibility: nobody changes place when a player joins or leaves (the glides' premise); the viewer
 *                 sits first at the front; where the rim holds fewer seats than there are players the
 *                 last place is "+N more" and unnamed players only ever count there; the places are
 *                 spread evenly from the bottom middle; the capacity follows the rim's length; the
 *                 cheering row holds as many winners as its width and keeps one place for "+N".
 * Depends on:     vitest, ./ringMath, ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { describe, expect, it } from 'vitest';

import { cheerFit } from './CheerRow.js';
import {
  capacityOf,
  figureScale,
  placeOf,
  ringOf,
  rimLength,
  seatOrder,
  type SeatSpec,
} from './ringMath.js';

const seat = (key: string, own = false): SeatSpec => ({ key, name: key, color: null, own });

describe('the seat order', () => {
  it('keeps those present in their place and adds newcomers at the end', () => {
    expect(seatOrder(['a', 'b', 'c'], ['c', 'x', 'a', 'b', 'y'])).toEqual([
      'a',
      'b',
      'c',
      'x',
      'y',
    ]);
  });

  it('closes the gap of a leaver without moving anyone past another', () => {
    expect(seatOrder(['a', 'b', 'c', 'd'], ['d', 'a', 'c'])).toEqual(['a', 'c', 'd']);
  });

  it('is stable over a join followed by a leave', () => {
    const joined = seatOrder(['a', 'b'], ['b', 'a', 'n']);
    expect(joined).toEqual(['a', 'b', 'n']);
    expect(seatOrder(joined, ['n', 'b'])).toEqual(['b', 'n']);
  });

  it('seats a first list in the order given', () => {
    expect(seatOrder([], ['q', 'p'])).toEqual(['q', 'p']);
  });
});

describe('the ring', () => {
  it('puts the viewer first at the front and spreads the rest evenly', () => {
    const { seats, more } = ringOf([seat('a'), seat('me', true), seat('b')], 10);
    expect(seats.map((s) => s.key)).toEqual(['me', 'a', 'b']);
    expect(seats.map((s) => s.angle)).toEqual([0, 120, 240]);
    expect(more).toBe(0);
  });

  it('gives "+N more" the top middle with a free place either side when the rim is full (O207)', () => {
    const seven = [seat('me', true), ...['a', 'b', 'c', 'd', 'e', 'f'].map((k) => seat(k))];
    const ring = ringOf(seven, 6);
    expect(ring.seats.map((s) => s.key)).toEqual(['me', 'a', 'b']);
    expect(ring.seats.map((s) => s.angle)).toEqual([0, 60, 300]);
    expect(ring.places).toBe(6);
    expect(ring.more).toBe(4);
    expect(ring.moreAngle).toBeCloseTo(180);
  });

  it('counts unnamed players only in "+N more"', () => {
    const ring = ringOf([seat('me', true), seat('a')], 10, 5);
    expect(ring.more).toBe(5);
    expect(ring.seats).toHaveLength(2);
  });

  it('seats up to 30 players and counts the rest in the chip from the 31st (O204)', () => {
    const many = (n: number): SeatSpec[] =>
      Array.from({ length: n }, (_, i) => seat(`p${String(i)}`, i === 0));
    const thirty = ringOf(many(30), 100);
    expect(thirty.seats).toHaveLength(30);
    expect(thirty.more).toBe(0);
    const thirtyOne = ringOf(many(31), 100);
    expect(thirtyOne.seats).toHaveLength(30);
    expect(thirtyOne.more).toBe(1);
    expect(thirtyOne.places).toBe(33);
    expect(thirtyOne.moreAngle).toBeCloseTo(360 * (17 / 33));
  });

  it('keeps the viewer on the smallest rim', () => {
    expect(ringOf([seat('me', true), seat('a')], 1).seats.map((s) => s.key)).toEqual(['me']);
  });
});

describe('the places and the capacity', () => {
  it('places the front at the bottom middle and a quarter turn at the left', () => {
    expect(placeOf(0)).toEqual({ x: 50, y: 100 });
    const left = placeOf(90, 200, 200);
    expect(left.x).toBeCloseTo(0);
    expect(left.y).toBeCloseTo(50);
  });

  it('holds as many seats as the rim is long', () => {
    expect(rimLength(200, 200)).toBeCloseTo(Math.PI * 200, 0);
    expect(capacityOf(800, 300)).toBeGreaterThan(capacityOf(400, 200));
    expect(capacityOf(10, 10)).toBe(1);
  });

  it('holds fewer seats where a name stands beside each figure (O207)', () => {
    const rim = rimLength(800, 300);
    expect(capacityOf(800, 300, { root: 16, air: 8 })).toBe(Math.floor(rim / (1.6 * 16 + 8)));
    expect(capacityOf(800, 300, { root: 16, air: 90 })).toBe(Math.floor(rim / (1.6 * 16 + 90)));
  });
});

describe('the size of the figures', () => {
  const room = { root: 16, air: 0 };
  it('is full where the seats fit and shrinks to the floor as they grow in number', () => {
    expect(figureScale(rimLength(800, 300), 10, 60, room)).toBe(1);
    const some = figureScale(rimLength(800, 300), 30, 60, room);
    expect(some).toBeLessThan(1);
    expect(figureScale(rimLength(800, 300), 400, 60, room)).toBeCloseTo((1.6 * 16) / 60);
    expect(figureScale(rimLength(800, 300), 30, 0, room)).toBe(1);
  });
});

describe('the cheering row', () => {
  it('shows every winner that fits, else one place less for "+N"', () => {
    expect(cheerFit(3, 400)).toBe(3);
    expect(cheerFit(10, 320)).toBe(4);
    expect(cheerFit(2, 10)).toBe(1);
  });
});
