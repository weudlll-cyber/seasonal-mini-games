/**
 * @file   apps/server/src/http/routes/accountExport.ts
 * @module server/http
 * @brief  GET /api/v1/me/export: the signed-in account's own data as a JSON file.
 *
 * Responsibility: answer the caller's own data (./auth/accountExport), in both modes, as a file
 *                 the browser saves (`Content-Disposition: attachment`, never cached). Only for
 *                 an account (a guest has none: 401). Limited like the account's deletion, per
 *                 account and address (RATE_RULES.loginAccountIp), but with a limiter of its
 *                 own, so exports never use up the allowance of a deletion or a password change.
 *                 An export is a disclosure of personal data (docs/PRIVACY-DATA.md).
 * Depends on:     fastify, @seasonal/kit/server (RateLimiter), ../../auth/accountExport,
 *                 ../../auth/rateRules, ../../db/pool
 * Used by:        ../app
 * Spec:           docs/spec/06-data-model-api-realtime.md §3; docs/PRIVACY-DATA.md
 */
import { RateLimiter } from '@seasonal/kit/server';
import type { FastifyInstance } from 'fastify';
import { limitKey } from '../clientAddress.js';
import { signInRequired, tooMany } from './refusals.js';

import { accountExport } from '../../auth/accountExport.js';
import { RATE_RULES } from '../../auth/rateRules.js';
import type { DbPool } from '../../db/pool.js';

export function registerAccountExport(app: FastifyInstance, deps: { readonly pool: DbPool }): void {
  const limit = new RateLimiter(RATE_RULES.loginAccountIp);
  app.get('/api/v1/me/export', async (request, reply) => {
    const accountId = request.session?.accountId ?? null;
    if (accountId === null) return signInRequired(reply);
    if (!limit.take(`${accountId}|${limitKey(request.ip)}`).allowed) {
      return tooMany(reply);
    }
    const data = await accountExport(deps.pool, accountId, new Date());
    if (data === null) return reply.status(404).send({ code: 'NOT_FOUND' });
    return reply
      .header('content-disposition', 'attachment; filename="seasonal-mini-games-my-data.json"')
      .header('cache-control', 'no-store')
      .send(data);
  });
}
