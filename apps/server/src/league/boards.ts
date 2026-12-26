/**
 * @file   apps/server/src/league/boards.ts
 * @module server/league
 * @brief  Reading the boards: match standings, periods, a board's page, the viewer's
 *         neighbourhood, the team board.
 *
 * Responsibility: queries only; ./awards writes. A board ranks by points, then round wins,
 *                 then solves; equal rows share a rank (SQL `rank()`), and within a rank rows
 *                 are listed by display name so a page is stable. Players are shown by display
 *                 name only; deleted accounts are left out. Pages are offsets of `PAGE` rows.
 *                 A match's standings come in rank order; a game whose equal totals share a
 *                 place lists that place by display name (./standingsTies, O100).
 * Depends on:     @smg/contracts (views), ../db/pool, ../match/matches (displayNames),
 *                 ../match/playerSteps (a website member's steps, O66), ../match/playerFigures
 *                 (every player's figure in the match standings, O212), ./standingsTies
 * Used by:        ../http/routes/matchDetails, ../http/routes/leaderboards, ./profiles
 * Spec:           docs/spec/06-data-model-api-realtime.md §2.6, §3.1; Bingo 05 §2.4
 */
import type {
  LeaderboardPeriodView,
  LeaderboardRowView,
  MatchStandingView,
  PlayerStepView,
  TeamLeagueRowView,
  TeamName,
} from '@smg/contracts';

import type { DbPool } from '../db/pool.js';
import { activePlayers, displayNames } from '../match/matches.js';
import { playerFigures, withFigure, type FiguresByKey } from '../match/playerFigures.js';
import { playerSteps, withSteps } from '../match/playerSteps.js';
import { byRankThenName, tiesOf } from './standingsTies.js';

const PAGE = 50;

async function matchStandings(pool: DbPool, matchId: string): Promise<MatchStandingView[]> {
  const r = await pool.query<{
    player_key: string;
    points: number;
    wins: number;
    rank: number;
    game_id: string;
  }>(
    `SELECT s.player_key, s.points, s.wins, s.rank, m.game_id FROM smg.match_standings s
     JOIN smg.matches m ON m.id = s.match_id WHERE s.match_id = $1 ORDER BY s.rank, s.player_key`,
    [matchId],
  );
  const keys = r.rows.map((x) => x.player_key);
  const names = await displayNames(pool, keys);
  const steps = await playerSteps(pool, keys);
  const figures = await playerFigures(pool, keys);
  const rows = r.rows.map((x) => ({
    rank: x.rank,
    key: x.player_key,
    name: names[x.player_key] ?? x.player_key,
    points: x.points,
    wins: x.wins,
  }));
  // A game whose equal totals share a place lists that place by name (O100); otherwise the
  // rank and the player number fix the order, as the query gives it.
  const game = r.rows[0]?.game_id ?? '';
  const listed = tiesOf(game) === 'shared-by-name' ? byRankThenName(rows) : rows;
  return listed.map((x) => standingView(x, steps, figures));
}

// One standings row of the wire: the player with their steps and figure.
function standingView(
  x: {
    readonly rank: number;
    readonly key: string;
    readonly name: string;
    readonly points: number;
    readonly wins: number;
  },
  steps: Awaited<ReturnType<typeof playerSteps>>,
  figures: FiguresByKey,
): MatchStandingView {
  return {
    rank: x.rank,
    playerKey: x.key,
    name: x.name,
    ...withSteps(steps[x.key]),
    ...withFigure(figures[x.key]),
    points: x.points,
    wins: x.wins,
  };
}

// Before a round has ended nobody has points. A game whose equal totals share a place (Seasonal
// Mind Games) shows its standings from its first round on, so then every player of the match
// stands at 0 on place 1, listed by name as the game lists a shared place (02e §11, O201);
// another game has none until a round has ended. The ranks are not computed here: all are equal.
export function openingStandings(
  gameId: string,
  players: readonly { readonly playerKey: string; readonly name: string }[],
  steps: Awaited<ReturnType<typeof playerSteps>>,
  figures: FiguresByKey = {},
): MatchStandingView[] {
  if (tiesOf(gameId) !== 'shared-by-name') return [];
  const rows = players.map((p) => ({ rank: 1, key: p.playerKey, name: p.name }));
  return byRankThenName(rows).map((x) =>
    standingView({ ...x, points: 0, wins: 0 }, steps, figures),
  );
}

// The match's standings: the ended rounds' totals, or, once a round has begun and none has ended,
// the opening standings.
export async function standingsOf(
  pool: DbPool,
  match: { readonly id: string; readonly gameId: string },
  roster: {
    readonly begun: boolean;
    readonly names: Readonly<Record<string, string>>;
    readonly steps: Awaited<ReturnType<typeof playerSteps>>;
    readonly figures: FiguresByKey;
  },
): Promise<MatchStandingView[]> {
  const ended = await matchStandings(pool, match.id);
  if (ended.length > 0 || !roster.begun) return ended;
  const players = (await activePlayers(pool, match.id)).map((p) => ({
    playerKey: p.playerKey,
    name: roster.names[p.playerKey] ?? p.playerKey,
  }));
  return openingStandings(match.gameId, players, roster.steps, roster.figures);
}

interface PeriodRow {
  id: string;
  kind: 'season' | 'all_time';
  name: string;
  starts_at: Date;
  ends_at: Date | null;
  status: 'active' | 'closed';
}

export const periodView = (p: PeriodRow): LeaderboardPeriodView => ({
  id: p.id,
  kind: p.kind,
  name: p.name,
  startsAt: p.starts_at.getTime(),
  endsAt: p.ends_at?.getTime() ?? null,
  status: p.status,
});

