/**
 * @file   apps/server/src/match/matches.ts
 * @module server/match
 * @brief  Matches and their players in PostgreSQL: open, find, list, join, leave, teams, close.
 *
 * Responsibility: the match lobby of 02 §2: a host opens a match for a registered game with
 *                 a six-character code without look-alikes; players join up to its limit
 *                 and leave, or staff kick them (they cannot join again); season teams are in
 *                 ./teams; the match is `open` once a round
 *                 was created, and ends `closed` or `aborted`. Display names for player keys
 *                 (bots keep their key); the match's team standings. Matches are never
 *                 deleted (06 §2.3). Each carries whether it is shown on the website and
 *                 whether it is a Quick Test (O124, ./website).
 * Depends on:     node:crypto, ../db/pool
 * Used by:        ./play, ../http/routes/matches, ../http/routes/adminRounds, ../realtime/*,
 *                 ../dev/quickTest
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/06-data-model-api-realtime.md §2.1, §2.2, §3.1
 */
import { randomInt } from 'node:crypto';

import type { DbPool } from '../db/pool.js';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

type MatchStatus = 'lobby' | 'open' | 'closed' | 'aborted';
export type Team = 'spring' | 'summer' | 'autumn' | 'winter';

export interface MatchRow {
  readonly id: string;
  readonly code: string;
  readonly gameId: string;
  readonly title: string;
  readonly status: MatchStatus;
  readonly visibility: 'public' | 'unlisted';
  readonly maxPlayers: number;
  readonly countsForLeaderboard: boolean;
  // The season teams play in this match (O34).
  readonly teamMatch: boolean;
  readonly hostId: string | null;
  readonly createdAt: number;
  // Listed on the website while open for joining (O124, O125); never for a Quick Test.
  readonly showOnWebsite: boolean;
  readonly quickTest: boolean;
}

export interface PlayerRow {
  readonly playerKey: string;
  readonly accountId: string | null;
  readonly state: 'active' | 'left' | 'kicked';
  readonly team: Team | null;
}

interface Row {
  id: string;
  code: string;
  game_id: string;
  title: string;
  status: MatchStatus;
  visibility: 'public' | 'unlisted';
  max_players: number;
  counts_for_leaderboard: boolean;
  team_match: boolean;
  created_by: string | null;
  created_at: Date;
  show_on_website: boolean;
  quick_test: boolean;
}

const COLUMNS = `id::text, code, game_id, title, status, visibility, max_players,
  counts_for_leaderboard, team_match, created_by::text, created_at, show_on_website, quick_test`;

const toMatch = (r: Row): MatchRow => ({
  id: r.id,
  code: r.code,
  gameId: r.game_id,
  title: r.title,
  status: r.status,
  visibility: r.visibility,
  maxPlayers: r.max_players,
  countsForLeaderboard: r.counts_for_leaderboard,
  teamMatch: r.team_match,
  hostId: r.created_by,
  createdAt: r.created_at.getTime(),
  showOnWebsite: r.show_on_website,
  quickTest: r.quick_test,
});

export interface NewMatch {
  readonly gameId: string;
  readonly title: string;
  readonly visibility: 'public' | 'unlisted';
  readonly maxPlayers: number;
  readonly countsForLeaderboard: boolean;
  readonly teamMatch: boolean;
  readonly hostId: string;
  readonly showOnWebsite: boolean;
  // A development Quick Test (never listed on the website).
  readonly quickTest?: boolean;
}

