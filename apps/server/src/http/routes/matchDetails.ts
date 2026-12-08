/**
 * @file   apps/server/src/http/routes/matchDetails.ts
 * @module server/http
 * @brief  A match's summary and its details for one viewer (GET /api/v1/matches/:code).
 *
 * Responsibility: the summary every match route answers with, and the details: whether the
 *                 viewer hosts or plays and whether their team is fixed (O26), the players with
 *                 their names, a website member's Discord steps (O66) and every player's figure
 *                 (kit K153, O212 K2), the team standings and the match standings, the host's
 *                 next round defaults (the host-chosen keys of the game's document), the match's
 *                 summary once it ended (O27), and a phased game's series and the viewer's own
 *                 pre-picks (04 §4.8 rules 7 and 8); players by their number in the match, never
 *                 by account id, with `you` the viewer's own (T104).
 * Depends on:     @smg/application (types), @smg/contracts (views), fastify (types),
 *                 ../../match/*, ../../league/boards (match standings)
 * Used by:        ./matches
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1
 */
import type { SettingsService } from '@smg/application';
import type { MatchDetailsView, MatchSummaryView } from '@smg/contracts';
import type { FastifyRequest } from 'fastify';

import { standingsOf } from '../../league/boards.js';
import {
  activePlayers,
  currentRoundId,
  displayNames,
  teamStandings,
  type MatchRow,
} from '../../match/matches.js';
import type { Play } from '../../match/play.js';
import { playerFigures, withFigure } from '../../match/playerFigures.js';
import { playerSteps, withSteps } from '../../match/playerSteps.js';
import { forViewer } from '../../match/publicIds.js';
import type { SeriesRunner } from '../../match/series.js';
import { matchEnd } from '../../match/summary.js';
import { teamLocked } from '../../match/teams.js';
import type { DbPool } from '../../db/pool.js';

export interface MatchDetailsDeps {
  readonly play: Play;
  readonly series: SeriesRunner;
  readonly settings: SettingsService;
  readonly pool: DbPool;
}

export function summaryOf(m: MatchRow): MatchSummaryView {
  return {
    code: m.code,
    gameId: m.gameId,
    title: m.title,
    status: m.status,
    visibility: m.visibility,
    maxPlayers: m.maxPlayers,
    countsForLeaderboard: m.countsForLeaderboard,
    teamMatch: m.teamMatch,
    createdAt: m.createdAt,
    showOnWebsite: m.showOnWebsite,
    quickTest: m.quickTest,
  };
}

// A phased game's parts of the details: a series' rounds, those played and the end of a pause
// (04 §4.8 rule 7), and the viewer's own pre-picks when they play in it, nobody else's (rule 8).
async function phasedParts(
  deps: MatchDetailsDeps,
  match: MatchRow,
  who: { readonly viewer: string | null; readonly youPlayer: boolean },
) {
  const { viewer, youPlayer } = who;
  return {
    series: await deps.series.state(match),
    myPrefs: youPlayer && viewer !== null ? await deps.play.prefs.own(match, viewer) : null,
  };
}

export async function matchDetails(
  deps: MatchDetailsDeps,
  match: MatchRow,
  request: FastifyRequest,
): Promise<MatchDetailsView> {
  const viewer = request.session?.accountId ?? null;
  const players = await activePlayers(deps.pool, match.id);
  const keys = players.map((p) => p.playerKey);
  const names = await displayNames(deps.pool, [...keys, match.hostId ?? '']);
  // A website member's Discord steps beside the name (O66), and every player's figure, drawn
  // wherever the player is shown (kit K153, O212 K2).
  const steps = await playerSteps(deps.pool, keys);
  const figures = await playerFigures(deps.pool, keys);
  // The latest round, running or ended, so the page can show its result too.
  const roundId = await currentRoundId(deps.pool, match.id);
  const round = roundId === null ? null : await deps.play.rounds.get(roundId);
  const youHost = viewer !== null && viewer === match.hostId;
  const youPlayer = players.some((p) => p.playerKey === viewer);
  const details = {
    ...summaryOf(match),
    youHost,
    youPlayer,
    teamLocked: viewer !== null && youPlayer && (await teamLocked(deps.pool, match.id, viewer)),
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
    teamStandings: await teamStandings(deps.pool, match.id),
    standings: await standingsOf(deps.pool, match, {
      begun: round !== null,
      names,
      steps,
      figures,
    }),
    nextRoundDefaults: youHost ? await deps.settings.view(`game.${match.gameId}`, []) : null,
    ended: await matchEnd(deps.pool, match),
    ...(await phasedParts(deps, match, { viewer, youPlayer })),
  };
  // Players by their number in the match; `you` is the viewer's own (T104).
  return forViewer(details, await deps.play.numbers.ready(match.id), viewer);
}
