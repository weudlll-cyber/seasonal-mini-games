/**
 * @file   games/bomb-defusal/src/commentLines.test.ts
 * @module games/bomb-defusal
 * @brief  The comment catalogue: enough distinct lines per pool, no digits, nothing revealing.
 *
 * Responsibility: at least 15 general lines per tier, at least 4 per trend set (closer or
 *                 farther, per tier), every line distinct, no digit, no wire colour (a colour
 *                 could hint at the secret), a few season lines per tier; each trend line names
 *                 its own tier's heat and never a hotter one (closer) or colder one (farther)
 *                 than the badge; a guess's comment is a line of its tier (or a trend line) and
 *                 reproducible from the round's DRBG.
 * Depends on:     vitest, @smg/guess-engine, ./commentLines, ./fakes
 * Spec:           docs/spec/02c-game-bomb-defusal.md §7; docs/spec/02-game-guess-the-number.md §6.3
 */
import { commentPicker, TIERS, type Pool, type Tier, type TrendPool } from '@smg/guess-engine';
import { describe, expect, it } from 'vitest';

import { COMMENT_LINES } from './commentLines.js';
import { input, Table } from './fakes.js';
import { PALETTE } from './wires.js';

const ALL = Object.keys(COMMENT_LINES) as Pool[];
const TREND_POOLS = ALL.filter((p): p is TrendPool => p.includes('.'));
const text = (line: (typeof COMMENT_LINES)[Pool][number]) =>
  typeof line === 'string' ? line : line.text;

// The words that name a tier's heat; a trend line must name its own tier's (comparatives such as
// "warmer" or "cooler" name no state).
const HEAT_WORDS: Record<Tier, RegExp> = {
  wayOff: /way off|loud|fireworks|square one/i,
  cold: /\b(cold|chill\w*|frozen)\b/i,
  cool: /\b(cool|breeze)\b/i,
  warm: /\b(warm|warmth)\b/i,
  hot: /\b(hot|heat|sizzl\w*)\b/i,
  burning: /\b(burning|blazing|fire)\b/i,
  justMissed: /\b(near|whisker|edge|finish)\b/i,
  correct: /(?!)/,
};

describe('the comment catalogue', () => {
  it('has at least 15 general lines and a season line in every tier', () => {
    for (const pool of TIERS) {
      const lines = COMMENT_LINES[pool];
      expect(lines.filter((l) => typeof l === 'string').length).toBeGreaterThanOrEqual(15);
      expect(lines.some((l) => typeof l !== 'string')).toBe(true);
    }
  });

  it('never says "Boom" beside the explosion answer, which says it already', () => {
    const lines = [...COMMENT_LINES.wayOff, ...COMMENT_LINES['farther.wayOff']].map(text);
    expect(lines.filter((l) => /boom/i.test(l))).toEqual([]);
  });

  it('has distinct lines without digits or wire colours', () => {
    const all = ALL.flatMap((p) => COMMENT_LINES[p].map(text));
    expect(new Set(all).size).toBe(all.length);
    const colour = new RegExp(`\\b(${PALETTE.join('|')})\\b`, 'i');
    for (const line of all) {
      expect(line).not.toMatch(/\d/);
      expect(line).not.toMatch(colour);
    }
  });

  it('gives each answer a line of its tier, the same from the same seed', () => {
    const picker = commentPicker(COMMENT_LINES);
    const play = () => {
      const t = new Table(
        { mode: 'shared', value: ['red', 'blue', 'yellow', 'white'] },
        input('shared', ['a']),
      );
      t.play('a', ['blue', 'red', 'yellow', 'white']);
      t.play('a', ['red', 'blue', 'green', 'white']);
      return t.state.players.a?.guesses.map((g) => g.comment) ?? [];
    };
    const comments = play();
    expect(comments).toEqual(play());
    const [boom, burning] = comments;
    expect(picker.linesOf('wayOff', 'autumn')).toContain(boom?.text);
    expect(burning?.tier).toBe('burning');
  });
});

describe('the trend sets', () => {
  it('has at least 4 lines per reachable tier and no general trend pool', () => {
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
});
