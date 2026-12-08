/**
 * @file   games/mind-games/web/seats.test.ts
 * @module games/mind-games/web
 * @brief  The seats around the table: colours, the viewer's seat, the roster from the start.
 *
 * Responsibility: a seat's colour comes from what the delayed view shows for the player (a first
 *                 choice, a visible switch, never a hidden one); the viewer's seat shows their own live
 *                 choice; the whole roster is seated from the start, neutral until a first choice
 *                 shows; players the round counts without naming them are `unnamed`; each seat
 *                 carries its player's figure code (O212 K2). The places and
 *                 the order are the shared scene's own tests (packages/ui/src/scene).
 * Depends on:     vitest, ./seats, ./seasons, ./fixtures
 * Spec:           docs/spec/02e-game-mind-games.md §6.1, §11
 */
import { describe, expect, it } from 'vitest';

import { names, spectatorView } from './fixtures.js';
import { colorOf } from './seasons.js';
import { figuresOf, rosterOf, seatsOf } from './seats.js';

// anna at 0 s, bo at 1 s, anna switches (visible round) at 2 s, cy at 3 s; the cut shows all.
const MOVES = [
  ['anna', 'summer'],
  ['bo', 'winter'],
  ['anna', 'autumn'],
  ['cy', 'winter'],
] as const;

// The round's roster as the names carry it: those who have chosen (the viewer 'me' is not in it).
const crew = Object.fromEntries(Object.entries(names).filter(([k]) => k !== 'me'));

describe('the seats (02e §11)', () => {
  it('colours each seat with the choice the feed shows for the player', () => {
    const view = spectatorView(MOVES, Infinity, { switchVisibility: 'visible' });
    const { seats, unnamed } = seatsOf({
      view,
      viewerKey: null,
      own: null,
      names: crew,
      figures: {},
    });
    expect(seats.map((s) => [s.name, s.color])).toEqual([
      ['Anna', colorOf('autumn')],
      ['Bo', colorOf('winter')],
      ['Cy', colorOf('winter')],
    ]);
    expect(unnamed).toBe(0);
  });

  it('shows no switch the feed hides: a hidden switch keeps the first colour', () => {
    const hidden = [
      ['anna', 'summer'],
      ['anna', 'autumn', true],
    ] as const;
    const view = spectatorView(hidden, Infinity);
    const { seats } = seatsOf({
      view,
      viewerKey: null,
      own: null,
      names: { anna: 'Anna' },
      figures: {},
    });
    expect(seats.map((s) => [s.name, s.color])).toEqual([['Anna', colorOf('summer')]]);
    // The counts do carry the switch, the seat does not.
    expect(view.counts.autumn).toBe(1);
  });

  it('seats the whole roster from the start, neutral until the feed shows a first choice', () => {
    const view = spectatorView([['anna', 'summer']], Infinity);
    const { seats } = seatsOf({ view, viewerKey: 'me', own: null, names, figures: {} });
    // The viewer first (in the roster, not yet chosen), the seated player coloured, the rest neutral.
    expect(seats.map((s) => [s.name, s.color])).toEqual([
      ['Me', null],
      ['Anna', colorOf('summer')],
      ['Bo', null],
      ['Cy', null],
    ]);
  });
});

describe('the viewer, the roster and the unnamed (02e §11)', () => {
  it('puts the viewer first with their own live choice', () => {
    const view = spectatorView(MOVES, Infinity, { switchVisibility: 'visible' });
    const { seats } = seatsOf({ view, viewerKey: 'bo', own: 'all', names: crew, figures: {} });
    expect(seats[0]).toMatchObject({ name: 'Bo', own: true, color: colorOf('all') });
    expect(seats.filter((s) => s.own)).toHaveLength(1);
    expect(seats.map((s) => s.name)).toEqual(['Bo', 'Anna', 'Cy']);
  });

  it('keeps a viewer outside the roster out until they choose, then seats them', () => {
    const view = spectatorView(MOVES, Infinity, { switchVisibility: 'visible' });
    const without = seatsOf({ view, viewerKey: 'me', own: null, names: crew, figures: {} });
    expect(without.seats.some((s) => s.own)).toBe(false);
    const chosen = seatsOf({ view, viewerKey: 'me', own: 'spring', names, figures: {} });
    expect(chosen.seats[0]).toMatchObject({ name: 'Me', own: true });
  });

  it('counts the players the roster does not name as unnamed', () => {
    const view = { ...spectatorView(MOVES, Infinity), entrants: 7 };
    const { seats, unnamed } = seatsOf({
      view,
      viewerKey: null,
      own: null,
      names: crew,
      figures: {},
    });
    expect(unnamed).toBe(7 - seats.length);
  });

  it('names everyone from the standings, the roster’s own names winning where both have one', () => {
    const standings = [
      { playerKey: 'a', name: 'Standing A', rank: 1, points: 0 },
      { playerKey: 'b', name: 'Bee', rank: 1, points: 0 },
    ];
    expect(rosterOf(standings, { a: 'Anna' })).toEqual({ a: 'Anna', b: 'Bee' });
    expect(rosterOf(undefined, { a: 'Anna' })).toEqual({ a: 'Anna' });
  });
});

describe('the figures (O212 K2)', () => {
  it('takes the standings’ figure codes, the round’s winning where both have one', () => {
    const standings = [
      { playerKey: 'a', name: 'A', rank: 1, points: 0, figure: 'old' },
      { playerKey: 'b', name: 'B', rank: 1, points: 0, figure: 'bee' },
      { playerKey: 'c', name: 'C', rank: 1, points: 0 },
    ];
    expect(figuresOf(standings, { a: 'new' })).toEqual({ a: 'new', b: 'bee' });
    expect(figuresOf(undefined, undefined)).toEqual({});
  });

  it('gives each seat its player’s figure code, none where the player has none', () => {
    const view = spectatorView(MOVES, Infinity, { switchVisibility: 'visible' });
    const figures = { anna: 'f1', cy: 'f3' };
    const { seats } = seatsOf({ view, viewerKey: null, own: null, names: crew, figures });
    expect(seats.map((s) => [s.key, s.figure])).toEqual([
      ['anna', 'f1'],
      ['bo', undefined],
      ['cy', 'f3'],
    ]);
  });
});
