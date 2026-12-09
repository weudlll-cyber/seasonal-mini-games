/**
 * @file   packages/ui/src/scene/ringMath.test.ts
 * @module ui/scene
 * @brief  The seat ring's pure logic: a stable order, the ring, the places, the figures' size, the
 *         cheer fit.
 *
 * Responsibility: nobody changes place when a player joins or leaves (the glides' premise); the viewer
 *                 sits first at the front; every player up to 30 sits whatever the rim, from the
 *                 31st on "+N more" takes the top middle (O211 H3), and unnamed players (no seat
 *                 spec) only ever count there; the places are spread evenly from the bottom middle; the figures'
 *                 share is the same at every scale; the cheering row holds as many winners as its
 *                 width and keeps one place for "+N".
 * Depends on:     vitest, ./ringMath, ./CheerRow
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { describe, expect, it } from 'vitest';

import { cheerFit } from './CheerRow.js';
import {
  figureScale,
  placeOf,
  placesOf,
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
    const { seats, more } = ringOf([seat('a'), seat('me', true), seat('b')]);
    expect(seats.map((s) => s.key)).toEqual(['me', 'a', 'b']);
    expect(seats.map((s) => s.angle)).toEqual([0, 120, 240]);
    expect(more).toBe(0);
  });

  it('counts unnamed players only in "+N more", with the chip\'s free places', () => {
    const ring = ringOf([seat('me', true), seat('a')], 5);
    expect(ring.more).toBe(5);
    expect(ring.seats).toHaveLength(2);
    expect(ring.places).toBe(5);
  });

  it('seats up to 30 players and counts the rest in the chip from the 31st (O204, O211 H3)', () => {
    const many = (n: number): SeatSpec[] =>
      Array.from({ length: n }, (_, i) => seat(`p${String(i)}`, i === 0));
    const thirty = ringOf(many(30));
    expect(thirty.seats).toHaveLength(30);
    expect(thirty.more).toBe(0);
    expect(thirty.moreAngle).toBeNull();
    const thirtyOne = ringOf(many(31));
    expect(thirtyOne.seats).toHaveLength(30);
    expect(thirtyOne.more).toBe(1);
    // The chip at the top middle with a free place either side (O207).
    expect(thirtyOne.places).toBe(33);
    expect(thirtyOne.moreAngle).toBeCloseTo(360 * (17 / 33));
  });

  it('seats fewer players where the names leave room for fewer, the chip taking the rest', () => {
    const many = Array.from({ length: 30 }, (_, i) => seat(`p${String(i)}`, i === 0));
    // A rim of 1300 px with 46 px least between seats holds 28 places: the chip's three and 25 seats.
    const room = placesOf(1300, 46);
    expect(room).toBe(28);
    const ring = ringOf(many, 0, room);
    expect(ring.seats).toHaveLength(25);
    expect(ring.more).toBe(5);
    expect(ring.places).toBe(28);
    // Everyone sits where the rim holds them all, and always the viewer.
    expect(ringOf(many.slice(0, 20), 0, room).more).toBe(0);
    expect(ringOf(many, 0, 2).seats.map((s) => s.key)).toEqual(['p0']);
    expect(placesOf(1300, 0)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('the places', () => {
  it('places the front at the bottom middle and a quarter turn at the left', () => {
    expect(placeOf(0)).toEqual({ x: 50, y: 100 });
    const left = placeOf(90, 200, 200);
    expect(left.x).toBeCloseTo(0);
    expect(left.y).toBeCloseTo(50);
  });

  it('measures the rim of a racetrack', () => {
    expect(rimLength(200, 200)).toBeCloseTo(Math.PI * 200, 0);
    expect(rimLength(800, 300)).toBeCloseTo(1000 + Math.PI * 300, 0);
  });
});

describe('the size of the figures', () => {
  it('is full where the seats fit and shrinks as they grow in number', () => {
    expect(figureScale(rimLength(800, 300), 10, 60, 8)).toBe(1);
    expect(figureScale(rimLength(800, 300), 30, 60, 8)).toBeLessThan(1);
    expect(figureScale(rimLength(800, 300), 30, 0, 8)).toBe(1);
  });

  it('is the same at every scale of the picture (O211)', () => {
    const at = (s: number) => figureScale(rimLength(800 * s, 300 * s), 33, 60 * s, 8 * s);
    expect(at(0.74)).toBeCloseTo(at(1));
    expect(at(1.5)).toBeCloseTo(at(1));
  });
});

describe('the cheering row', () => {
  it('shows every winner that fits, else one place less for "+N"', () => {
    expect(cheerFit(3, 400)).toBe(3);
    expect(cheerFit(10, 320)).toBe(4);
    expect(cheerFit(2, 10)).toBe(1);
  });
});
