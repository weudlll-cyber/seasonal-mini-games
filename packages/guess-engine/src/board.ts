/**
 * @file   packages/guess-engine/src/board.ts
 * @module guess-engine
 * @brief  The round screen's board (O208): one row per player, best first, with the viewer's own
 *         row named apart so the screen can pin it.
 *
 * Responsibility: from the guesses Frost has let go, each roster player's row: the number of
 *                 tries, the solve's place, and the best guess where the viewer may see its
 *                 answer (their own row always; every row only under `full` in shared mode,
 *                 02 §6.2). The order: solved players first in solve order; then, where the
 *                 viewer sees the answers, by the game's score of the best guess (higher first,
 *                 the earlier guess on a tie); then everyone else by their first guess; players
 *                 without a guess last, in roster order. Where the answers are hidden the order
 *                 uses only what the viewer may see (solves and who guessed first), so the order
 *                 itself tells nothing about a hidden answer. The game names its score and its
 *                 solve (`BoardRank`); nothing here knows a secret.
 * Depends on:     zod, @smg/game-sdk (ViewCtx), ./state, ./tiers
 * Used by:        ./index, games/* (their player and spectator views)
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1; docs/spec/04-software-architecture.md §4.7
 */
import type { ViewCtx } from '@smg/game-sdk';
import { z, type ZodType } from 'zod';

import type { Guess, GuessBase } from './state.js';
import { TIERS, type Tier } from './tiers.js';

// The most rows a board carries (the viewer's own row is carried apart as well).
export const BOARD_LIMIT = 200;

// The game's measure of one answered guess: higher is better, null where it tells nothing to
// rank by (Guess The Number without closeness comments has no tier).
export interface BoardRank<V, F> {
  readonly score: (g: Guess<V, F>) => number | null;
  readonly solved: (g: Guess<V, F>) => boolean;
}

interface Row<V, F> {
  readonly playerId: string;
  readonly place: number;
  readonly tries: number;
  readonly solvedPlace: number | null;
  readonly best: {
    readonly receiveSeq: number;
    readonly value: V;
    readonly feedback: F;
    readonly tier: Tier | null;
  } | null;
}

interface Rated<V, F> {
  readonly playerId: string;
  readonly order: number;
  readonly tries: number;
  readonly first: number;
  readonly solvedSeq: number | null;
  readonly best: Guess<V, F> | null;
  readonly score: number | null;
}

// One player's released guesses rated: the solve, the best scored guess (the earlier on a tie).
function rate<V, F>(
  player: {
    readonly playerId: string;
    readonly order: number;
    readonly guesses: readonly Guess<V, F>[];
  },
  ctx: ViewCtx,
  rank: BoardRank<V, F>,
): Rated<V, F> {
  const { playerId, order, guesses } = player;
  const shown = guesses.filter((g) => g.receivedAt < ctx.releasedBefore);
  let best: Guess<V, F> | null = null;
  let score: number | null = null;
  for (const g of shown) {
    const s = rank.solved(g) ? Number.POSITIVE_INFINITY : rank.score(g);
    if (s !== null && (score === null || s > score)) [best, score] = [g, s];
  }
  const solve = shown.find((g) => rank.solved(g));
  return {
    playerId,
    order,
    tries: guesses.length,
    first: guesses[0]?.receiveSeq ?? Number.POSITIVE_INFINITY,
    solvedSeq: solve?.receiveSeq ?? null,
    best,
    score,
  };
}

// A row's sort key, compared part by part, lower first (see the header); `scored` says whether
// the answers may order the board. Solve receive numbers are unique, so two solvers never
// reach the score part.
function keyOf<V, F>(r: Rated<V, F>, scored: boolean): readonly number[] {
  const solved = r.solvedSeq ?? Number.POSITIVE_INFINITY;
  if (!scored) return [solved, r.first, r.order];
  const unscored = r.score === null ? 1 : 0;
  return [solved, unscored, -(r.score ?? 0), r.best?.receiveSeq ?? r.first, r.order];
}

function compareKeys(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

export function boardOf<V, F>(
  state: GuessBase<V, F>,
  ctx: ViewCtx,
  viewer: string | null,
  rank: BoardRank<V, F>,
) {
  const full = state.mode === 'shared' && state.visibility === 'full';
  const rated = Object.entries(state.players)
    .map(([playerId, p], order) => rate({ playerId, order, guesses: p.guesses }, ctx, rank))
    .sort((a, b) => compareKeys(keyOf(a, full), keyOf(b, full)));
  const solveOrder = rated.filter((r) => r.solvedSeq !== null).map((r) => r.playerId);
  const rows: Row<V, F>[] = rated.map((r, i) => ({
    playerId: r.playerId,
    place: i + 1,
    tries: r.tries,
    solvedPlace: r.solvedSeq === null ? null : solveOrder.indexOf(r.playerId) + 1,
    // The best guess only where the viewer sees its answer (02 §6.2).
    best:
      r.best !== null && (full || r.playerId === viewer)
        ? {
            receiveSeq: r.best.receiveSeq,
            value: r.best.value,
            feedback: r.best.feedback,
            tier: r.best.comment?.tier ?? null,
          }
        : null,
  }));
  return {
    rows: rows.slice(0, BOARD_LIMIT),
    own: rows.find((r) => r.playerId === viewer) ?? null,
  };
}

// The board's schema, from the game's value and feedback schemas.
export function boardSchema<V extends ZodType, F extends ZodType>(value: V, feedback: F) {
  const row = z
    .object({
      playerId: z.string(),
      place: z.number().int().min(1),
      tries: z.number().int().min(0),
      solvedPlace: z.number().int().min(1).nullable(),
      best: z
        .object({
          receiveSeq: z.number().int(),
          value,
          feedback,
          tier: z.enum(TIERS).nullable(),
        })
        .strict()
        .nullable(),
    })
    .strict();
  return z.object({ rows: z.array(row).max(BOARD_LIMIT), own: row.nullable() }).strict();
}
