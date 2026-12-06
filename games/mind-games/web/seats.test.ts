/**
 * @file   games/mind-games/web/seats.test.ts
 * @module games/mind-games/web
 * @brief  The name chips around the table's rim: colours, the viewer's chip, "+N more", places.
 *
 * Responsibility: the chip's colour comes from the seat the delayed view shows (a first choice,
 *                 a visible switch, never a hidden one); the viewer's chip is first and shows their
 *                 own live choice; where the rim holds fewer chips than there are players the
 *                 last place is "+N more"; the places spread evenly from the bottom middle and
 *                 the capacity follows the rim's length.
 * Depends on:     vitest, ./seats, ./fixtures
 * Spec:           docs/spec/02e-game-mind-games.md §6.1, §11
 */
import type { Choice } from '@smg-game/mind-games';
import { describe, expect, it } from 'vitest';

import { names, spectatorView } from './fixtures.js';
import { capacityOf, placeOf, rimLength, rimOf } from './seats.js';

// anna at 0 s, bo at 1 s, anna switches (visible round) at 2 s, cy at 3 s; the cut shows all.
const MOVES = [
  ['anna', 'summer'],
  ['bo', 'winter'],
  ['anna', 'autumn'],
  ['cy', 'winter'],
] as const;

// The round's roster as the names carry it: those who have chosen (the viewer 'me' is not in it).
const crew = Object.fromEntries(Object.entries(names).filter(([k]) => k !== 'me'));

const rim = (capacity: number, viewerKey: string | null = null, own: Choice | null = null) =>
  rimOf({
    view: spectatorView(MOVES, Infinity, { switchVisibility: 'visible' }),
    viewerKey,
    own,
    names: viewerKey === 'me' && own !== null ? names : crew,
    capacity,
  });

describe('the chips around the rim (02e §11)', () => {
  it('colours each chip with the choice the feed shows for the player', () => {
    const { chips, more } = rim(10);
    expect(chips.map((c) => [c.name, c.choice])).toEqual([
      ['Anna', 'autumn'],
      ['Bo', 'winter'],
      ['Cy', 'winter'],
    ]);
    expect(more).toBe(0);
  });

  it('shows no switch the feed hides: a hidden switch keeps the first colour', () => {
    const hidden = [
      ['anna', 'summer'],
      ['anna', 'autumn', true],
    ] as const;
    const view = spectatorView(hidden, Infinity);
    const { chips } = rimOf({
      view,
      viewerKey: null,
      own: null,
      names: { anna: 'Anna' },
      capacity: 5,
    });
    expect(chips.map((c) => [c.name, c.choice])).toEqual([['Anna', 'summer']]);
    // The counts do carry the switch, the chip does not.
    expect(view.counts.autumn).toBe(1);
  });

  it('seats the whole roster from the start, neutral until the feed shows a first choice', () => {
    const view = spectatorView([['anna', 'summer']], Infinity);
    const { chips, more } = rimOf({ view, viewerKey: 'me', own: null, names, capacity: 10 });
    // The viewer first (in the roster, not yet chosen), the seated player coloured, the rest neutral.
    expect(chips.map((c) => [c.name, c.choice])).toEqual([
      ['Me', null],
      ['Anna', 'summer'],
      ['Bo', null],
      ['Cy', null],
    ]);
    expect(more).toBe(0);
  });
});

describe('the viewer and the rim’s capacity (02e §11)', () => {
  it('puts the viewer first, solid, with their own live choice', () => {
    const { chips } = rim(10, 'bo', 'all');
    expect(chips[0]).toMatchObject({ name: 'Bo', own: true, choice: 'all', angle: 0 });
    expect(chips.filter((c) => c.own)).toHaveLength(1);
    expect(chips.map((c) => c.name)).toEqual(['Bo', 'Anna', 'Cy']);
  });

  it('keeps a viewer who has not chosen out of the rim, then shows them once they do', () => {
    expect(rim(10, 'me').chips.some((c) => c.own)).toBe(false);
    expect(rim(10, 'me', 'spring').chips[0]).toMatchObject({ name: 'Me', own: true });
  });

  it('ends with "+N more" when the rim holds fewer chips than there are players', () => {
    // Three players fit three places; four places' worth of players do not.
    expect(rim(3, 'cy', 'winter').more).toBe(0);
    const four = rimOf({
      view: spectatorView([...MOVES, ['dee', 'spring']], Infinity, { switchVisibility: 'visible' }),
      viewerKey: 'cy',
      own: 'winter',
      names: crew,
      capacity: 3,
    });
    // Three places: two chips and the "+N more" one.
    expect(four.chips.map((c) => c.name)).toEqual(['Cy', 'Anna']);
    expect(four.more).toBe(2);
    // The viewer's chip is always there, also on the smallest rim.
    expect(rim(1, 'cy', 'winter').chips.map((c) => c.name)).toEqual(['Cy']);
  });
});

describe('the chips’ places (02e §11)', () => {
  it('spreads the chips evenly from the bottom middle', () => {
    const { chips } = rim(4);
    expect(chips.map((c) => c.angle)).toEqual([0, 120, 240]);
    expect(placeOf(0)).toEqual({ x: 50, y: 100 });
    const left = placeOf(90);
    expect(left.x).toBeCloseTo(0);
    expect(left.y).toBeCloseTo(50);
  });

  it('holds as many chips as the rim is long', () => {
    expect(rimLength(200, 200)).toBeCloseTo(Math.PI * 200, 0);
    expect(capacityOf(800, 300)).toBeGreaterThan(capacityOf(400, 200));
    expect(capacityOf(10, 10)).toBe(1);
  });
});
