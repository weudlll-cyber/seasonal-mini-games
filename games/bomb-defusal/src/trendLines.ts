/**
 * @file   games/bomb-defusal/src/trendLines.ts
 * @module games/bomb-defusal
 * @brief  The trend comments of the bomb: one set per tier a sequence can land in, per trend.
 *
 * Responsibility: data only: for a sequence closer (or farther) than the player's last, the
 *                 lines that sit beside the tier it got, so each line is true to the tier shown
 *                 AND to the trend ("warmer, but still cold"); at least 4 lines per set, one for
 *                 every pool the engine's `TrendPool` names. The same tone rules as
 *                 ./commentLines apply: friendly, no digit, no wire colour, nothing about which
 *                 wire or place is right, and no "Boom" beside the explosion answer, which says
 *                 it already (./commentLines.test checks every line).
 * Depends on:     @smg/guess-engine (TrendPool)
 * Used by:        ./commentLines
 * Spec:           docs/spec/02c-game-bomb-defusal.md §7; docs/spec/02-game-guess-the-number.md §6.3
 */
import type { TrendPool } from '@smg/guess-engine';

export const TREND_LINES: Readonly<Record<TrendPool, readonly string[]>> = {
  'closer.cold': [
    'Further than last time, but the bomb is still cold.',
    'A better snip than before, though the bomb is still chilly.',
    'Warmer than last time, but still in the chill.',
    'The fuse noticed, but the chill has not left yet.',
  ],
  'closer.cool': [
    'Better than last time, and now a cool breeze around the wires.',
    'Warmer than before, though only cool so far.',
    'Steady progress: cool now, and climbing.',
    'The bomb shifts in its seat — cool, and closer than before.',
  ],
  'closer.warm': [
    'Better than last time, and warm now!',
    'The wires feel warm to you.',
    'Closer than before, with a nice warmth in the pliers.',
    'A real step forward — warm now, and heading up.',
  ],
  'closer.hot': [
    'Further than last time, and hot now!',
    'The fuse is sizzling: hot, and closer than before.',
    'Things heated up fast — hot now!',
    'A better sequence than before, and the bomb is hot to the touch.',
  ],
  'closer.burning': [
    'Closer than before, and now burning!',
    'The fuse is blazing, and better than last time.',
    'Much better than last time: burning hot.',
    'The timer sweats now: burning, and closer than before.',
  ],
  'closer.justMissed': [
    'Closer than last time — a whisker from a clean defuse!',
    'Better than last time, and the bomb is holding its breath: so near!',
    'Up from your last try to the very edge of a defuse.',
    'Better than before, and painfully near the finish.',
  ],
  'farther.wayOff': [
    'A step back, and a loud one — the bomb is back in charge.',
    'Worse than last time, and way off: smoke and sparks to show for it.',
    'That undid your progress, with fireworks.',
    'Back to square one, with soot on the pliers.',
  ],
  'farther.cold': [
    'Further from the finish than last time — cold now, but not hopeless.',
    'Your last sequence went further. This one is merely cold.',
    'The bomb regained some ground: cold, but still ticking along.',
    'A slip back into the chill. Steady hands.',
  ],
  'farther.cool': [
    'A step back, but only to cool.',
    'Not as far as last time, yet still a cool breeze.',
    'The fuse cooled off a little — still cool, though.',
    'A small stumble, and the wires are still cool.',
  ],
  'farther.warm': [
    'A step back, though still warm.',
    'Not as good as last time, but the wires are still warm.',
    'The bomb gained a little ground — still warm, though.',
    'A small stumble, with the warmth still hanging on.',
  ],
  'farther.hot': [
    'A step back, but still hot!',
    'Not as far as last time, yet the fuse still sizzles.',
    'Cooled a little, though it is hot in here still.',
    'A small slip, and the bomb is still hot.',
  ],
  'farther.burning': [
    'A step back, but still burning!',
    'Not as far as last time — and still blazing.',
    'The fuse flickered, but it is still burning.',
    'A touch of ground lost, with the fire still roaring.',
  ],
};
