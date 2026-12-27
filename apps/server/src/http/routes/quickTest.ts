/**
 * @file   apps/server/src/http/routes/quickTest.ts
 * @module server/http
 * @brief  POST /api/v1/dev/quicktest: start a Quick Test round against bots.
 *
 * Responsibility: validate the body with zod and start the Quick Test of the chosen game
 *                 (O41, with its own settings) for the signed-in player, at once or through the
 *                 waiting area (`lobby`, O24); settings the game refuses answer 422, with the
 *                 setting's key and sentence (ROUND_SETTINGS_INVALID, O74). Registered only
 *                 in development builds (SMG_DEV=1), like every development route. Replaces
 *                 Bingo's in-memory runner of the same name.
 * Depends on:     fastify, ../../dev/demoMatch, ../../dev/quickTest, ../../match/play,
 *                 ./quickTestBody, ./settingsBody
 * Used by:        ../app
 * Spec:           docs/spec/11-roadmap.md (phase 1 Quick Test); docs/spec/09-testing-strategy.md §1
 */
import type { SettingsService } from '@smg/application';
import type { FastifyInstance } from 'fastify';
import { signInRequired } from './refusals.js';

import { demoBody } from '../../dev/demoMatch.js';
import { quickTests } from '../../dev/quickTest.js';
import type { Play } from '../../match/play.js';
import { PlayError } from '../../match/playError.js';

import { quickTestBody } from './quickTestBody.js';
import { settingsRefusal } from './settingsBody.js';

// A request for the demo match gets the demo's settings for its game, its own fields over them.
export function withDemo(body: unknown): unknown {
  if (typeof body !== 'object' || body === null || (body as { demo?: unknown }).demo !== true) {
    return body;
  }
  const { gameId } = body as { gameId?: unknown };
  return { ...demoBody(typeof gameId === 'string' ? gameId : 'guess-the-number'), ...body };
}

export function registerQuickTest(
  app: FastifyInstance,
  deps: {
    readonly play: Play;
    readonly pool: Parameters<typeof quickTests>[1];
    readonly settings: SettingsService;
  },
): void {
  const quick = quickTests(deps.play, deps.pool);
  app.post('/api/v1/dev/quicktest', async (request, reply) => {
    const accountId = request.session?.accountId ?? null;
    if (accountId === null) return signInRequired(reply);
    const parsed = quickTestBody.safeParse(withDemo(request.body ?? {}));
    if (!parsed.success) {
      const refusal = settingsRefusal(parsed.error);
      if (refusal !== null) return reply.status(422).send(refusal);
      return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    }
    if (!deps.play.rounds.hasGame(parsed.data.gameId)) {
      return reply.status(422).send({ code: 'GAME_UNKNOWN' });
    }
    try {
      // The normal match's seats, so people can join beside the bots (DECISIONS T336).
      const seats = (await deps.settings.values('matchmaking'))['match.maxPlayers'] as number;
      const started = await quick.start({ ...parsed.data, playerId: accountId, seats });
      return await reply.status(201).send(started);
    } catch (error) {
      // Settings that do not fit the game: refused in its words, like the host's form.
      if (error instanceof PlayError) {
        return reply
          .status(422)
          .send({ code: error.code, detail: error.detail, field: error.field });
      }
      throw error;
    }
  });
}
