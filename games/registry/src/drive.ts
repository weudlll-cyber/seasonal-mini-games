/**
 * @file   games/registry/src/drive.ts
 * @module games/registry
 * @brief  The one step the conformance suites run a game module through.
 *
 * Responsibility: validate, decide, fold the events (the order the round engine runs them) and
 *                 check P4 on the way: a refused action leaves the state as it was. Also the
 *                 three players and the fixed-seed RNG both suites share.
 * Depends on:     vitest, @smg/game-sdk
 * Used by:        ./conformance.test, ./phased.conformance.test
 * Spec:           docs/spec/09-testing-strategy.md §3 (P4)
 */
import type { Decision, GameModule, RoundRng } from '@smg/game-sdk';
import { roundRng } from '@smg/game-sdk/crypto';
import { expect } from 'vitest';

export const PLAYERS = ['p1', 'p2', 'p3'];
// The secrets are given directly; the round's DRBG still draws what else a game picks.
export const RNG: RoundRng = roundRng(new Uint8Array(32).fill(9));

export interface Turn<A> {
  readonly playerId: string;
  readonly action: A;
  // The 1-based order of arrival and its time in ms.
  readonly seq: number;
  readonly at: number;
  readonly cooldownMs: number;
}

export interface Driven<S, E> {
  readonly decision: Decision<E>;
  // The state after the decision's events, or the unchanged state after a refusal.
  readonly state: S;
}

export function drive<S, A, E, Cfg, Sec>(
  module: GameModule<S, A, E, Cfg, Sec>,
  state: S,
  secrets: Sec,
  turn: Turn<A>,
): Driven<S, E> {
  const before = structuredClone(state);
  const code = module.validate(state, turn.playerId, turn.action);
  const act = {
    playerId: turn.playerId,
    receiveSeq: turn.seq,
    receivedAt: turn.at,
    action: turn.action,
  };
  const ctx = { now: turn.at, cooldownMs: turn.cooldownMs, secrets, rng: RNG };
  const decision: Decision<E> =
    code === null ? module.decide(state, act, ctx) : { ok: false, code };
  if (!decision.ok) {
    expect(state).toEqual(before);
    return { decision, state };
  }
  return { decision, state: decision.events.reduce((s, e) => module.evolve(s, e.event), state) };
}
