/**
 * @file   games/mind-games/web/flightRule.test.ts
 * @module games/mind-games/web
 * @brief  The flights and the cards' numbers tell one story, in every released step (DECISIONS O220).
 *
 * Responsibility: over many rounds played with fixed seeds (first choices, visible, hidden and
 *                 per-player switches, All on and off, several moves in one step, steps of one
 *                 move and of many), the wave `./flights` draws between two released views holds
 *                 the rule of 02e §11.1: for each season, the number after the step equals the
 *                 number before, plus the players in the flights landing on it, minus the players
 *                 in the flights leaving it; nothing flies that the numbers do not show, and no
 *                 number changes without its flight. The views are the module's own (./fixtures).
 * Depends on:     vitest, ./fixtures, ./flights
 * Spec:           docs/spec/02e-game-mind-games.md §11.1; docs/DECISIONS.md O220
 */
import { optionsOf, type Choice, type SpectatorView } from '@smg-game/mind-games';
import { describe, expect, it } from 'vitest';

import { spectatorView } from './fixtures.js';
import { waveOf } from './flights.js';
import { shownCounts } from './shownCounts.js';

type Moves = Parameters<typeof spectatorView>[0];
type Cfg = NonNullable<Parameters<typeof spectatorView>[2]>;

// A small seeded generator (mulberry32): the same seed plays the same round.
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A round of `players` players and `n` moves (a first choice, then switches, some hidden by the
// player), one second apart as ../src/fakes plays them.
function roundOf(rand: () => number, players: number, n: number, all: boolean): Moves {
  const pool = optionsOf(all);
  return Array.from({ length: n }, () => {
    const who = `p${String(Math.floor(rand() * players))}`;
    return [who, pool[Math.floor(rand() * pool.length)] ?? 'spring', rand() < 0.3] as const;
  });
}

// The numbers a card shows through one step: at take-off its departures are gone and its arrivals not
// there yet (before − leaving), once every coin has landed they are the view's (before + landing −
// leaving).
function shownViolations(prev: SpectatorView, next: SpectatorView): string[] {
  const flights = waveOf(prev, next, false);
  const takeOff = shownCounts(next.counts, [flights]);
  return optionsOf(next.rules.allOption).flatMap((c: Choice) => {
    const leaving = flights.filter((f) => f.from === c).reduce((s, f) => s + f.count, 0);
    const landed = shownCounts(next.counts, []);
    const ok = takeOff[c] === Math.max(0, prev.counts[c] - leaving) && landed[c] === next.counts[c];
    return ok
      ? []
      : [
          `${c}: shown ${String(takeOff[c])} at take-off, before ${String(prev.counts[c])}, leaving ${String(leaving)}`,
        ];
  });
}

// The rule for one step: each option's change in number is its landings minus its departures.
function violations(prev: SpectatorView, next: SpectatorView): string[] {
  const flights = waveOf(prev, next, false);
  return optionsOf(next.rules.allOption).flatMap((c: Choice) => {
    const landing = flights.filter((f) => f.to === c).reduce((s, f) => s + f.count, 0);
    const leaving = flights.filter((f) => f.from === c).reduce((s, f) => s + f.count, 0);
    const change = next.counts[c] - prev.counts[c];
    return change === landing - leaving
      ? []
      : [`${c}: number ${String(change)}, flights +${String(landing)} -${String(leaving)}`];
  });
}

const CONFIGS: readonly Cfg[] = [
  { switchVisibility: 'visible', allOption: false },
  { switchVisibility: 'hidden', allOption: true },
  { switchVisibility: 'perPlayer', allOption: true },
];

describe('the flights and the cards’ numbers agree in every step (02e §11.1)', () => {
  for (const [ci, cfg] of CONFIGS.entries()) {
    it(`holds for 16 seeded rounds, ${cfg.switchVisibility ?? ''} switches, steps of one and of many moves`, () => {
      const bad: string[] = [];
      for (let seed = 1; seed <= 16; seed++) {
        const rand = seeded(seed * 10 + ci);
        const moves = roundOf(rand, 30, 60, cfg.allOption === true);
        // Cuts: every move on its own (cut i·1000 + 1), or a random stride of several moves.
        const stride = seed % 2 === 0 ? 1 : 1 + Math.floor(rand() * 7);
        let prev = spectatorView(moves, 0, cfg);
        for (let at = stride; at <= moves.length; at += stride) {
          const next = spectatorView(moves, at * 1_000 - 999, cfg);
          for (const v of [...violations(prev, next), ...shownViolations(prev, next)])
            bad.push(`seed ${String(seed)} cut ${String(at)}: ${v}`);
          prev = next;
        }
      }
      expect(bad.slice(0, 5)).toEqual([]);
    }, 120_000);
  }
});
