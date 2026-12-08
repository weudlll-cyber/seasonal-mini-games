/**
 * @file   games/seasonal-target/src/leafFall.ts
 * @module games/seasonal-target
 * @brief  Which cells a Leaf Fall removes: only cells where the target can still be (O37).
 *
 * Responsibility: the candidate cells of a fall (02d §8.3): inside the current target area
 *                 (shared) or inside at least one player's area (individual), not fallen, no
 *                 secret, guessed by no one. No answer is public in this game: another player
 *                 sees a guess's heat alone, never its tile (O213 M5), so no answer narrows
 *                 the candidates in any mode or visibility (before, a shared target with `full`
 *                 kept only cells answering every delivered guess as the target did, O43; the
 *                 fallen cells would now tell what others' answers were). A fall removes
 *                 `count` candidates uniformly with the DRBG it is given, and only as many as
 *                 leave `minCellsLeft` candidates.
 * Depends on:     @smg/game-sdk (Drbg), @smg/guess-engine (guessed values, the distinct draw,
 *                 the secrets), ./geometry, ./secrets, ./state
 * Used by:        ./specials, ./leafFall.test
 * Spec:           docs/spec/02d-game-seasonal-target.md §8.3; docs/spec/05-security-threat-model.md §3.1
 */
import type { Drbg } from '@smg/game-sdk';
import { allSecrets, guessedValues, pickDistinct } from '@smg/guess-engine';

import { cellKey, cellsOf, inArea, wholeMap, type Cell } from './geometry.js';
import { cellOf, type Secrets } from './secrets.js';
import type { StState } from './state.js';

// The areas a candidate may lie in: the shared one, or every player's own.
const areasOf = (state: StState) =>
  state.mode === 'shared' ? [state.area] : Object.values(state.players).map((p) => p.area);

// Every candidate cell of a fall, row by row (02d §8.3 rules 1–3).
export function candidatesOf(state: StState, secrets: Secrets): Cell[] {
  const out = new Set(
    [...state.fallen, ...guessedValues(state), ...allSecrets(secrets).map(cellOf)].map(cellKey),
  );
  const areas = areasOf(state);
  // The whole map, row by row; a cell counts once even where individual areas overlap.
  return cellsOf(wholeMap(state.map)).filter(
    (c) => !out.has(cellKey(c)) && areas.some((a) => inArea(a, c)),
  );
}

// The cells one fall removes, row by row; none once the candidates are down to the minimum.
export function fallingCells(
  state: StState,
  secrets: Secrets,
  fall: { readonly count: number },
  rng: Drbg,
): Cell[] {
  const pool = candidatesOf(state, secrets);
  const n = Math.min(fall.count, pool.length - state.specials.minCellsLeft);
  if (n <= 0) return [];
  return pickDistinct(pool, n, rng).sort((a, b) => cellKey(a) - cellKey(b));
}
