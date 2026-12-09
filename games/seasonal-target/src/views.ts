/**
 * @file   games/seasonal-target/src/views.ts
 * @module games/seasonal-target
 * @brief  What a player, a spectator and the result page see of a round, with their schemas.
 *
 * Responsibility: the player view (the grid, the answer mode, the player's own target area
 *                 and quarter, the fallen cells inside that area, the own guesses with their
 *                 tiles and answers, and of the others' newest ones only who, when and the
 *                 heat), the spectator view (the shared area and quarter only; in individual
 *                 mode just the size every area has; the guesses as heat only) and the result
 *                 (the target or every player's, every guess, the fallen cells and the closest
 *                 miss). During the round no view carries another player's tile or answer, only
 *                 its heat (the tier, `heatOf`) where the visibility shows answers, and the
 *                 ranking carries each player's hottest heat without its tile (O213 M5). The
 *                 guesses at the round's visibility and with Frost's cut are the guess engine's
 *                 (02d §6, 04 §4.7). No view of a running round holds a secret, another
 *                 player's quarter or area, or anything narrowed from the answers (O17, 05 §3).
 *                 `reveal` words the target for the chat's round-end line (O32), `FOUND` finding
 *                 it ("hit the target", O137). The round screen's ranking (O208) is the
 *                 engine's board, ranked by the tier of each player's hottest tile.
 * Depends on:     zod, @smg/game-sdk (GameViews), @smg/guess-engine (views, closest miss, board),
 *                 ./geometry, ./secrets, ./state
 * Used by:        ./module, ./index
 * Spec:           docs/spec/02d-game-seasonal-target.md §6, §9, §10; docs/spec/05-security-threat-model.md §3.1
 */
import type { GameViews } from '@smg/game-sdk';
import {
  BOARD_LIMIT,
  boardOf,
  closestMissBy,
  guessSchemas,
  othersGuesses,
  ownGuesses,
  resultGuesses,
  TIERS,
  type BoardRank,
} from '@smg/guess-engine';
import { z } from 'zod';

import {
  COMPASS,
  FEEDBACK_MODES,
  heatOf,
  inArea,
  roundedDistance,
  squared,
  type Area,
  type Cell,
  type Feedback,
} from './geometry.js';
import { cellOf, type Secrets } from './secrets.js';
import type { StState } from './state.js';

const coord = z.number().int().min(1);
const cell = z.object({ x: coord, y: coord }).strict();
const area = z.object({ left: coord, right: coord, top: coord, bottom: coord }).strict();
const size = z.object({ width: coord, height: coord }).strict();
const quarter = area
  .extend({ name: z.enum(['north-west', 'north-east', 'south-west', 'south-east']) })
  .strict();
// Spring's two quarters, in the fixed order (O61).
const quarters = z.tuple([quarter, quarter]);
// Every wrong answer carries its tier: the colour of the guessed tile (O45).
const tier = z.enum(TIERS).exclude(['correct']);
const feedback = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('correct') }).strict(),
  z
    .object({ kind: z.literal('direction'), distance: coord, direction: z.enum(COMPASS), tier })
    .strict(),
  z.object({ kind: z.literal('distance'), distance: coord, tier }).strict(),
  z.object({ kind: z.literal('closeness'), tier }).strict(),
]);
const guesses = guessSchemas(cell, feedback);
const mode = z.enum(FEEDBACK_MODES);
// What a viewer sees of another player's guess during the round (O213 M5): who, when, and its
// heat where the visibility shows answers; never the tile, the answer or its comment.
const heat = z.enum(TIERS);
const seen = z
  .object({
    receiveSeq: z.number().int(),
    receivedAt: z.number().int(),
    playerId: z.string(),
    heat: heat.nullable(),
    held: z.boolean(),
  })
  .strict();
// The ranking's row: the engine's board, its best guess reduced to its heat (O213 M5).
const rankRow = z
  .object({
    playerId: z.string(),
    place: z.number().int().min(1),
    tries: z.number().int().min(0),
    solvedPlace: z.number().int().min(1).nullable(),
    best: z.object({ receiveSeq: z.number().int(), heat }).strict().nullable(),
  })
  .strict();
const ranking = z.object({ rows: z.array(rankRow).max(BOARD_LIMIT), own: rankRow.nullable() });

// The round screen's list (O208, 02d §12): the tier of each player's hottest tile.
const RANK: BoardRank<Cell, Feedback> = {
  score: (g) => (g.feedback.kind === 'correct' ? null : TIERS.indexOf(g.feedback.tier)),
  solved: (g) => g.feedback.kind === 'correct',
};

