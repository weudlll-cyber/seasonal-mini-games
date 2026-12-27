/**
 * @file   games/safecracker/src/comments.test.ts
 * @module games/safecracker
 * @brief  The safe's comment catalogue: sizes, tone rules, season lines, reproducible picks.
 *
 * Responsibility: every tier has at least 15 lines for every round and a few of a season's own,
 *                 every trend set (closer or farther, per tier) at least 4, each naming its own
 *                 tier's heat and never a hotter one (closer) or colder one (farther) than the
 *                 badge; no line has a digit or repeats within its pool or across pools; a
 *                 season's lines appear only in its rounds; the same seed gives the same
 *                 comments, another seed other ones.
 * Depends on:     vitest, @smg/guess-engine (picker, tiers), ./commentLines, ./fakes
 * Spec:           docs/spec/02b-game-safecracker.md §6; docs/spec/02-game-guess-the-number.md §6.3
 */
import { commentPicker, TIERS, type Pool, type Tier, type TrendPool } from '@smg/guess-engine';
import { describe, expect, it } from 'vitest';

import { COMMENT_LINES } from './commentLines.js';
import { input, shared, Table } from './fakes.js';

const ALL = Object.keys(COMMENT_LINES) as Pool[];
const TREND_POOLS = ALL.filter((p): p is TrendPool => p.includes('.'));
const text = (l: string | { readonly text: string }) => (typeof l === 'string' ? l : l.text);

// The words that name a tier's heat; a trend line must name its own tier's (comparatives such as
// "warmer" or "cooler" name no state).
const HEAT_WORDS: Record<Tier, RegExp> = {
  wayOff: /way off|long one|fast asleep/i,
  cold: /\b(cold|chill\w*|frozen|frost\w*)\b/i,
  cool: /\b(cool|breeze)\b/i,
  warm: /\b(warm|warmth)\b/i,
  hot: /\b(hot|heat|heated)\b/i,
  burning: /\b(burning|blazing|blaze|scorches|glow\w*)\b/i,
  justMissed: /\b(nearly|near|hair|thread|all but)\b/i,
  correct: /(?!)/,
};

describe('the catalogue', () => {
  it('has at least 15 general lines and some season lines in every tier', () => {
    for (const pool of TIERS) {
      const lines = COMMENT_LINES[pool];
      expect(lines.filter((l) => typeof l === 'string').length, pool).toBeGreaterThanOrEqual(15);
      expect(lines.filter((l) => typeof l !== 'string').length, pool).toBeGreaterThanOrEqual(2);
    }
  });

  it('has a trend set of at least 4 lines per reachable tier and no general trend pool', () => {
    expect(TREND_POOLS).toHaveLength(12);
    expect(ALL).toHaveLength(TIERS.length + 12);
    for (const pool of TREND_POOLS)
      expect(COMMENT_LINES[pool].length, pool).toBeGreaterThanOrEqual(4);
  });

  it('has trend lines true to their tier and their trend', () => {
    for (const pool of TREND_POOLS) {
      const [trend, tier] = pool.split('.') as ['closer' | 'farther', Tier];
      const own = TIERS.indexOf(tier);
      for (const line of COMMENT_LINES[pool].map(text)) {
        expect(line, `${pool}: ${line}`).toMatch(HEAT_WORDS[tier]);
        for (const t of TIERS) {
          const wrong = trend === 'closer' ? TIERS.indexOf(t) > own : TIERS.indexOf(t) < own;
          if (wrong) expect(line, `${pool}: ${line}`).not.toMatch(HEAT_WORDS[t]);
        }
      }
    }
  });

  it('has no digits and no repeated line anywhere', () => {
    const all = ALL.flatMap((pool) => COMMENT_LINES[pool].map(text));
    expect(all.filter((t) => /\d/.test(t))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
  });

  it('offers a season’s own lines only in its rounds', () => {
    const { linesOf } = commentPicker(COMMENT_LINES);
    expect(linesOf('wayOff', 'winter')).toContain('The lock is as frozen as the pond.');
    expect(linesOf('wayOff', 'summer')).not.toContain('The lock is as frozen as the pond.');
  });
});

describe('the round’s comments', () => {
  it('are the same for the same seed and differ for another', () => {
    const lines = (seedByte: number) => {
      const t = new Table(shared('1123'), input('shared', ['a']), seedByte);
      for (const v of ['4567', '1000', '1300', '1320', '1312', '1132', '1124', '1123'])
        t.play('a', v);
      return t.state.players.a?.guesses.map((g) => g.comment?.text);
    };
    expect(lines(1)).toEqual(lines(1));
    expect(lines(1)).not.toEqual(lines(2));
    expect(lines(1)).toHaveLength(8);
  });
});
