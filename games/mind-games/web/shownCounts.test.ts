/**
 * @file   games/mind-games/web/shownCounts.test.ts
 * @module games/mind-games/web
 * @brief  The numbers on the cards hold back the players whose coins are still in the air (O220).
 *
 * Responsibility: ./shownCounts: no coin in the air shows the view's counts; a wave in the air takes
 *                 its flights' players off the cards they land on, and gives the departures at
 *                 once; two waves in the air take both; a number never goes below 0.
 * Depends on:     vitest, ./fixtures, ./flights, ./shownCounts
 * Spec:           docs/spec/02e-game-mind-games.md §11.1; docs/DECISIONS.md O220
 */
import { describe, expect, it } from 'vitest';

import { spectatorView } from './fixtures.js';
import { waveOf } from './flights.js';
import { shownCounts } from './shownCounts.js';

const VISIBLE = { switchVisibility: 'visible' } as const;
const MOVES = [
  ['anna', 'summer'],
  ['bo', 'summer'],
  ['anna', 'winter'],
] as const;

describe('the numbers shown while coins fly (02e §11.1, O220)', () => {
  it('shows the view’s counts with nothing in the air', () => {
    const view = spectatorView(MOVES, 5_500, VISIBLE);
    expect(shownCounts(view.counts, [])).toEqual(view.counts);
  });

  it('lets a card give up its departure at take-off and get its arrival only on landing', () => {
    const before = spectatorView(MOVES, 1_500, VISIBLE);
    const after = spectatorView(MOVES, 2_500, VISIBLE);
    // Anna's switch summer → winter: summer 2 → 1 at once, winter 0 → 1 when her coin lands.
    const wave = waveOf(before, after, false);
    expect(after.counts).toMatchObject({ summer: 1, winter: 1 });
    expect(shownCounts(after.counts, [wave])).toMatchObject({ summer: 1, winter: 0 });
    expect(shownCounts(after.counts, [])).toMatchObject({ summer: 1, winter: 1 });
  });

  it('holds back every wave in the air, and never shows a number below 0', () => {
    const view = spectatorView(MOVES, 2_500, VISIBLE);
    const wave = waveOf(spectatorView(MOVES, 1_500, VISIBLE), view, false);
    const shown = shownCounts(view.counts, [wave, wave, wave]);
    expect(shown.winter).toBe(0);
    expect(Object.values(shown).every((n) => n >= 0)).toBe(true);
  });
});