export async function openMatch(pool: DbPool, m: NewMatch): Promise<MatchRow> {
  // A clash of two random codes is rare; the unique index catches it and we draw again.
  for (let attempt = 0; ; attempt += 1) {
    const code = Array.from(
      { length: 6 },
      () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
    ).join('');
    try {
      const r = await pool.query<Row>(
        `INSERT INTO smg.matches (code, game_id, title, visibility, max_players,
           counts_for_leaderboard, team_match, created_by, show_on_website, quick_test)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING ${COLUMNS}`,
        [
          code,
          m.gameId,
          m.title,
          m.visibility,
          m.maxPlayers,
          m.countsForLeaderboard,
          m.teamMatch,
          m.hostId,
          m.showOnWebsite && m.quickTest !== true,
          m.quickTest === true,
        ],
      );
      const row = r.rows[0];
      if (row !== undefined) return toMatch(row);
    } catch (error) {
      if (attempt >= 5 || (error as { code?: string }).code !== '23505') throw error;
    }
  }
}

export async function findMatch(pool: DbPool, code: string): Promise<MatchRow | null> {
  const r = await pool.query<Row>(`SELECT ${COLUMNS} FROM smg.matches WHERE code = $1`, [code]);
  return r.rows[0] === undefined ? null : toMatch(r.rows[0]);
}

export async function matchById(pool: DbPool, id: string): Promise<MatchRow | null> {
  const r = await pool.query<Row>(`SELECT ${COLUMNS} FROM smg.matches WHERE id = $1`, [id]);
  return r.rows[0] === undefined ? null : toMatch(r.rows[0]);
}

// Public matches in the lobby or open, and those ended in the last day (06 §3.1).
export async function listMatches(
  pool: DbPool,
  filter: { status?: MatchStatus | undefined; game?: string | undefined },
): Promise<MatchRow[]> {
  const r = await pool.query<Row>(
    `SELECT ${COLUMNS} FROM smg.matches
     WHERE visibility = 'public' AND ($1::text IS NULL OR status = $1) AND ($2::text IS NULL OR game_id = $2)
       AND (status IN ('lobby', 'open') OR closed_at > now() - interval '1 day')
     ORDER BY created_at DESC LIMIT 100`,
    [filter.status ?? null, filter.game ?? null],
  );
  return r.rows.map(toMatch);
}

export async function myMatches(pool: DbPool, accountId: string): Promise<MatchRow[]> {
  const r = await pool.query<Row>(
    `SELECT ${COLUMNS} FROM smg.matches m WHERE created_by = $1
       OR EXISTS (SELECT 1 FROM smg.match_players p WHERE p.match_id = m.id AND p.account_id = $1)
     ORDER BY created_at DESC LIMIT 100`,
    [accountId],
  );
  return r.rows.map(toMatch);
}

// Active players in join order.
export async function activePlayers(pool: DbPool, matchId: string): Promise<PlayerRow[]> {
  const r = await pool.query<{
    player_key: string;
    account_id: string | null;
    state: PlayerRow['state'];
    team: Team | null;
  }>(
    `SELECT player_key, account_id::text, state, team FROM smg.match_players
     WHERE match_id = $1 AND state = 'active' ORDER BY joined_at, player_key`,
    [matchId],
  );
  return r.rows.map((p) => ({
    playerKey: p.player_key,
    accountId: p.account_id,
    state: p.state,
    team: p.team,
  }));
}

export type JoinResult = 'joined' | 'MATCH_FULL' | 'MATCH_CLOSED' | 'KICKED';

export async function joinMatch(
  pool: DbPool,
  match: MatchRow,
  player: { key: string; accountId: string | null },
): Promise<JoinResult> {
  if (match.status === 'closed' || match.status === 'aborted') return 'MATCH_CLOSED';
  // The count and the insert in one statement, so two last joins cannot both fit.
  const r = await pool.query(
    `INSERT INTO smg.match_players (match_id, player_key, account_id)
     SELECT $1, $2, $3 WHERE (SELECT count(*) FROM smg.match_players
                              WHERE match_id = $1 AND state = 'active' AND player_key <> $2) < $4
     ON CONFLICT (match_id, player_key) DO UPDATE SET state = 'active', left_at = NULL
       WHERE smg.match_players.state = 'left'`,
    [match.id, player.key, player.accountId, match.maxPlayers],
  );
  if (r.rowCount === 1) return 'joined';
  // Not inserted: already in, removed by staff (they cannot join again), or the match is full.
  const row = await pool.query<{ state: PlayerRow['state'] }>(
    `SELECT state FROM smg.match_players WHERE match_id = $1 AND player_key = $2`,
    [match.id, player.key],
  );
  const state = row.rows[0]?.state;
  if (state === 'active') return 'joined';
  return state === 'kicked' ? 'KICKED' : 'MATCH_FULL';
}

