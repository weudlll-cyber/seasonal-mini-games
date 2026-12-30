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
 *                 by account id, with `you` the viewer's own (T104). The parts every watcher
 *                 shares and the viewer's own come from ../../match/matchParts, the same that
 *                 the `match` push is built from; the answer also says which counters the page
 *                 continues from (`frames`, read before anything else is, live-loads note,
 *                 section 13).
 * Depends on:     @smg/application (types), @smg/contracts (views), fastify (types),
 *                 ../../match/*
 * Used by:        ./matches
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1
 */
import type { SettingsService } from '@smg/application';
import type { MatchDetailsView, MatchSummaryView } from '@smg/contracts';
import type { FastifyRequest } from 'fastify';

import type { MatchRow } from '../../match/matches.js';
import { ownParts, publicParts } from '../../match/matchParts.js';
import type { Play } from '../../match/play.js';
import { forViewer } from '../../match/publicIds.js';
import type { SeriesRunner } from '../../match/series.js';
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

export async function matchDetails(
  deps: MatchDetailsDeps,
  match: MatchRow,
  request: FastifyRequest,
): Promise<MatchDetailsView> {
  const viewer = request.session?.accountId ?? null;
  // The counters first, with no await before: a push after them reaches the page as the next
  // one, and what a push before them changed is in what is read next.
  const counters = deps.play.pushes.of(match.id).counters(viewer);
  const parts = await publicParts(deps, match);
  // What needs the players (the viewer's own parts), the host's defaults and the match's numbers
  // do not wait for each other: at most four queries at once after the public parts' five.
  const youHost = viewer !== null && viewer === match.hostId;
  const [own, nextRoundDefaults, numbers] = await Promise.all([
    ownParts(
      deps,
      match,
      viewer,
      parts.players.map((p) => p.playerKey),
    ),
    youHost ? deps.settings.view(`game.${match.gameId}`, []) : Promise.resolve(null),
    deps.play.numbers.ready(match.id),
  ]);
  const details = {
    ...summaryOf(match),
    ...parts,
    ...own,
    youHost,
    nextRoundDefaults,
    frames: { ...counters, own: own.youPlayer ? counters.own : null },
  };
  // Players by their number in the match; `you` is the viewer's own (T104).
  return forViewer(details, numbers, viewer);
}
