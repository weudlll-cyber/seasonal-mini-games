/**
 * @file   apps/server/src/match/matchParts.ts
 * @module server/match
 * @brief  The parts of a match's details: those every watcher shares and those of one viewer.
 *
 * Responsibility: one place that builds them, for the full answer (`GET /matches/:code`) and for
 *                 the `match` push (live-loads note, section 13), so a held match equals a fresh
 *                 answer. The public parts (status, whether it shows on the website, the host's
 *                 name, the players with their names, steps and figures, who is connected, the
 *                 latest round, the team standings, the match standings, a phased game's series
 *                 and the match's end) are built once per change for everyone; the viewer's own
 *                 parts (whether they play, whether their team is fixed, their pre-picks) once
 *                 per viewer. Account keys stay in them: the caller names players by their
 *                 number in the match (T104). `youHost` and the host's next round defaults are
 *                 the answer's alone.
 * Depends on:     @smg/contracts (shapes), ./matches, ./play, ./playerCards, ./series, ./summary,
 *                 ./teams, ../league/boards, ../db/pool
 * Used by:        ../http/routes/matchDetails, ../realtime/matchOut
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1
 */
import type { MatchOwnParts, MatchPublicParts } from '@smg/contracts';

import type { DbPool } from '../db/pool.js';
import { standingsOf } from '../league/boards.js';
import { activePlayers, currentRoundId, teamStandings, type MatchRow } from './matches.js';
import type { Play } from './play.js';
import { playerCards, withFigure, withSteps } from './playerCards.js';
import type { SeriesRunner } from './series.js';
import { matchEnd } from './summary.js';
import { teamLocked } from './teams.js';

export interface PartsDeps {
  readonly play: Play;
  readonly series: SeriesRunner;
  readonly pool: DbPool;
}

// The latest round, running or ended, so the page can show its result too.
async function latestRound(deps: PartsDeps, matchId: string) {
  const roundId = await currentRoundId(deps.pool, matchId);
  return roundId === null ? null : await deps.play.rounds.get(roundId);
}

// The players' cards and the latest round together, then the standings that need both.
async function cardsAndStandings(deps: PartsDeps, match: MatchRow, keys: readonly string[]) {
  // The name, a website member's Discord steps (O66) and the figure of every player, drawn
  // wherever the player is shown (kit K153, O212 K2); the host has a name too.
  const [cards, round] = await Promise.all([
    playerCards(deps.pool, [...keys, match.hostId ?? '']),
    latestRound(deps, match.id),
  ]);
  const { names, steps, figures } = cards;
  const standings = await standingsOf(deps.pool, match, {
    begun: round !== null,
    names,
    steps,
    figures,
  });
  return { cards, round, standings };
}

// The queries that do not wait for each other run together: after the players, at most five at
// once (cards, latest round, team standings, series, the match's end), then the standings; a pool
// of 10 is never taken whole by one load. Same parts, same order, as when they ran one by one.
export async function publicParts(deps: PartsDeps, match: MatchRow): Promise<MatchPublicParts> {
  const players = await activePlayers(deps.pool, match.id);
  const keys = players.map((p) => p.playerKey);
  const [{ cards, round, standings }, teams, series, ended] = await Promise.all([
    cardsAndStandings(deps, match, keys),
    teamStandings(deps.pool, match.id),
    deps.series.state(match),
    matchEnd(deps.pool, match),
  ]);
  const { names, steps, figures } = cards;
  return {
    status: match.status,
    showOnWebsite: match.showOnWebsite,
    host: match.hostId === null ? null : (names[match.hostId] ?? null),
    players: players.map((p) => ({
      playerKey: p.playerKey,
      name: names[p.playerKey] ?? p.playerKey,
      team: p.team,
      ...withSteps(steps[p.playerKey]),
      ...withFigure(figures[p.playerKey]),
    })),
    connected: [...deps.play.presence.connected(match.id)],
    round: round === null ? null : { id: round.id, status: round.status() },
    teamStandings: teams,
    standings,
    series,
    ended,
  };
}

// The viewer's own parts: whether they play (by the keys of the active players, `active`), whether
// their team is fixed (O26) and a phased game's own pre-picks, nobody else's (04 §4.8 rule 8).
// `you` is the viewer's number, which the caller sets.
export async function ownParts(
  deps: PartsDeps,
  match: MatchRow,
  viewer: string | null,
  active: readonly string[],
): Promise<Omit<MatchOwnParts, 'you'>> {
  const youPlayer = viewer !== null && active.includes(viewer);
  if (!youPlayer) return { youPlayer: false, teamLocked: false, myPrefs: null };
  // A game without pre-picks has none to read (`save` refuses them, so no row can exist): no query.
  const prefs = deps.play.rounds.hasPrefs(match.gameId)
    ? deps.play.prefs.own(match, viewer)
    : Promise.resolve(null);
  const [locked, mine] = await Promise.all([teamLocked(deps.pool, match.id, viewer), prefs]);
  return { youPlayer, teamLocked: locked, myPrefs: mine ?? null };
}
