/**
 * @file   packages/guess-engine/src/candidates.ts
 * @module guess-engine
 * @brief  The shared parts of a Leaf Fall's candidate set (O37) and the uniform distinct draw.
 *
 * Responsibility: the guesses whose answers every player can see — a shared secret with
 *                 visibility `full`, answered before the Frost cut `releasedBefore` — or none
 *                 (`own`, `numbers`, individual mode: DECISIONS T111); the values guessed so far;
 *                 and `n` distinct ranks, or values of a list, chosen uniformly with the DRBG it is given
 *                 (`pickRanks`, a sparse partial Fisher–Yates shuffle; `pickDistinct` reads a list by it). Which values a game's candidates are, and
 *                 what a public answer rules out, is each game's own (numbers, digits, wires,
 *                 cells).
 * Depends on:     @smg/game-sdk (Drbg), ./state
 * Used by:        ./index, games/* (their Leaf Fall)
 * Spec:           docs/spec/03-seasonal-specials.md §2.3; docs/spec/04-software-architecture.md §4.7
 */
import type { Drbg } from '@smg/game-sdk';

import type { Guess, GuessBase } from './state.js';

// The answers every player can see; none where no answer is public.
export function publicGuesses<V, F>(state: GuessBase<V, F>, releasedBefore: number): Guess<V, F>[] {
  if (state.mode !== 'shared' || state.visibility !== 'full') return [];
  // A held answer counts once Frost delivers it, the same cut as the views' (T111).
  return Object.values(state.players).flatMap((p) =>
    p.guesses.filter((g) => g.receivedAt < releasedBefore),
  );
}

// Every accepted guess's value, player by player.
export const guessedValues = <V, F>(state: GuessBase<V, F>): V[] =>
  Object.values(state.players).flatMap((p) => p.guesses.map((g) => g.value));

// `n` distinct ranks of 0..(size - 1), uniformly: a partial Fisher–Yates shuffle, kept sparse
// (only the swapped ranks are stored) so a huge `size` costs `n` steps, not `size`.
export function pickRanks(size: number, n: number, rng: Drbg): number[] {
  const swapped = new Map<number, number>();
  const at = (i: number) => swapped.get(i) ?? i;
  const picked: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const j = i + rng.nextInt(size - i);
    picked.push(at(j));
    swapped.set(j, at(i));
  }
  return picked;
}

// `n` distinct values from `pool`, uniformly (the ranks of `pickRanks`; `pool` is not changed).
export const pickDistinct = <T>(pool: readonly T[], n: number, rng: Drbg): T[] =>
  pickRanks(pool.length, n, rng).map((rank) => pool[rank] as T);
