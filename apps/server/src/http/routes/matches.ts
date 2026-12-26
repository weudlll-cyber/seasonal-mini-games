/**
 * @file   apps/server/src/http/routes/matches.ts
 * @module server/http
 * @brief  Games and matches over HTTP: list, open, summary, join, leave, team, close, abort.
 *
 * Responsibility: the match routes of 06 §3.1 with their permissions (`match.create` to
 *                 open, `match.join` to join and to change team, one change per
 *                 `rate.teamChoosePerMin` interval, the match's host for close and abort), every body
 *                 validated with zod. The host joins their own match as a player when opening
 *                 it, and plays along (O16); a game without season teams gets a match without
 *                 them (04 §4.8 rule 3), a series' host routes (./series) and a player's own
 *                 pre-picks (./prefs, `myPrefs` in the details). A match's details for its
 *                 viewer are ./matchDetails'. The host switches "Show on the website" while the
 *                 match is open (`PUT …/website`, O125, ../../match/website).
 * Depends on:     fastify, zod, @smg/application, @smg/contracts (match limits), @smg/game-sdk (SEASONS),
 *                 ../../match/*, ./matchDetails,
 *                 ../../round/guessLimits, ./adminGuard
 * Used by:        ../app
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1; docs/spec/02-game-guess-the-number.md §2
 */
import type { SettingsService } from '@smg/application';
import { MATCH_PLAYERS_MAX, MATCH_PLAYERS_MIN, MATCH_TITLE_MAX } from '@smg/contracts';
import { SEASONS } from '@smg/game-sdk';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { findMatch, listMatches, myMatches } from '../../match/matches.js';
import type { Play } from '../../match/play.js';
import type { SeriesRunner } from '../../match/series.js';
import { matchDetails, summaryOf } from './matchDetails.js';
import { registerPrefsRoutes } from './prefs.js';
import { registerSeriesRoutes } from './series.js';
import { tooFast } from './rounds.js';
import type { GuessLimits } from '../../round/guessLimits.js';
import { PlayError } from '../../match/playError.js';
import { setShowOnWebsite } from '../../match/website.js';
import { permitted } from './adminGuard.js';

const openBody = z
  .object({
    gameId: z.string().min(1).max(40),
    title: z.string().trim().min(1).max(MATCH_TITLE_MAX),
    visibility: z.enum(['public', 'unlisted']).default('public'),
    maxPlayers: z.number().int().min(MATCH_PLAYERS_MIN).max(MATCH_PLAYERS_MAX),
    countsForLeaderboard: z.boolean().default(true),
    // A team match by default, as every match was before O34.
    teamMatch: z.boolean().default(true),
    // On the website's list while open for joining, on by default (O125).
    showOnWebsite: z.boolean().default(true),
  })
  .strict();
const listQuery = z.object({
  status: z.enum(['lobby', 'open', 'closed', 'aborted']).optional(),
  game: z.string().max(40).optional(),
});
const teamBody = z.object({ team: z.enum(SEASONS) }).strict();
const abortBody = z.object({ reason: z.string().trim().min(1).max(200) }).strict();
const websiteBody = z.object({ show: z.boolean() }).strict();

interface MatchRouteDeps {
  readonly play: Play;
  readonly series: SeriesRunner;
  readonly settings: SettingsService;
  readonly pool: Parameters<typeof findMatch>[0];
  readonly limits: GuessLimits;
}

async function matchOr404(deps: MatchRouteDeps, code: string, reply: FastifyReply) {
  const match = await findMatch(deps.pool, code);
  if (match === null) await reply.status(404).send({ code: 'MATCH_NOT_FOUND' });
  return match;
}

