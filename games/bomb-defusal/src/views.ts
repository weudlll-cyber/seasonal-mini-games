/**
 * @file   games/bomb-defusal/src/views.ts
 * @module games/bomb-defusal
 * @brief  What a player, a spectator and the result page see of a round, with their schemas.
 *
 * Responsibility: the bomb (its wires, the number of cuts, the explosion penalty, the wires
 *                 marked harmless) for everyone; the player's own sequences with answers and
 *                 comments and the others' at the round's visibility, Frost's cut applied (the
 *                 guess engine's, 02c §6, T73, T74); the hint (shared: everyone's; individual:
 *                 the player's own, never a spectator's, 02c §10). An explosion is an answer,
 *                 so it appears exactly where answers do. Only `result` takes the secrets: the
 *                 shared sequence or every player's (02c §9). `cutDistance` measures a sequence
 *                 for "Closest to winning" (O110). `reveal` words the secret for the chat's
 *                 round-end line (O32). The round screen's ranking (O208) is the engine's
 *                 board, ranked by the longest right start of a sequence.
 * Depends on:     zod, @smg/game-sdk (GameViews), @smg/guess-engine (views, board),
 *                 ./state, ./wires
 * Used by:        ./module, ./index
 * Spec:           docs/spec/02c-game-bomb-defusal.md §6, §9, §10; docs/spec/05-security-threat-model.md §3
 */
import type { GameViews } from '@smg/game-sdk';
import {
  boardOf,
  boardSchema,
  guessSchemas,
  othersGuesses,
  ownGuesses,
  resultGuesses,
  type BoardRank,
  type Secrets,
} from '@smg/guess-engine';
import { z } from 'zod';

import type { BdState } from './state.js';
import {
  feedbackSchema,
  sequenceSchema,
  sequenceText,
  wireSchema,
  type Feedback,
  type Sequence,
} from './wires.js';

const guesses = guessSchemas(sequenceSchema, feedbackSchema);
const wires = z.array(wireSchema);

// The bomb as everyone sees it, with the round screen's list (O208).
const bomb = {
  wires,
  cuts: z.number().int(),
  penaltyS: z.number().int().nonnegative(),
  harmless: wires,
  hint: wireSchema.nullable(),
  ranking: boardSchema(sequenceSchema, feedbackSchema),
};

// The list's order (02c §12): the longest right start; an explosion (k = 0) is the lowest.
const RANK: BoardRank<Sequence, Feedback> = {
  score: (g) => g.feedback.correct,
  solved: (g) => g.feedback.defused,
};

export const viewSchemas = {
  player: z
    .object({ ...bomb, guesses: z.array(guesses.own), log: z.array(guesses.other) })
    .strict(),
  spectator: z.object({ ...bomb, log: z.array(guesses.other) }).strict(),
  result: z
    .object({
      wires,
      cuts: z.number().int(),
      // The explosion penalty, so the result names it beside "Boom!" (O137).
      penaltyS: z.number().int().nonnegative(),
      secret: sequenceSchema.nullable(),
      secrets: z.record(z.string(), sequenceSchema).nullable(),
      guesses: guesses.result,
    })
    .strict(),
};

export type PlayerView = z.infer<typeof viewSchemas.player>;
export type SpectatorView = z.infer<typeof viewSchemas.spectator>;
export type ResultView = z.infer<typeof viewSchemas.result>;

// The bomb as every view names it; the player and spectator views add whether it is harmless.
const bombSetup = (state: BdState) => ({
  wires: state.wires,
  cuts: state.cuts,
  penaltyS: state.penaltyMs / 1_000,
});
const bombOf = (state: BdState) => ({ ...bombSetup(state), harmless: state.harmless });

// How far a sequence is from defusing (02c §9, O110): the cuts after its correct start; 0
// defused it.
export const cutDistance = (f: { correct: number; defused: boolean }, cuts: number): number =>
  f.defused ? 0 : cuts - f.correct;

export const views: GameViews<BdState, Secrets<Sequence>> = {
  player: (state, playerId, ctx) => ({
    ...bombOf(state),
    hint: state.mode === 'shared' ? state.hint : (state.players[playerId]?.hint ?? null),
    guesses: ownGuesses(state, playerId, ctx),
    log: othersGuesses(state, ctx, playerId),
    ranking: boardOf(state, ctx, playerId, RANK),
  }),
  spectator: (state, ctx) => ({
    ...bombOf(state),
    // An individual hint is about a player's own bomb: spectators never see it (02c §10).
    hint: state.mode === 'shared' ? state.hint : null,
    log: othersGuesses(state, ctx, null),
    ranking: boardOf(state, ctx, null, RANK),
  }),
  result: (state, secrets) => ({
    ...bombSetup(state),
    secret: secrets.mode === 'shared' ? secrets.value : null,
    secrets: secrets.mode === 'individual' ? secrets.byPlayer : null,
    guesses: resultGuesses(state),
  }),
};

// The chat's round-end clause (O32): the shared sequence, or in individual mode the winner's.
export function reveal(result: unknown, winner: string | null): string | null {
  const r = result as Pick<ResultView, 'secret' | 'secrets'>;
  if (r.secret !== null) return `the sequence was ${sequenceText(r.secret)}`;
  const own = winner === null ? undefined : r.secrets?.[winner];
  return own === undefined ? null : `their sequence was ${sequenceText(own)}`;
}
