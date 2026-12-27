/**
 * @file   packages/domain/src/round/seasonOn.ts
 * @module domain/round
 * @brief  Whether a round's season special is on, and Frost's delay.
 *
 * Responsibility: the two reads of the round state that scheduling (./specials), the guess
 *                 rule (./guess) and the inactivity deadlines (./inactivity) all need, kept
 *                 apart from the specials' firing so none of them imports the others (03 §2.4).
 * Depends on:     ./types
 * Used by:        ./specials, ./guess, ./inactivity, ../index, apps/server (round)
 * Spec:           docs/spec/03-seasonal-specials.md §2.4
 */
import type { RoundState } from './types.js';

// True when the round's special setting is on and the round is of this season.
export function seasonOn<S, Cfg>(
  state: RoundState<S, Cfg>,
  season: RoundState<S, Cfg>['season'],
): boolean {
  return state.config.specialOn && state.season === season;
}

// Frost's delay when this round is a winter round with its special on, else null.
export function frostDelay<S, Cfg>(state: RoundState<S, Cfg>): number | null {
  return seasonOn(state, 'winter') ? state.config.specials.frostDelayMs : null;
}
