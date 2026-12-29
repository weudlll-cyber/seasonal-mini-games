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

export async function publicParts(deps: PartsDeps, match: MatchRow): Promise<MatchPublicParts> {
  const players = await activePlayers(deps.pool, match.id);
  const keys = players.map((p) => p.playerKey);
  // The name, a website member's Discord steps (O66) and the figure of every player, drawn
  // wherever the player is shown (kit K153, O212 K2); the host has a name too.
  const { names, steps, figures } = await playerCards(deps.pool, [...keys, match.hostId ?? '']);
  // The latest round, running or ended, so the page can show its result too.
  const roundId = await currentRoundId(deps.pool, match.id);
  const round = roundId === null ? null : await deps.play.rounds.get(roundId);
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
    teamStandings: await teamStandings(deps.pool, match.id),
    standings: await standingsOf(deps.pool, match, {
      begun: round !== null,
      names,
      steps,
      figures,
    }),
    series: await deps.series.state(match),
    ended: await matchEnd(deps.pool, match),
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
  return {
    youPlayer,
    teamLocked: await teamLocked(deps.pool, match.id, viewer),
    myPrefs: (await deps.play.prefs.own(match, viewer)) ?? null,
  };
}
