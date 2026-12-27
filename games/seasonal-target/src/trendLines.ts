/**
 * @file   games/seasonal-target/src/trendLines.ts
 * @module games/seasonal-target
 * @brief  The trend comments of Seasonal Target: one set per tier a guess can land in, per trend.
 *
 * Responsibility: data only: for a guess closer (or farther) than the player's last, the lines
 *                 that sit beside the tier badge it got, so each line is true to the tier shown
 *                 AND to the trend ("warmer, but still cold"); at least 4 lines per set. One set
 *                 for every pool the engine's `TrendPool` names (no `closer.wayOff`, no
 *                 `farther.justMissed`: a guess cannot reach them). The same tone rules as
 *                 ./commentLines apply (explorer's voice, outdoors, no digit, no direction word;
 *                 ./comments.test checks every line).
 * Depends on:     @smg/guess-engine (TrendPool)
 * Used by:        ./commentLines
 * Spec:           docs/spec/02d-game-seasonal-target.md §7
 */
import type { TrendPool } from '@smg/guess-engine';

export const TREND_LINES: Readonly<Record<TrendPool, readonly string[]>> = {
  'closer.cold': [
    'Warmer than before, but still cold.',
    'Closer, explorer, though the frost has not let go.',
    'A better spot than the last — chilly, but not frozen.',
    'Out of the far meadows, and still shivering.',
  ],
  'closer.cool': [
    'Warmer, but only cool so far.',
    'Closer than before — a cool breeze in the trees now.',
    'Climbing out of the cold into a cool breeze.',
    'Good move: cool now, with warmer days ahead.',
  ],
  'closer.warm': [
    'Closer than before, and properly warm now!',
    'The trail brought some warmth in. Keep going.',
    'A better spot than the last, and pleasantly warm.',
    'Now it is warm, explorer. The map approves.',
  ],
  'closer.hot': [
    'Warmer again — and now it is hot!',
    'Closer than before, and hot with it.',
    'That heated up fast. Hot now, explorer!',
    'Heating up nicely — hot, and closer than before.',
  ],
  'closer.burning': [
    'Closer than before, and now burning!',
    'That turned the heat all the way up: burning!',
    'The trail is blazing now. So close!',
    'Much closer — the fire is lit!',
  ],
  'closer.justMissed': [
    'Closer than before, and just missed it!',
    'Nearer than your last — right beside the prize!',
    'Up close now: you brushed right past it.',
    'Better than before, and agonisingly near.',
  ],
  'farther.wayOff': [
    'Farther than before, and now way off.',
    'That step wandered off through the woods — way off now.',
    'A step back, and a long way too. The map frowns.',
    'Farther than the last one — way off now, and nowhere near warm.',
  ],
  'farther.cold': [
    'Farther than before, though only cold, not frozen.',
    'Cooler than the last one — chilly now.',
    'A step back, and cold now. Brr.',
    'Drifted from the warmth: cold, but not hopeless.',
  ],
  'farther.cool': [
    'Farther than before, but still cool.',
    'Cooler than the last one, yet still only a gentle breeze.',
    'A step back, but only as far as cool.',
    'Slipped away a little — still within a breeze of the prize.',
  ],
  'farther.warm': [
    'A step back, but still warm.',
    'Farther than before — still pleasantly warm, though.',
    'Cooled down a bit, yet still warm.',
    'A little farther out, but still in the warm.',
  ],
  'farther.hot': [
    'A step back, but still hot!',
    'Farther than before, yet still hot.',
    'Cooled off a little — still hot, though.',
    'Drifted away, but the heat is still on.',
  ],
  'farther.burning': [
    'A step back, but still burning!',
    'Farther than before, though still blazing.',
    'Slipped a touch away — still burning, though.',
    'Cooled a little, but still scorching.',
  ],
};
