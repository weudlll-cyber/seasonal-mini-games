/**
 * @file   games/guess-the-number/src/trendLines.ts
 * @module games/guess-the-number
 * @brief  The trend comments of Guess the Number: one set per tier a guess can land in, per trend.
 *
 * Responsibility: data only: for a guess closer (or farther) than the player's last, the lines
 *                 that sit beside the tier badge it got, so each line is true to the tier shown
 *                 AND to the trend ("warmer, but still cold"); at least 4 lines per set. One set
 *                 for every pool the engine's `TrendPool` names (no `closer.wayOff`, no
 *                 `farther.justMissed`: a guess cannot reach them). The same
 *                 tone rules as ./commentLines apply (./comments.test checks every line).
 * Depends on:     @smg/guess-engine (TrendPool)
 * Used by:        ./commentLines
 * Spec:           docs/spec/02-game-guess-the-number.md §6.3
 */
import type { TrendPool } from '@smg/guess-engine';

export const TREND_LINES: Readonly<Record<TrendPool, readonly string[]>> = {
  'closer.cold': [
    'Warmer than before, but still cold.',
    'Closer than last time, though still out in the cold.',
    'Up from the far fields — chilly, but not frozen.',
    'A step in the right direction; the cold has not let go yet.',
    'Better than last time, and still shivering.',
  ],
  'closer.cool': [
    'Warmer, but only cool so far.',
    'Closer than last time — a cool breeze now, not a chill.',
    'Climbing out of the cold into a cool breeze.',
    'Improving: cool now, with warmer days ahead.',
  ],
  'closer.warm': [
    'Warmer than last time, and properly warm now!',
    'Closer — and now it is warm, finally.',
    'That brought some warmth in. Keep going.',
    'Better than before, and pleasantly warm.',
  ],
  'closer.hot': [
    'Warmer again — and now it is hot!',
    'Closer than last time, and hot with it.',
    'That heated up fast. Hot now!',
    'Heating up nicely — hot, and closer than before.',
  ],
  'closer.burning': [
    'Closer than before, and now burning!',
    'That turned the heat all the way up: burning!',
    'Warmer than last time, and it is blazing now.',
    'Much closer — the fire is lit!',
  ],
  'closer.justMissed': [
    'Closer than before, and just missed it!',
    'Nearer than last time — right beside it!',
    'Up close now: you brushed right past it.',
    'Better than before, and agonisingly near.',
  ],
  'farther.wayOff': [
    'Further than last time, and now way off.',
    'That one wandered off past the orchard — way off now.',
    'A step back, and a long way too. The number yawned.',
    'Further away than before — way off now, and nowhere near warm.',
  ],
  'farther.cold': [
    'Further than last time, though only cold, not frozen.',
    'Cooler than before — chilly now.',
    'A step back, and cold now. Brr.',
    'Drifted from the warmth: cold, but not hopeless.',
  ],
  'farther.cool': [
    'Further than last time, but still cool.',
    'Cooler than before, yet still only a gentle breeze.',
    'A step back, but only as far as cool.',
    'Slipped away a little — still within a breeze of it.',
  ],
  'farther.warm': [
    'A step back, but still warm.',
    'Further than last time — still pleasantly warm, though.',
    'Cooled down a bit, yet still warm.',
    'A little further out, but still in the warm.',
  ],
  'farther.hot': [
    'A step back, but still hot!',
    'Further than last time, yet still hot.',
    'Cooled off a little — still hot, though.',
    'Drifted away, but the heat is still on.',
  ],
  'farther.burning': [
    'A step back, but still burning!',
    'Further than last time, though still blazing.',
    'Slipped a touch away — still burning, though.',
    'Cooled a little, but still scorching.',
  ],
};
