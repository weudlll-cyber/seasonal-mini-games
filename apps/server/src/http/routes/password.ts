/**
 * @file   apps/server/src/http/routes/password.ts
 * @module server/http
 * @brief  POST /api/v1/me/password: change the own password with the current one.
 *
 * Responsibility: check the current password (constant-time verify), apply the password
 *                 rules to the new one, store it, and sign the account out on every other
 *                 session (their sockets close); the current session stays. Limited like a
 *                 login per account and address. Reset by e-mail needs the mailer (backlog).
 * Depends on:     fastify, zod, ../../auth/*, ../../db/pool
 * Used by:        ../app
 * Spec:           docs/spec/05-security-threat-model.md §1; Bingo 03 §2.1, §3
 */
import { type RateLimiter, type SessionEnds } from '@seasonal/kit/server';
import type { FastifyInstance } from 'fastify';
import { limitKey } from '../clientAddress.js';
import { signInRequired, tooMany } from './refusals.js';
import { z } from 'zod';

import { passwordHashOf, setPassword } from '../../auth/accounts.js';
import { passwordProblem, verifyPassword } from '../../auth/password.js';
import { revokeAccountSessions } from '../../auth/sessions.js';
import type { DbPool } from '../../db/pool.js';

const body = z.object({ current: z.string().max(128), next: z.string() }).strict();

export function registerPasswordChange(
  app: FastifyInstance,
  // `limit`: shared with the account's deletion (../app, O130).
  deps: { readonly pool: DbPool; readonly sessionEnds: SessionEnds; readonly limit: RateLimiter },
): void {
  const { limit } = deps;
  app.post('/api/v1/me/password', async (request, reply) => {
    const s = request.session;
    if (s === null || s.accountId === null) return signInRequired(reply);
    if (!limit.take(`${s.accountId}|${limitKey(request.ip)}`).allowed) {
      return tooMany(reply);
    }
    const parsed = body.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    const encoded = await passwordHashOf(deps.pool, s.accountId);
    if (encoded === null || !(await verifyPassword(encoded, parsed.data.current))) {
      return reply.status(403).send({ code: 'PASSWORD_REQUIRED' });
    }
    const problem = passwordProblem(parsed.data.next);
    if (problem !== null) return reply.status(400).send({ code: 'PASSWORD_WEAK', reason: problem });
    await setPassword(deps.pool, s.accountId, parsed.data.next);
    void deps.sessionEnds.end(
      await revokeAccountSessions(deps.pool, s.accountId, { except: s.id }),
    );
    return reply.status(204).send();
  });
}