export async function leaveMatch(pool: DbPool, matchId: string, playerKey: string): Promise<void> {
  await pool.query(
    `UPDATE smg.match_players SET state = 'left', left_at = now()
     WHERE match_id = $1 AND player_key = $2 AND state = 'active'`,
    [matchId, playerKey],
  );
}

// Staff only (06 §3.2): true when an active player was kicked.
export async function kickPlayer(
  pool: DbPool,
  matchId: string,
  playerKey: string,
): Promise<boolean> {
  const r = await pool.query(
    `UPDATE smg.match_players SET state = 'kicked', left_at = now()
     WHERE match_id = $1 AND player_key = $2 AND state = 'active'`,
    [matchId, playerKey],
  );
  return r.rowCount === 1;
}

// How a match ended: closed (End match, or `idle` by the system, O27, O28) or aborted.
// For a closed match the `aborted_reason`/`aborted_by` columns hold the close's reason and
// who closed it (DECISIONS T83).
export interface MatchEnd {
  readonly status: 'closed' | 'aborted';
  readonly reason: string | null;
  readonly by: 'host' | 'system';
  // When it ended, if not now (the idle close's clock, O28).
  readonly at?: number;
}

export async function setMatchStatus(
  pool: DbPool,
  matchId: string,
  status: MatchStatus,
  end?: MatchEnd,
): Promise<void> {
  await pool.query(
    `UPDATE smg.matches SET status = $2, version = version + 1,
       closed_at = CASE WHEN $2 IN ('closed', 'aborted')
                        THEN coalesce(to_timestamp($5::double precision / 1000), now()) ELSE closed_at END,
       aborted_reason = $3, aborted_by = $4
     WHERE id = $1`,
    [matchId, status, end?.reason ?? null, end?.by ?? null, end?.at ?? null],
  );
}

// The id of the match's latest round (highest round_index), running or not; whether it still
// runs is for the caller to check (`Play.runningRound`).
export async function currentRoundId(pool: DbPool, matchId: string): Promise<string | null> {
  const r = await pool.query<{ id: string }>(
    `SELECT id::text FROM smg.rounds WHERE match_id = $1 ORDER BY round_index DESC LIMIT 1`,
    [matchId],
  );
  return r.rows[0]?.id ?? null;
}

// The match's team standings, in rank order (06 §2.5); a team without a round yet is absent.
export async function teamStandings(
  pool: DbPool,
  matchId: string,
): Promise<{ readonly team: Team; readonly points: number }[]> {
  const r = await pool.query<{ team: Team; points: number }>(
    'SELECT team, points FROM smg.match_team_standings WHERE match_id = $1 ORDER BY rank',
    [matchId],
  );
  return r.rows.map((row) => ({ team: row.team, points: row.points }));
}

// Display names for player keys; a bot's key is its name.
export async function displayNames(
  pool: DbPool,
  keys: readonly string[],
): Promise<Record<string, string>> {
  const accounts = keys.filter((k) => !k.startsWith('bot-'));
  const r = await pool.query<{ id: string; display_name: string }>(
    'SELECT id::text, display_name FROM smg.accounts WHERE id::text = ANY($1)',
    [accounts],
  );
  const names: Record<string, string> = Object.fromEntries(keys.map((k) => [k, k]));
  for (const row of r.rows) names[row.id] = row.display_name;
  return names;
}