export const viewSchemas = {
  player: z
    .object({
      map: size,
      feedbackMode: mode,
      repeatRejected: z.boolean(),
      // The player's own target area: the whole grid until a halving.
      area,
      hint: quarters.nullable(),
      fallen: z.array(cell),
      guesses: z.array(guesses.own),
      // The other players' guesses, oldest first, as heat only.
      log: z.array(seen),
      ranking,
    })
    .strict(),
  spectator: z
    .object({
      map: size,
      feedbackMode: mode,
      // Shared mode only; individual mode names just the size of every area.
      area: area.nullable(),
      areaSize: size,
      hint: quarters.nullable(),
      fallen: z.array(cell),
      log: z.array(seen),
      ranking,
    })
    .strict(),
  result: z
    .object({
      map: size,
      target: cell.nullable(),
      targets: z.record(z.string(), cell).nullable(),
      guesses: guesses.result,
      fallen: z.array(cell),
      // Shared mode with a winner: the best wrong guess of anyone else (O22).
      closestMiss: z
        .object({ playerId: z.string(), value: cell, distance: coord, touching: z.boolean() })
        .strict()
        .nullable(),
    })
    .strict(),
};

export type PlayerView = z.infer<typeof viewSchemas.player>;
// A guess's heat as another viewer sees it during the round (O213 M5).
export type Heat = z.infer<typeof heat>;
export type SpectatorView = z.infer<typeof viewSchemas.spectator>;
export type ResultView = z.infer<typeof viewSchemas.result>;

type Ctx = Parameters<typeof othersGuesses>[1];

// The others' guesses as heat only: never a tile, an answer or a comment (O213 M5).
function heatLog(state: StState, ctx: Ctx, except: string | null): z.infer<typeof seen>[] {
  return othersGuesses(state, ctx, except).map((g) => ({
    receiveSeq: g.receiveSeq,
    receivedAt: g.receivedAt,
    playerId: g.playerId,
    heat: g.feedback === null ? null : heatOf(g.feedback),
    held: g.held,
  }));
}

// The board with each best guess reduced to its heat, the viewer's own row too (O213 M5).
function heatBoard(state: StState, ctx: Ctx, viewer: string | null): z.infer<typeof ranking> {
  const board = boardOf(state, ctx, viewer, RANK);
  const row = (r: (typeof board.rows)[number]): z.infer<typeof rankRow> => ({
    ...r,
    best: r.best === null ? null : { receiveSeq: r.best.receiveSeq, heat: heatOf(r.best.feedback) },
  });
  return { rows: board.rows.map(row), own: board.own === null ? null : row(board.own) };
}

// Fallen cells outside an area drop out of view (02d §8.4).
const within = (fallen: readonly Cell[], a: Area): Cell[] => fallen.filter((c) => inArea(a, c));

// The best wrong guess of anyone but the winner by squared distance, the earlier on a tie.
export function closestMiss(state: StState, target: Cell): ResultView['closestMiss'] {
  const miss = closestMissBy(
    state,
    (f) => f.kind === 'correct',
    (g) => squared(g.value, target),
  );
  if (miss === null) return null;
  const touching =
    Math.max(Math.abs(miss.value.x - target.x), Math.abs(miss.value.y - target.y)) === 1;
  return {
    playerId: miss.playerId,
    value: miss.value,
    distance: roundedDistance(miss.distance),
    touching,
  };
}

export const views: GameViews<StState, Secrets> = {
  player: (state, playerId, ctx) => {
    const own = state.players[playerId];
    const playerArea = own?.area ?? state.area;
    return {
      map: state.map,
      feedbackMode: state.feedbackMode,
      repeatRejected: state.repeatRejected,
      area: playerArea,
      hint: state.mode === 'shared' ? state.hint : (own?.hint ?? null),
      fallen: within(state.fallen, playerArea),
      guesses: ownGuesses(state, playerId, ctx),
      log: heatLog(state, ctx, playerId),
      ranking: heatBoard(state, ctx, playerId),
    };
  },
  spectator: (state, ctx) => {
    const shared = state.mode === 'shared';
    return {
      map: state.map,
      feedbackMode: state.feedbackMode,
      // An individual area or quarters are about a player's own target: never a spectator's.
      area: shared ? state.area : null,
      areaSize: state.areaSize,
      hint: shared ? state.hint : null,
      fallen: shared ? within(state.fallen, state.area) : state.fallen,
      log: heatLog(state, ctx, null),
      ranking: heatBoard(state, ctx, null),
    };
  },
  result: (state, secrets) => ({
    map: state.map,
    target: secrets.mode === 'shared' ? cellOf(secrets.value) : null,
    targets:
      secrets.mode === 'individual'
        ? Object.fromEntries(Object.entries(secrets.byPlayer).map(([id, t]) => [id, cellOf(t)]))
        : null,
    guesses: resultGuesses(state),
    fallen: state.fallen,
    closestMiss: secrets.mode === 'shared' ? closestMiss(state, secrets.value) : null,
  }),
};

const short = (c: Cell): string => `(${String(c.x)}, ${String(c.y)})`;

// The game's words for finding the secret (O137): the chat's round-end line and the web text's
// headline, solve row, notice and refusal.
export const FOUND = 'hit the target';

// The chat's round-end clause (O32): the shared target, or in individual mode the winner's own.
export function reveal(result: unknown, winner: string | null): string | null {
  const r = result as Pick<ResultView, 'target' | 'targets'>;
  if (r.target !== null) return `the target was ${short(r.target)}`;
  const own = winner === null ? undefined : r.targets?.[winner];
  return own === undefined ? null : `their target was ${short(own)}`;
}
