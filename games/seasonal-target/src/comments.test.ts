/**
 * @file   games/seasonal-target/src/comments.test.ts
 * @module games/seasonal-target
 * @brief  The comment catalogue: counts, distinctness, no digits, no direction word, the picker.
 *
 * Responsibility: every tier has at least 15 distinct lines in every season and a few season
 *                 lines of its own; every trend pool of a tier has at least 4, naming that
 *                 tier's heat and never a hotter (closer) or colder (farther) one; no line
 *                 holds a digit or a direction word (in `closeness` mode the tier is all a
 *                 player may learn); a guess's comment is a line of its tier's or a trend
 *                 pool, the same for the same seed.
 * Depends on:     vitest, @smg/guess-engine (Pool, TIERS, Tier, TrendPool), ./commentLines, ./fakes
 * Spec:           docs/spec/02d-game-seasonal-target.md §7; docs/spec/09-testing-strategy.md §4.1
 */
import { TIERS, type Pool, type Tier, type TrendPool } from '@smg/guess-engine';
import { describe, expect, it } from 'vitest';

import { COMMENT_LINES, stComments } from './commentLines.js';
import { input, Table, targets } from './fakes.js';

const ALL_POOLS = Object.keys(COMMENT_LINES) as (Pool | TrendPool)[];
const POOLS = TIERS;
const TREND_POOLS = ALL_POOLS.filter((p): p is TrendPool => p.includes('.'));
const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
const DIRECTION_WORDS = /\b(north|south|east|west|above|below)\b/i;

// The words that name a tier's heat; a trend line must name its own tier's (comparatives such as
// "warmer" or "cooler" name no state).
const HEAT_WORDS: Record<Tier, RegExp> = {
  wayOff: /way off|wandered|long way/i,
  cold: /\b(cold|chill\w*|frozen|shiver\w*|brr|frost)\b/i,
  cool: /\b(cool|breeze)\b/i,
  warm: /\b(warm|warmth)\b/i,
  hot: /\b(hot|heat|heated|heating)\b/i,
  burning: /\b(burning|blazing|scorching|fire)\b/i,
  justMissed: /\b(missed|beside|brushed|near|nearer)\b/i,
  correct: /(?!)/,
};

describe('comment catalogue', () => {
  it('has every tier, the empty general trend pools and a trend pool per reachable tier', () => {
    expect([...ALL_POOLS].sort()).toEqual(
      [
        ...TIERS,
        'closer',
        'farther',
        ...TIERS.filter((t) => t !== 'correct' && t !== 'wayOff').map((t) => `closer.${t}`),
        ...TIERS.filter((t) => t !== 'correct' && t !== 'justMissed').map((t) => `farther.${t}`),
      ].sort(),
    );
    expect(COMMENT_LINES.closer).toEqual([]);
    expect(COMMENT_LINES.farther).toEqual([]);
  });

  it('has at least 4 distinct trend lines per tier, each true to its tier and its trend', () => {
    for (const pool of TREND_POOLS) {
      const [trend, tier] = pool.split('.') as ['closer' | 'farther', Tier];
      const lines = (COMMENT_LINES[pool] ?? []) as readonly string[];
      expect(lines.length, pool).toBeGreaterThanOrEqual(4);
      expect(new Set(lines).size, pool).toBe(lines.length);
      const own = TIERS.indexOf(tier);
      for (const text of lines) {
        expect(text, `${pool}: ${text}`).toMatch(HEAT_WORDS[tier]);
        for (const t of TIERS) {
          const wrong = trend === 'closer' ? TIERS.indexOf(t) > own : TIERS.indexOf(t) < own;
          if (wrong) expect(text, `${pool}: ${text}`).not.toMatch(HEAT_WORDS[t]);
        }
      }
    }
  });

  it('has at least 15 distinct lines per tier in every season, and season lines', () => {
    for (const pool of POOLS) {
      for (const season of SEASONS) {
        const lines = stComments.linesOf(pool, season);
        expect(lines.length).toBeGreaterThanOrEqual(15);
        expect(new Set(lines).size).toBe(lines.length);
      }
      expect(COMMENT_LINES[pool].filter((l) => typeof l !== 'string').length).toBeGreaterThan(1);
    }
  });

  it('holds no digit and no word about where the target lies', () => {
    for (const pool of ALL_POOLS) {
      for (const line of COMMENT_LINES[pool] ?? []) {
        const text = typeof line === 'string' ? line : line.text;
        expect(text).not.toMatch(/\d/);
        expect(text).not.toMatch(DIRECTION_WORDS);
        expect(text.length).toBeGreaterThan(3);
      }
    }
  });
});

describe('comment picking', () => {
  it('comments a guess from its tier, the same for the same seed', () => {
    const run = () => {
      const inp = input('shared', ['a']);
      const t = new Table(targets(inp, [{ x: 12, y: 10 }]), inp, 3);
      return [
        { x: 4, y: 14 },
        { x: 13, y: 11 },
        { x: 12, y: 10 },
      ].map((g) => {
        const d = t.play('a', g);
        return d.ok
          ? (d.events[0]?.event as { comment: { tier: string; pool: string } }).comment
          : null;
      });
    };
    const comments = run();
    expect(comments.map((c) => c?.tier)).toEqual(['cold', 'justMissed', 'correct']);
    expect(comments[2]?.pool).toBe('correct');
    expect(run()).toEqual(comments);
  });
});
