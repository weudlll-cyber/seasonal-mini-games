/**
 * @file   packages/guess-engine/src/board.test.ts
 * @module guess-engine
 * @brief  The round screen's board (O208): order, ties, what a viewer may see, Frost's cut.
 *
 * Responsibility: solved players first in solve order; under `full` the game's score orders the
 *                 rest with the earlier guess on a tie and unranked players after; where the
 *                 answers are hidden only solves and first guesses order it and only the
 *                 viewer's own row carries a best guess; held answers neither rank nor show;
 *                 the schema accepts what `boardOf` builds.
 * Depends on:     vitest, zod, ./board, ./state
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1; docs/spec/04-software-architecture.md §4.7
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { boardOf, boardSchema, type BoardRank } from './board.js';
import type { Guess, GuessBase, Visibility } from './state.js';

// A toy game: the value is the score, 10 solves.
const rank: BoardRank<number, number> = {
  score: (g) => (g.value < 0 ? null : g.value),
  solved: (g) => g.value === 10,
};

let seq = 0;
const g = (value: number, at = 0): Guess<number, number> => ({
  receiveSeq: (seq += 1),
  receivedAt: at,
  value,
  feedback: value,
  comment: null,
});

function stateOf(
  players: Record<string, Guess<number, number>[]>,
  visibility: Visibility = 'full',
  mode: 'shared' | 'individual' = 'shared',
): GuessBase<number, number> {
  return {
    mode,
    visibility,
    repeatRejected: false,
    comments: { on: false, trendPercent: 0, season: 'winter', used: {} },
    players: Object.fromEntries(Object.entries(players).map(([id, gs]) => [id, { guesses: gs }])),
  };
}

const ctx = { releasedBefore: 1_000 };
const order = (b: ReturnType<typeof boardOf<number, number>>) => b.rows.map((r) => r.playerId);

describe('boardOf', () => {
  it('puts solvers first in solve order, then the best score, the earlier on a tie', () => {
    const a = g(3);
    const b = g(5);
    const c = g(5);
    const s2 = g(10);
    const s1Early = g(2);
    const state = stateOf({ a: [a], b: [b], c: [c], s: [s2], t: [s1Early, g(10)], none: [] });
    const board = boardOf(state, ctx, 'a', rank);
    expect(order(board)).toEqual(['s', 't', 'b', 'c', 'a', 'none']);
    expect(board.rows.map((r) => r.solvedPlace)).toEqual([1, 2, null, null, null, null]);
    expect(board.rows.map((r) => r.place)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(board.own).toMatchObject({ playerId: 'a', place: 5, tries: 1 });
    expect(board.rows[2]?.best).toMatchObject({ value: 5, feedback: 5 });
  });

  it('ranks players without a score after the scored ones, by their first guess', () => {
    const earlier = g(-1);
    const later = g(-1);
    const state = stateOf({ later: [later], earlier: [earlier], scored: [g(1)] });
    expect(order(boardOf(state, ctx, null, rank))).toEqual(['scored', 'earlier', 'later']);
  });

  it('where the answers are hidden, orders by solves and first guesses and shows only the own best', () => {
    const first = g(1);
    const second = g(9);
    for (const [visibility, mode] of [
      ['numbers', 'shared'],
      ['full', 'individual'],
    ] as const) {
      const board = boardOf(stateOf({ x: [first], y: [second] }, visibility, mode), ctx, 'y', rank);
      expect(order(board)).toEqual(['x', 'y']);
      expect(board.rows[0]?.best).toBeNull();
      expect(board.own?.best).toMatchObject({ value: 9 });
    }
  });

  it('neither ranks nor shows an answer Frost still holds', () => {
    const state = stateOf({ held: [g(9, 2_000)], open: [g(1)] });
    const board = boardOf(state, ctx, 'held', rank);
    expect(order(board)).toEqual(['open', 'held']);
    expect(board.own).toMatchObject({ tries: 1, best: null, solvedPlace: null });
  });

  it('builds what its schema accepts', () => {
    const board = boardOf(stateOf({ a: [g(4)], b: [] }), ctx, 'a', rank);
    expect(() => boardSchema(z.number(), z.number()).parse(board)).not.toThrow();
  });
});
