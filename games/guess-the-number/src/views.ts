/**
 * @file   games/guess-the-number/src/views.ts
 * @module games/guess-the-number
 * @brief  What a player, a spectator and the result page see of a round, with their schemas.
 *
 * Responsibility: the player view (own range, own guesses with answers and comments, and the
 *                 other players' latest guesses), the spectator view (every player's latest
 *                 guesses) and the result with the secrets and the round's range. The guesses,
 *                 at the round's visibility and with Frost's cut, are the guess engine's
 *                 (04 §4.7; 02 §6.2, O21, DECISIONS T73, T74); this game adds its range, the
 *                 fallen numbers and the hint. No view holds a range narrowed from the answers
 *                 (O17), and while the range is hidden no view holds the range at all: `range`
 *                 is null until the result reveals it with the secret (O19, T52). Only
 *                 `result` takes the secrets. The round screen's ranking (O208) is the
 *                 engine's board, ranked by the tier of each player's hottest guess.
 *                 `reveal` words the secret for the chat's round-end line (O32).
 * Depends on:     zod, @smg/game-sdk (GameViews, Range, formatNumber), @smg/guess-engine (views,
 *                 board), ./feedback, ./secrets, ./state
 * Used by:        ./module
 * Spec:           docs/spec/02-game-guess-the-number.md §6, §9, §11, §12; docs/spec/05-security-threat-model.md §3
 */
import { formatNumber, type GameViews, type Range } from '@smg/game-sdk';
import {
  boardOf,
  boardSchema,
  guessSchemas,
  othersGuesses,
  ownGuesses,
  resultGuesses,
  TIERS,
  type BoardRank,
} from '@smg/guess-engine';
import { z } from 'zod';

import type { Feedback } from './feedback.js';
import type { Secrets } from './secrets.js';
import { NEWEST_FALLEN, type GtnState } from './state.js';

// The newest guesses of others a view carries, named for the game's tests (DECISIONS T74).
export { LOG_LIMIT } from '@smg/guess-engine';

const range = z.object({ low: z.number().int(), high: z.number().int() }).strict();
const hint = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('lastDigit'), digit: z.number().int().min(0).max(9) }).strict(),
    z.object({ kind: z.literal('half'), low: z.number().int(), high: z.number().int() }).strict(),
  ])
  .nullable();
const feedback = z.enum(['higher', 'lower', 'correct']);
const guesses = guessSchemas(z.number().int(), feedback);
const ranking = boardSchema(z.number().int(), feedback);

// The round screen's list (O208, 02 §12.1): the hottest guess's tier ranks a player; without
// closeness comments there is no tier, and only solves and first guesses order the list.
const RANK: BoardRank<number, Feedback> = {
  score: (g) => (g.comment === null ? null : TIERS.indexOf(g.comment.tier)),
  solved: (g) => g.feedback === 'correct',
};

export const viewSchemas = {
  player: z
    .object({
      range: range.nullable(),
      removed: z.array(z.number().int()),
      newest: z.array(z.number().int()).max(NEWEST_FALLEN),
      guesses: z.array(guesses.own),
      // The other players' guesses, oldest first.
      log: z.array(guesses.other),
      hint,
      ranking,
    })
    .strict(),
  spectator: z
    .object({
      range: range.nullable(),
      removed: z.array(z.number().int()),
      newest: z.array(z.number().int()).max(NEWEST_FALLEN),
      hint,
      log: z.array(guesses.other),
      ranking,
    })
    .strict(),
  result: z
    .object({
      range,
      secret: z.number().int().nullable(),
      secrets: z.record(z.string(), z.number().int()).nullable(),
      guesses: guesses.result,
    })
    .strict(),
};

export type PlayerView = z.infer<typeof viewSchemas.player>;
export type SpectatorView = z.infer<typeof viewSchemas.spectator>;
export type ResultView = z.infer<typeof viewSchemas.result>;

// Removed numbers outside a range drop out of view (03 §4).
const within = (removed: readonly number[], r: Range) =>
  removed.filter((v) => v >= r.low && v <= r.high);

// The range a viewer may see: none while it is hidden.
const shownRange = (state: GtnState, r: Range): Range | null => (state.rangeVisible ? r : null);

export const views: GameViews<GtnState, Secrets> = {
  player: (state, playerId, ctx) => {
    const playerRange = state.players[playerId]?.range ?? state.range;
    return {
      range: shownRange(state, playerRange),
      removed: within(state.removed, playerRange),
      newest: within(state.newest, playerRange),
      guesses: ownGuesses(state, playerId, ctx),
      log: othersGuesses(state, ctx, playerId),
      hint: state.mode === 'shared' ? state.hint : (state.players[playerId]?.hint ?? null),
      ranking: boardOf(state, ctx, playerId, RANK),
    };
  },
  spectator: (state, ctx) => ({
    range: shownRange(state, state.range),
    removed: within(state.removed, state.range),
    newest: within(state.newest, state.range),
    // An individual hint is about a player's own number: spectators never see it (02 §11).
    hint: state.mode === 'shared' ? state.hint : null,
    log: othersGuesses(state, ctx, null),
    ranking: boardOf(state, ctx, null, RANK),
  }),
  result: (state, secrets) => ({
    // The range the round started with, revealed with the secret.
    range: state.initial,
    secret: secrets.mode === 'shared' ? secrets.value : null,
    secrets: secrets.mode === 'individual' ? secrets.byPlayer : null,
    guesses: resultGuesses(state),
  }),
};

// The chat's round-end clause (O32): the shared number, or in individual mode the winner's own.
export function reveal(result: unknown, winner: string | null): string | null {
  const r = result as Pick<ResultView, 'secret' | 'secrets'>;
  if (r.secret !== null) return `the number was ${formatNumber(r.secret)}`;
  const own = winner === null ? undefined : r.secrets?.[winner];
  return own === undefined ? null : `their number was ${formatNumber(own)}`;
}
