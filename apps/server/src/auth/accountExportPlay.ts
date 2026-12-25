/**
 * @file   apps/server/src/auth/accountExportPlay.ts
 * @module server/auth
 * @brief  The play part of an account's export: matches, results, moves, boards and chat.
 *
 * Responsibility: read, for one account, the rows of the match, round, league and chat tables
 *                 that docs/PRIVACY-DATA.md lists for a person. A player's key is the account's
 *                 id. A round's secret is in no table (it comes from the sealed seed, T265) and
 *                 so never in the export; the account's moves are read only for rounds that have
 *                 ended or been aborted, so an export shows nothing of a round still running.
 * Depends on:     @smg/contracts (AccountExportView), ../db/pool
 * Used by:        ./accountExport (also its `Part` type and `iso`)
 * Spec:           docs/PRIVACY-DATA.md; docs/spec/06-data-model-api-realtime.md §2
 */
import type { AccountExportView } from '@smg/contracts';

import type { DbPool } from '../db/pool.js';

export type Part<K extends keyof AccountExportView> = AccountExportView[K];

export const iso = (d: Date | null): string | null => d?.toISOString() ?? null;

export async function matchesOf(pool: DbPool, id: string): Promise<Part<'matches'>> {
  const r = await pool.query<{
    code: string;
    title: string;
    game_id: string;
    status: string;
    joined_at: Date;
    left_at: Date | null;
    state: string;
    team: string | null;
    prefs: unknown;
  }>(
    `SELECT m.code, m.title, m.game_id, m.status, p.joined_at, p.left_at, p.state, p.team,
            f.prefs
       FROM smg.match_players p
       JOIN smg.matches m ON m.id = p.match_id
       LEFT JOIN smg.match_player_prefs f ON f.match_id = p.match_id AND f.player_key = p.player_key
      WHERE p.account_id = $1 ORDER BY p.joined_at, m.code`,
    [id],
  );
  return r.rows.map((x) => ({
    code: x.code,
    title: x.title,
    gameId: x.game_id,
    status: x.status,
    joinedAt: x.joined_at.toISOString(),
    leftAt: iso(x.left_at),
    state: x.state,
    team: x.team,
    prefs: x.prefs,
  }));
}

export async function resultsOf(pool: DbPool, id: string): Promise<Part<'results'>> {
  const r = await pool.query<{
    code: string;
    round_index: number;
    place: number | null;
    solved: boolean;
    guesses: number;
    team: string | null;
    points: number;
    solve_at: Date | null;
  }>(
    `SELECT m.code, r.round_index, x.place, x.solved, x.guesses, x.team, x.points, x.solve_at
       FROM smg.round_results x
       JOIN smg.rounds r ON r.id = x.round_id JOIN smg.matches m ON m.id = r.match_id
      WHERE x.player_key = $1 ORDER BY r.created_at, r.round_index`,
    [id],
  );
  return r.rows.map((x) => ({
    matchCode: x.code,
    roundIndex: x.round_index,
    place: x.place,
    solved: x.solved,
    guesses: x.guesses,
    team: x.team,
    points: x.points,
    solveAt: iso(x.solve_at),
  }));
}

export async function standingsOf(pool: DbPool, id: string): Promise<Part<'standings'>> {
  const r = await pool.query<{ code: string; points: number; wins: number; rank: number }>(
    `SELECT m.code, s.points, s.wins, s.rank
       FROM smg.match_standings s JOIN smg.matches m ON m.id = s.match_id
      WHERE s.player_key = $1 ORDER BY m.created_at, m.code`,
    [id],
  );
  return r.rows.map((x) => ({ matchCode: x.code, points: x.points, wins: x.wins, rank: x.rank }));
}

// The account's own moves of rounds that are over (the event log is append-only).
export async function eventsOf(pool: DbPool, id: string): Promise<Part<'roundEvents'>> {
  const r = await pool.query<{
    code: string;
    round_index: number;
    seq: string;
    type: string;
    payload: unknown;
    occurred_at: Date;
  }>(
    `SELECT m.code, r.round_index, e.seq, e.type, e.payload, e.occurred_at
       FROM smg.round_events e
       JOIN smg.rounds r ON r.id = e.round_id JOIN smg.matches m ON m.id = r.match_id
      WHERE e.actor_account_id = $1 AND r.status IN ('ended', 'aborted')
      ORDER BY r.created_at, r.round_index, e.seq`,
    [id],
  );
  return r.rows.map((x) => ({
    matchCode: x.code,
    roundIndex: x.round_index,
    // bigint arrives as a string.
    seq: Number(x.seq),
    type: x.type,
    payload: x.payload,
    occurredAt: x.occurred_at.toISOString(),
  }));
}

export async function leagueOf(
  pool: DbPool,
  id: string,
): Promise<Pick<AccountExportView, 'leagueEntries' | 'leagueAwards' | 'boardAdjustments'>> {
  const entries = await pool.query<Part<'leagueEntries'>[number]>(
    `SELECT p.name AS period, e.points, e.wins, e.solves, e.matches
       FROM smg.league_entries e JOIN smg.leaderboard_periods p ON p.id = e.period_id
      WHERE e.account_id = $1 ORDER BY p.starts_at, p.name`,
    [id],
  );
  const awards = await pool.query<Part<'leagueAwards'>[number]>(
    `SELECT p.name AS period, m.code AS "matchCode", a.points, a.wins, a.solves, a.place
       FROM smg.league_awards a
       JOIN smg.leaderboard_periods p ON p.id = a.period_id JOIN smg.matches m ON m.id = a.match_id
      WHERE a.account_id = $1 ORDER BY p.starts_at, m.created_at, m.code`,
    [id],
  );
  const adjustments = await pool.query<{
    period: string;
    delta: number;
    reason: string;
    created_at: Date;
  }>(
    `SELECT p.name AS period, a.delta, a.reason, a.created_at
       FROM smg.leaderboard_adjustments a JOIN smg.leaderboard_periods p ON p.id = a.period_id
      WHERE a.account_id = $1 ORDER BY a.created_at`,
    [id],
  );
  return {
    leagueEntries: entries.rows,
    leagueAwards: awards.rows,
    boardAdjustments: adjustments.rows.map((x) => ({
      period: x.period,
      delta: x.delta,
      reason: x.reason,
      createdAt: x.created_at.toISOString(),
    })),
  };
}

export async function chatMessagesOf(pool: DbPool, id: string): Promise<Part<'chatMessages'>> {
  const r = await pool.query<{
    code: string | null;
    body: string;
    body_shown: string;
    created_at: Date;
    deleted_at: Date | null;
  }>(
    `SELECT m.code, c.body, c.body_shown, c.created_at, c.deleted_at
       FROM smg.chat_messages c
       JOIN smg.chat_rooms r ON r.id = c.room_id LEFT JOIN smg.matches m ON m.id = r.match_id
      WHERE c.account_id = $1 ORDER BY c.created_at, c.id`,
    [id],
  );
  return r.rows.map((x) => ({
    room: x.code ?? 'lobby',
    body: x.body,
    bodyShown: x.body_shown,
    createdAt: x.created_at.toISOString(),
    removedAt: iso(x.deleted_at),
  }));
}
