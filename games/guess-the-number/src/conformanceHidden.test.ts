/**
 * @file   games/guess-the-number/src/conformanceHidden.test.ts
 * @module games/guess-the-number
 * @brief  The registry's conformance run again with the range hidden (`rangeVisible: false`).
 *
 * Responsibility: the platform's conformance suite plays the game's kit, whose round shows its
 *                 range; this plays the same kit with the range hidden, in each secret mode, and
 *                 holds P2 (no decision, event, player or spectator view carries a sentinel
 *                 secret while the round runs, the result holds each) and P3 (every view
 *                 validates against its schema) for random streams of guesses.
 * Depends on:     vitest, fast-check, @smg/game-sdk, ./conformance, ./module
 * Spec:           docs/spec/09-testing-strategy.md §3 P2, P3
 */
import type { SecretMode } from '@smg/game-sdk';
import { roundRng } from '@smg/game-sdk/crypto';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { gtnConformance as kit } from './conformance.js';
import { guessTheNumber as module } from './module.js';

const PLAYERS = ['p1', 'p2', 'p3'];
const RNG = roundRng(new Uint8Array(32).fill(9));
const stream = fc.array(fc.tuple(fc.integer({ min: 0, max: 2 }), fc.integer()), { maxLength: 40 });

function hiddenInput(mode: SecretMode) {
  const input = kit.input(mode, PLAYERS);
  return { ...input, config: { ...input.config, rangeVisible: false } };
}

describe('guess the number: conformance with the range hidden', () => {
  for (const mode of module.meta.secretModes) {
    it(`P2 and P3 hold in ${mode} mode`, async () => {
      const input = hiddenInput(mode);
      expect(input.config.rangeVisible).toBe(false);
      const { secrets, marks } = kit.sentinels(input);
      const leaks = (value: unknown): string[] =>
        marks.filter((m) => JSON.stringify(value).includes(m));
      const all = { releasedBefore: Infinity };
      await fc.assert(
        fc.property(stream, (actions) => {
          let state = module.createRound(input);
          for (const [k, [p, n]] of actions.entries()) {
            const action = kit.action(n);
            const playerId = PLAYERS[p] ?? 'p1';
            const act = { playerId, receiveSeq: k + 1, receivedAt: k * 1_000, action };
            const code = module.validate(state, playerId, action);
            const ctx = { now: act.receivedAt, cooldownMs: 3_000, secrets, rng: RNG };
            const decision =
              code === null ? module.decide(state, act, ctx) : ({ ok: false, code } as const);
            expect(leaks(decision)).toEqual([]);
            if (!decision.ok) continue;
            for (const e of decision.events) state = module.evolve(state, e.event);
            const spectator = module.views.spectator(state, all);
            const players = PLAYERS.map((id) => module.views.player(state, id, all));
            expect(leaks([spectator, players])).toEqual([]);
            expect(module.viewSchemas.spectator.safeParse(spectator).success).toBe(true);
            for (const v of players)
              expect(module.viewSchemas.player.safeParse(v).success).toBe(true);
          }
          const result = module.views.result(state, secrets);
          expect(module.viewSchemas.result.safeParse(result).success).toBe(true);
          expect(leaks(result)).toEqual([...marks]);
        }),
        { numRuns: 100 },
      );
    });
  }
});