const PERIOD_COLUMNS = 'id::text, kind, name, starts_at, ends_at, status';

// The all-time board first, then the season boards, newest first.
export async function periods(pool: DbPool): Promise<LeaderboardPeriodView[]> {
  const r = await pool.query<PeriodRow>(
    `SELECT ${PERIOD_COLUMNS} FROM smg.leaderboard_periods
     ORDER BY kind = 'all_time' DESC, starts_at DESC`,
  );
  return r.rows.map(periodView);
}

export async function period(pool: DbPool, id: string): Promise<LeaderboardPeriodView | null> {
  const r = await pool.query<PeriodRow>(
    `SELECT ${PERIOD_COLUMNS} FROM smg.leaderboard_periods WHERE id = $1`,
    [id],
  );
  const row = r.rows[0];
  return row === undefined ? null : periodView(row);
}

interface EntryRow {
  // rank() and row_number() are bigint, which pg hands over as text.
  rank: string;
  pos: string;
  account_id: string;
  display_name: string;
  steps: PlayerStepView[];
  points: number;
  wins: number;
  solves: number;
  matches: number;
}

// A board's entries: the period's totals over every game, or with `$game` (the parameter's
// number) one game's, summed from the awards of that game's matches (O44, T126). Staff
// adjustments belong to a period, not a game, so they count in the total only.
const entries = (game: string | null): string =>
  game === null
    ? 'smg.league_entries'
    : `(SELECT la.period_id, la.account_id, SUM(la.points)::int AS points,
          SUM(la.wins)::int AS wins, SUM(la.solves)::int AS solves, COUNT(*)::int AS matches
        FROM smg.league_awards la JOIN smg.matches m ON m.id = la.match_id
        WHERE m.game_id = ${game} GROUP BY la.period_id, la.account_id)`;

// Every entry of a board with its rank and its position in the listing order.
const ranked = (game: string | null) =>
  `SELECT rank() OVER (ORDER BY e.points DESC, e.wins DESC, e.solves DESC) AS rank,
    row_number() OVER (ORDER BY e.points DESC, e.wins DESC, e.solves DESC, a.display_name_key) AS pos,
    e.account_id::text, a.display_name, a.steps, e.points, e.wins, e.solves, e.matches
  FROM ${entries(game)} e JOIN smg.accounts a ON a.id = e.account_id
  WHERE e.period_id = $1 AND a.status <> 'deleted'`;

// The game of a board as a query parameter: the placeholder `$n` the entries splice in and the
// value to pass for it, or neither for the total over every game (the SQL then has no `$n`).
function gameParam(game: string | null, n: number): { ref: string | null; args: string[] } {
  return game === null ? { ref: null, args: [] } : { ref: `$${String(n)}`, args: [game] };
}

const rowView =
  (viewer: string | null) =>
  (e: EntryRow): LeaderboardRowView => ({
    rank: Number(e.rank),
    displayName: e.display_name,
    ...withSteps(e.steps),
    points: e.points,
    wins: e.wins,
    solves: e.solves,
    matches: e.matches,
    you: e.account_id === viewer,
  });

// Which board: a period, and a game or null for the total over every game (O44).
interface BoardOf {
  readonly periodId: string;
  readonly game: string | null;
}

export async function boardPage(
  pool: DbPool,
  board: BoardOf,
  offset: number,
  viewer: string | null,
): Promise<{ rows: LeaderboardRowView[]; next: number | null }> {
  const game = gameParam(board.game, 4);
  const r = await pool.query<EntryRow>(
    `SELECT * FROM (${ranked(game.ref)}) x ORDER BY pos OFFSET $2 LIMIT $3`,
    [board.periodId, offset, PAGE + 1, ...game.args],
  );
  const more = r.rows.length > PAGE;
  return { rows: r.rows.slice(0, PAGE).map(rowView(viewer)), next: more ? offset + PAGE : null };
}

// The viewer's row with five rows above and below it (Bingo 05 §2.4); empty without a row.
export async function boardAround(
  pool: DbPool,
  board: BoardOf,
  viewer: string,
): Promise<LeaderboardRowView[]> {
  const game = gameParam(board.game, 3);
  const r = await pool.query<EntryRow>(
    `WITH ranked AS (${ranked(game.ref)})
     SELECT ranked.* FROM ranked, (SELECT pos FROM ranked WHERE account_id = $2) me
     WHERE ranked.pos BETWEEN me.pos - 5 AND me.pos + 5 ORDER BY ranked.pos`,
    [board.periodId, viewer, ...game.args],
  );
  return r.rows.map(rowView(viewer));
}

// The teams' entries: the period's totals, or one game's summed from its matches' awards.
const teamEntries = (game: string | null): string =>
  game === null
    ? 'smg.team_league_entries'
    : `(SELECT ta.period_id, ta.team, SUM(ta.points)::int AS points, SUM(ta.wins)::int AS wins
        FROM smg.team_league_awards ta JOIN smg.matches m ON m.id = ta.match_id
        WHERE m.game_id = ${game} GROUP BY ta.period_id, ta.team)`;

export async function teamBoard(pool: DbPool, board: BoardOf): Promise<TeamLeagueRowView[]> {
  const game = gameParam(board.game, 2);
  const r = await pool.query<{ rank: string; team: TeamName; points: number; wins: number }>(
    `SELECT rank() OVER (ORDER BY points DESC, wins DESC) AS rank, team, points, wins
     FROM ${teamEntries(game.ref)} t WHERE period_id = $1
     ORDER BY rank, team`,
    [board.periodId, ...game.args],
  );
  return r.rows.map((t) => ({
    rank: Number(t.rank),
    team: t.team,
    points: t.points,
    wins: t.wins,
  }));
}
