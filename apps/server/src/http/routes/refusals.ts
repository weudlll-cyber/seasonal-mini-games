/**
 * @file   apps/server/src/http/routes/refusals.ts
 * @module server/http
 * @brief  The refusals every route family sends: 401 SIGN_IN_REQUIRED, 400 VALIDATION_FAILED and
 *         429 RATE_LIMITED.
 *
 * Responsibility: write the status and the `{ code }` body in one place, so the answer a client
 *                 reads cannot differ from route to route.
 * Depends on:     fastify
 * Used by:        ./accountExport, ./adminGuard (and so every admin route), ./auth, ./chat, ./handoff, ./leaderboards,
 *                 ./matches, ./password, ./prefs, ./quickTest, ./rounds, ./series, ./twoFactor,
 *                 ./websiteSignIn
 * Spec:           docs/spec/05-security-threat-model.md §5
 */
import type { FastifyReply } from 'fastify';

// No session, or a session without an account, where one is needed.
export const signInRequired = (reply: FastifyReply) =>
  reply.status(401).send({ code: 'SIGN_IN_REQUIRED' });

// A body, query or params that its schema refused.
export const validationFailed = (reply: FastifyReply) =>
  reply.status(400).send({ code: 'VALIDATION_FAILED' });

// A limiter said no.
export const tooMany = (reply: FastifyReply) => reply.status(429).send({ code: 'RATE_LIMITED' });
