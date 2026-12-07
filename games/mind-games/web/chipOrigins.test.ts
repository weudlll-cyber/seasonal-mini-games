/**
 * @file   games/mind-games/web/chipOrigins.test.ts
 * @module games/mind-games/web
 * @brief  Where a flight starts: the mover's chip, the folded chip, or between the cards.
 *
 * Responsibility: ./chipOrigins and its use in ./flights (02e §11.1): a visible switch and a first
 *                 choice start at their player's chip; a player folded into "+N more" starts at that
 *                 chip; a hidden switch, or a table without chips, starts between the cards as
 *                 before; the start is a place above or below the landing row (`fromY`). The
 *                 speed-up of the last flights before the reveal: ./flights.test (`timesFor`).
 * Depends on:     vitest, ./chipOrigins, ./fixtures, ./flights
 * Spec:           docs/spec/02e-game-mind-games.md §11.1; docs/spec/09-testing-strategy.md §4.2
 */
import { describe, expect, it } from 'vitest';

import { NO_ORIGINS, originOf, type Origins } from './chipOrigins.js';
import { spectatorView } from './fixtures.js';
import { placeWave, waveOf, type Flight, type Layout } from './flights.js';

const origins: Origins = {
  chips: { anna: { x: 400, y: -30 }, bo: { x: 100, y: 120 } },
  folded: { x: 50, y: 200 },
};

describe('Mind Games flight origins: the choice', () => {
  it('starts at the chip of the first visible mover', () => {
    expect(originOf(['anna', 'bo'], origins)).toEqual({ x: 400, y: -30 });
  });

  it('starts at the "+N more" chip for a player the rim has no chip for', () => {
    expect(originOf(['cy'], origins)).toEqual({ x: 50, y: 200 });
  });

  it('has none for a hidden switch, or without chips (the phone)', () => {
    expect(originOf([], origins)).toBeNull();
    expect(originOf(['anna'], NO_ORIGINS)).toBeNull();
  });
});

const moves = [
  ['anna', 'summer'],
  ['anna', 'winter'],
] as Parameters<typeof spectatorView>[0];

describe('Mind Games flight origins: from the views', () => {
  const at = (a: number, b: number, cfg: Parameters<typeof spectatorView>[2]) =>
    waveOf(spectatorView(moves, a, cfg), spectatorView(moves, b, cfg), false);

  it('keeps the mover of a first choice and of a visible switch', () => {
    expect(at(0, 500, { switchVisibility: 'visible' }).map((f) => f.players)).toEqual([['anna']]);
    expect(at(500, 1_500, { switchVisibility: 'visible' }).map((f) => f.players)).toEqual([
      ['anna'],
    ]);
  });

  it('has no mover for a hidden switch', () => {
    expect(at(500, 1_500, { switchVisibility: 'hidden' }).map((f) => f.players)).toEqual([[]]);
  });
});

const flight = (players: readonly string[], from: Flight['from']): Flight => ({
  key: 'k',
  from,
  to: 'summer',
  player: null,
  players,
  count: 1,
});

const layout = (o: Origins): Layout => ({
  width: 990,
  bandTop: 300,
  origins: o,
  cards: { spring: { middle: 95, room: 184 }, summer: { middle: 295, room: 184 } },
  labelPx: () => 0,
});

describe('Mind Games flight origins: the placed start', () => {
  it('starts at the chip, its row measured from the coin row of the band', () => {
    // The coin row's middle is 300 + 26 + 13 = 339 px down; the chip 30 px above the band.
    const [one] = placeWave([flight(['anna'], 'spring')], layout(origins)).placed;
    expect([one?.from, one?.fromY, one?.to]).toEqual([400, -30 - 339, 295]);
  });

  it('starts between the cards where it has no origin, and a first choice past the edge', () => {
    const [moved] = placeWave([flight([], 'spring')], layout(NO_ORIGINS)).placed;
    expect([moved?.from, moved?.fromY]).toEqual([95, 0]);
    const [first] = placeWave([flight([], null)], layout(NO_ORIGINS)).placed;
    expect([first?.from, first?.fromY]).toEqual([1_016, 0]);
  });

  it('starts a folded player at the "+N more" chip', () => {
    const [one] = placeWave([flight(['zed'], null)], layout(origins)).placed;
    expect([one?.from, one?.fromY]).toEqual([50, 200 - 339]);
  });

  it('flies one line without the oval table, along the open felt with it (O210)', () => {
    const [straight] = placeWave([flight(['anna'], 'spring')], layout(origins)).placed;
    expect(straight?.viaY).toBeNull();
    const oval = { ...layout(origins), rows: { above: 250, below: 520 } };
    // A start above the coin row takes the row above the cards, one below it the row below.
    const [high] = placeWave([flight(['anna'], 'spring')], oval).placed;
    expect(high?.viaY).toBe(250 - 339);
    const low = { ...oval, origins: { ...origins, chips: { anna: { x: 400, y: 600 } } } };
    expect(placeWave([flight(['anna'], 'spring')], low).placed[0]?.viaY).toBe(520 - 339);
    // A flight with no chip leaves its card upward, along the row above.
    expect(placeWave([flight([], 'spring')], oval).placed[0]?.viaY).toBe(250 - 339);
  });
});