export function registerMatchRoutes(app: FastifyInstance, deps: MatchRouteDeps): void {
  app.get('/api/v1/games', () => ({ games: deps.play.rounds.games() }));
  // A series' next round (04 §4.8 rule 7, ./series), a player's own pre-picks (rule 8, ./prefs).
  registerSeriesRoutes(app, deps);
  registerPrefsRoutes(app, deps);

  app.get('/api/v1/matches', async (request, reply) => {
    const q = listQuery.safeParse(request.query);
    if (!q.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    return { matches: (await listMatches(deps.pool, q.data)).map(summaryOf) };
  });

  app.post('/api/v1/matches', async (request, reply) => {
    const actor = await permitted(request, reply, 'match.create');
    if (actor === null) return reply;
    const body = openBody.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    if (!deps.play.rounds.hasGame(body.data.gameId)) {
      return reply.status(422).send({ code: 'GAME_UNKNOWN' });
    }
    const limit = (await deps.settings.values('matchmaking'))['match.maxPlayers'] as number;
    if (body.data.maxPlayers > limit)
      return reply.status(422).send({ code: 'MATCH_TOO_LARGE', limit });
    // A game without season teams makes matches without them (04 §4.8 rule 3).
    const teamMatch = body.data.teamMatch && deps.play.rounds.teams(body.data.gameId);
    const match = await deps.play.open({ ...body.data, teamMatch, hostId: actor.accountId });
    // The host plays along in their own match (O16).
    await deps.play.join(match, { key: actor.accountId, accountId: actor.accountId });
    return reply.status(201).send(summaryOf(match));
  });

  app.get('/api/v1/matches/:code', async (request, reply) => {
    const match = await matchOr404(deps, (request.params as { code: string }).code, reply);
    if (match === null) return reply;
    return matchDetails(deps, match, request);
  });

  app.get('/api/v1/me/matches', async (request, reply) => {
    const s = request.session;
    if (s?.accountId == null) return reply.status(401).send({ code: 'SIGN_IN_REQUIRED' });
    return { matches: (await myMatches(deps.pool, s.accountId)).map(summaryOf) };
  });

  registerPlayerRoutes(app, deps);
  registerHostRoutes(app, deps);
}

function registerPlayerRoutes(app: FastifyInstance, deps: MatchRouteDeps): void {
  app.post('/api/v1/matches/:code/join', async (request, reply) => {
    const actor = await permitted(request, reply, 'match.join');
    if (actor === null) return reply;
    const match = await matchOr404(deps, (request.params as { code: string }).code, reply);
    if (match === null) return reply;
    const joined = await deps.play.join(match, {
      key: actor.accountId,
      accountId: actor.accountId,
    });
    if (joined !== 'joined') return reply.status(409).send({ code: joined });
    return reply.status(204).send();
  });

  app.post('/api/v1/matches/:code/leave', async (request, reply) => {
    const actor = await permitted(request, reply, 'match.join');
    if (actor === null) return reply;
    const match = await matchOr404(deps, (request.params as { code: string }).code, reply);
    if (match === null) return reply;
    await deps.play.leave(match, actor.accountId);
    return reply.status(204).send();
  });

  app.post('/api/v1/matches/:code/team', async (request, reply) => {
    const actor = await permitted(request, reply, 'match.join');
    if (actor === null) return reply;
    const body = teamBody.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    if (!deps.limits.allowTeam(actor.accountId)) return tooFast(reply);
    const match = await matchOr404(deps, (request.params as { code: string }).code, reply);
    if (match === null) return reply;
    try {
      const ok = await deps.play.chooseTeam(match, actor.accountId, body.data.team);
      if (ok) return await reply.status(204).send();
      return await reply.status(409).send({ code: 'NOT_IN_MATCH' });
    } catch (error) {
      if (error instanceof PlayError) return reply.status(409).send({ code: error.code });
      throw error;
    }
  });
}

function registerHostRoutes(app: FastifyInstance, deps: MatchRouteDeps): void {
  // The match's host closes and aborts it (06 §3.1). Only accounts with match.create open
  // matches, except a development Quick Test, which a player hosts.
  const hostOnly = async (request: FastifyRequest, reply: FastifyReply) => {
    const accountId = request.session?.accountId ?? null;
    if (accountId === null) {
      await reply.status(401).send({ code: 'SIGN_IN_REQUIRED' });
      return null;
    }
    const actor = { accountId };
    const match = await matchOr404(deps, (request.params as { code: string }).code, reply);
    if (match === null) return null;
    if (match.hostId !== actor.accountId) {
      await reply.status(403).send({ code: 'NOT_THE_HOST' });
      return null;
    }
    return match;
  };

  app.post('/api/v1/matches/:code/close', async (request, reply) => {
    const match = await hostOnly(request, reply);
    if (match === null) return reply;
    await deps.play.close(match);
    return reply.status(204).send();
  });

  app.post('/api/v1/matches/:code/abort', async (request, reply) => {
    const body = abortBody.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    const match = await hostOnly(request, reply);
    if (match === null) return reply;
    await deps.play.close(match, { status: 'aborted', reason: body.data.reason, by: 'host' });
    return reply.status(204).send();
  });

  // The host's "Show on the website" while the match is open (O125); never a Quick Test.
  app.put('/api/v1/matches/:code/website', async (request, reply) => {
    const body = websiteBody.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    const match = await hostOnly(request, reply);
    if (match === null) return reply;
    const result = await setShowOnWebsite(deps.pool, match, body.data.show);
    if (result !== 'done') return reply.status(409).send({ code: result });
    deps.play.changed(match.id);
    return reply.status(204).send();
  });
}
