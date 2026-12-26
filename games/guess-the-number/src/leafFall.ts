/**
 * @file   games/guess-the-number/src/leafFall.ts
 * @module games/guess-the-number
 * @brief  Which numbers a Leaf Fall removes: only numbers still possible from the public answers.
 *
 * Responsibility: the candidate set of a fall (O37). With a shared number and visibility `full`
 *                 every answer is public, so the candidates are the round's range (shown or
 *                 hidden), cut by every higher/lower answer Frost has delivered, without the
 *                 numbers guessed or fallen. With `own` or `numbers`, and in individual mode,
 *                 no answer is public: the candidates are the whole range without the numbers
 *                 guessed or fallen (DECISIONS T111). A fall removes `count` candidates chosen
 *                 uniformly, never a secret, and stops when the candidates would drop below
 *                 `minRemaining` (03 §2.3). One draw method for every range size (S17-5): a
 *                 sparse partial shuffle over the ranks of the free numbers. Every choice comes
 *                 from the DRBG it is given, so the same seed and the same guesses remove the
 *                 same numbers; rounds drawn before S17-5 do not recompute (DECISIONS O320).
 * Depends on:     @smg/game-sdk (ranges, Drbg), @smg/guess-engine (public answers, guessed
 *                 values, the secrets), ./secrets, ./state
 * Used by:        ./specials
 * Spec:           docs/spec/03-seasonal-specials.md §2.3; docs/spec/05-security-threat-model.md §3
 */
import { inRange, rangeSize, type Drbg, type Range } from '@smg/game-sdk';
import { allSecrets, guessedValues, publicGuesses } from '@smg/guess-engine';

import type { Secrets } from './secrets.js';
import type { GtnState } from './state.js';

// The range cut by the answers every player can see (the engine's Frost cut, T111); the whole
// range where none are public.
function publicBounds(state: GtnState, releasedBefore: number): Range {
  let { low, high } = state.range;
  for (const g of publicGuesses(state, releasedBefore)) {
    if (g.feedback === 'higher') low = Math.max(low, g.value + 1);
    if (g.feedback === 'lower') high = Math.min(high, g.value - 1);
  }
  return { low, high };
}

interface Candidates {
  readonly bounds: Range;
  // Numbers inside `bounds` that are not candidates: guessed or fallen.
  readonly out: ReadonlySet<number>;
  // How many candidates there are, the secrets among them included.
  readonly size: number;
}

// Every number still possible: inside the public bounds, not guessed, not fallen.
export function candidatesOf(state: GtnState, releasedBefore: number): Candidates {
  const bounds = publicBounds(state, releasedBefore);
  const out = new Set(
    [...state.removed, ...guessedValues(state)].filter((v) => inRange(bounds, v)),
  );
  return { bounds, out, size: Math.max(0, rangeSize(bounds) - out.size) };
}

// `n` distinct values of `low`..`high` that are not in `excluded` (ascending), uniformly: the
// partial Fisher–Yates shuffle of `pickDistinct` over the ranks 0..(free - 1) of the free
// numbers, kept sparse (only the swapped ranks are stored) so a huge range costs `n` steps,
// then each rank is turned into its number by stepping over the excluded ones below it.
function drawFree(
  pool: { readonly low: number; readonly free: number; readonly excluded: readonly number[] },
  n: number,
  rng: Drbg,
) {
  const { low, free, excluded } = pool;
  const swapped = new Map<number, number>();
  const at = (i: number) => swapped.get(i) ?? i;
  const picked: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const j = i + rng.nextInt(free - i);
    picked.push(at(j));
    swapped.set(j, at(i));
  }
  return picked.map((rank) => {
    let v = low + rank;
    for (const e of excluded) {
      if (e > v) break;
      v += 1;
    }
    return v;
  });
}

// The numbers one fall removes, ascending; none once the candidates are down to the minimum.
export function fallingNumbers(
  state: GtnState,
  secrets: Secrets,
  fall: { readonly count: number; readonly releasedBefore: number },
  rng: Drbg,
): number[] {
  const { bounds, out, size } = candidatesOf(state, fall.releasedBefore);
  const secret = new Set(allSecrets(secrets).filter((v) => inRange(bounds, v) && !out.has(v)));
  const removable = size - secret.size;
  const n = Math.min(fall.count, size - state.specials.minRemaining, removable);
  if (n <= 0) return [];
  const excluded = [...out, ...secret].sort((a, b) => a - b);
  return drawFree({ low: bounds.low, free: removable, excluded }, n, rng).sort((a, b) => a - b);
}
