/**
 * @file   games/safecracker/src/trendLines.ts
 * @module games/safecracker
 * @brief  The trend comments of the safe: one set per tier a code can land in, per trend.
 *
 * Responsibility: data only: for a code closer (or farther) than the player's last, the lines
 *                 that sit beside the tier it got, so each line is true to the tier shown AND to
 *                 the trend ("warmer, but still cold"); at least 4 lines per set, one for every
 *                 pool the engine's `TrendPool` names. The same tone rules as ./commentLines
 *                 apply: friendly, no digit, nothing about which digits or places are right
 *                 (./comments.test checks every line).
 * Depends on:     @smg/guess-engine (TrendPool)
 * Used by:        ./commentLines
 * Spec:           docs/spec/02b-game-safecracker.md §6; docs/spec/02-game-guess-the-number.md §6.3
 */
import type { TrendPool } from '@smg/guess-engine';

export const TREND_LINES: Readonly<Record<TrendPool, readonly string[]>> = {
  'closer.cold': [
    'More clicks than last time, though the lock is still cold.',
    'A little warmer, but the safe is still frosty.',
    'The dial loosened a touch, yet the chill remains.',
    'Closer than before, with plenty of cold left in the steel.',
  ],
  'closer.cool': [
    'Warmer than last time, and now the lock is merely cool.',
    'The tumblers stir more eagerly now, like a cool morning breeze.',
    'Better than your last try — a cool breeze through the vault.',
    'The dial is loosening up: cool now, and improving.',
  ],
  'closer.warm': [
    'Warmer than last time, and the steel feels warm to the touch.',
    'The lock feels warm now, and still improving.',
    'Closer than before, with a pleasant warmth in the handle.',
    'The tumblers lean in now, warm and curious.',
  ],
  'closer.hot': [
    'Closer than last time, and the lock is running hot!',
    'Now the dial is hot under your fingers.',
    'That heated things up in a hurry — hot now!',
    'Better than before, and the tumblers are buzzing with heat.',
  ],
  'closer.burning': [
    'Closer than before, and the lock is burning!',
    'The handle is almost too hot to hold: burning!',
    'Blazing now — and closer than your last try.',
    'The vault is glowing: burning hot, and still climbing.',
  ],
  'closer.justMissed': [
    'Closer than before, and the door nearly swings open!',
    'Up from your last try to a hair away from the click.',
    'The tumblers all but fell into place — so, so near.',
    'Better than before, and the safe is holding on by a thread.',
  ],
  'farther.wayOff': [
    'Colder than before, and now the safe has gone way off.',
    'That undid your progress and then some — the lock is fast asleep again.',
    'A step back, and a long one. The vault yawns.',
    'Way off again: the safe barely noticed that one.',
  ],
  'farther.cold': [
    'Colder than last time, with the frost creeping back in.',
    'The lock cooled off — cold, but not dead to the world.',
    'A step back into the chill. Shake the dial and go again.',
    'Fewer clicks than before; the safe is only cold now.',
  ],
  'farther.cool': [
    'Cooler than last time, but still only a breeze.',
    'A step back, though the lock is still cool.',
    'The dial stiffened a little; cool is all you get this time.',
    'Slipped back to a cool breeze — nothing lost for good.',
  ],
  'farther.warm': [
    'A step back, though the lock is still warm.',
    'Cooler than last time, yet the steel still holds some warmth.',
    'The dial stiffened a bit, but warm is still warm.',
    'You slid back a little, with the warmth hanging on.',
  ],
  'farther.hot': [
    'A step back, but the lock is still running hot!',
    'Cooler than last time, yet the dial is still hot.',
    'The heat dipped a little, though it is hot in there still.',
    'A small slip, and the vault is still hot.',
  ],
  'farther.burning': [
    'A step back, but the lock is still burning!',
    'Cooler than last time, yet the handle still scorches.',
    'The blaze dipped a little. Still burning, though.',
    'You lost a little ground, and the vault still glows.',
  ],
};
