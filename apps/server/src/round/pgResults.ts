/**
 * @file   apps/server/src/round/pgResults.ts
 * @module server/round
 * @brief  A round's results, team results and the match standings, written at its end.
 *
 * Responsibility: in the transaction that appends RoundEnded (06 §2.4): one row per roster
 *                 player (a place only for placed players, unique per round; `won` for a round
 *                 win: place 1 in the guess games, the game's own rule in a phased one, 04 §4.8
 *                 rule 6), one per team,
 *                 and the match and team standings recomputed over every ended round of the
 *                 match with the domain's tie order (02 §9, 03 §5), wins read from `won`; the
 *                 match standings by the game's rule for equal totals (`meta.standingsTies`,
 *                 ../league/standingsTies, O100). A result staff removed
 *                 (smg.round_result_removals, 06 §3.2) is left out: its points, and the team
 *                 point of its team when it was the round's winner; the other players keep
 *                 their places. `refreshMatch` recomputes both after a removal. Each table is
 *                 written with one multi-row statement, not one per row (the end's transaction
 *                 holds its connection and locks for few round trips, note section 14).
 * Depends on:     pg, @smg/domain (results, standings), ../league/standingsTies, ./roundSql
 * Used by:        ./pgRoundStore, ../admin/liveRounds
 * Spec:           docs/spec/06-data-model-api-realtime.md §2.4, §2.5; docs/spec/02-game-guess-the-number.md §9
 */
import { standings, type PlayerResult, type TeamResult } from '@smg/domain';
import type pg from 'pg';

import { tiesOf } from '../league/standingsTies.js';
import { RESULT_COUNTED } from './roundSql.js';

// Milliseconds as an ISO time for timestamptz columns; null stays null.
export const ts = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());

export async function writeResults(
  c: pg.PoolClient,
  roundId: string,
  matchId: string,
  ended: { readonly results: readonly PlayerResult[]; readonly teams: readonly TeamResult[] },
) {
  // One statement for all players (one round trip, not one per player), in the order given.
  if (ended.results.length > 0) {
    const r = ended.results;
    await c.query(
      `INSERT INTO smg.round_results (round_id, player_key, place, solved, solve_receive_seq, solve_at,
         guesses, team, points, won)
       SELECT $1::uuid, k, pl, so, sq, sa, g, t, pt, w
       FROM unnest($2::text[], $3::int[], $4::bool[], $5::bigint[], $6::timestamptz[], $7::int[],
                   $8::text[], $9::int[], $10::bool[]) AS x(k, pl, so, sq, sa, g, t, pt, w)`,
      [
        roundId,
        r.map((x) => x.playerId),
        r.map((x) => x.place),
        r.map((x) => x.solved),
        r.map((x) => x.solveSeq),
        r.map((x) => ts(x.solveAt)),
        r.map((x) => x.guesses),
        r.map((x) => x.team),
        r.map((x) => x.points),
        r.map((x) => x.won ?? x.place === 1),
      ],
    );
  }
  if (ended.teams.length > 0) {
    const t = ended.teams;
    await c.query(
      `INSERT INTO smg.round_team_results (round_id, team, members, points, won)
       SELECT $1::uuid, x.team, x.members, x.points, x.won
       FROM unnest($2::text[], $3::int[], $4::int[], $5::bool[]) AS x(team, members, points, won)`,
      [
        roundId,
        t.map((x) => x.team),
        t.map((x) => x.members),
        t.map((x) => x.points),
        t.map((x) => x.won),
      ],
    );
  }
  await refreshMatch(c, matchId);
}

// Rows of a standings table in one statement; `table` and the column names are fixed here.
async function insertStandings(
  c: pg.PoolClient,
  table: 'match_standings' | 'match_team_standings',
  matchId: string,
  rows: readonly {
    key: string;
    points: number;
    wins: number;
    firstWinAt: number | null;
    rank: number;
  }[],
): Promise<void> {
  if (rows.length === 0) return;
  const key = table === 'match_standings' ? 'player_key' : 'team';
  await c.query(
    `INSERT INTO smg.${table} (match_id, ${key}, points, wins, first_win_at, rank)
     SELECT $1::uuid, k, p, w, f, r
     FROM unnest($2::text[], $3::int[], $4::int[], $5::timestamptz[], $6::int[]) AS x(k, p, w, f, r)`,
    [
      matchId,
      rows.map((s) => s.key),
      rows.map((s) => s.points),
      rows.map((s) => s.wins),
      rows.map((s) => ts(s.firstWinAt)),
      rows.map((s) => s.rank),
    ],
  );
}

export async function refreshMatch(c: pg.PoolClient, matchId: string): Promise<void> {
  await refreshStandings(c, matchId);
  await refreshTeamStandings(c, matchId);
}

// Match standings over every ended round of the match (06 §2.5), recomputed in full.
async function refreshStandings(c: pg.PoolClient, matchId: string) {
  const rows = await c.query<{
    player_key: string;
    points: number;
    solve_at: Date | null;
    won: boolean;
  }>(
    `SELECT rr.player_key, rr.points, rr.solve_at, rr.won FROM smg.round_results rr
     JOIN smg.rounds r ON r.id = rr.round_id WHERE r.match_id = $1 AND ${RESULT_COUNTED}`,
    [matchId],
  );
  // Only points and wins count for the standings; a timed-out row has neither (O71).
  const scores = rows.rows.map((r) => ({
    key: r.player_key,
    points: r.points,
    won: r.won,
    at: r.solve_at?.getTime() ?? null,
  }));
  // The game's rule for equal totals (`meta.standingsTies`, O100).
  const game = await c.query<{ game_id: string }>('SELECT game_id FROM smg.matches WHERE id = $1', [
    matchId,
  ]);
  const ties = tiesOf(game.rows[0]?.game_id ?? '');
  await c.query('DELETE FROM smg.match_standings WHERE match_id = $1', [matchId]);
  await insertStandings(c, 'match_standings', matchId, standings(scores, ties));
}

// Team standings: 1 point per round win (O12), ties by wins, then by the earliest win (03 §5).
async function refreshTeamStandings(c: pg.PoolClient, matchId: string) {
  const rows = await c.query<{ team: string; points: number; won: boolean; ended_at: Date | null }>(
    `SELECT t.team, CASE WHEN w.removed THEN 0 ELSE t.points END AS points,
            t.won AND NOT w.removed AS won, r.ended_at
     FROM smg.round_team_results t JOIN smg.rounds r ON r.id = t.round_id
     CROSS JOIN LATERAL (SELECT EXISTS (
       SELECT 1 FROM smg.round_result_removals x JOIN smg.round_results rr
         ON rr.round_id = x.round_id AND rr.player_key = x.player_key
       WHERE x.round_id = t.round_id AND rr.team = t.team AND rr.place = 1) AS removed) w
     WHERE r.match_id = $1`,
    [matchId],
  );
  const scores = rows.rows.map((r) => ({
    key: r.team,
    points: r.points,
    won: r.won,
    at: r.ended_at?.getTime() ?? null,
  }));
  await c.query('DELETE FROM smg.match_team_standings WHERE match_id = $1', [matchId]);
  await insertStandings(c, 'match_team_standings', matchId, standings(scores));
}
