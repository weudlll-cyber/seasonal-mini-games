/**
 * @file   apps/server/src/http/routes/refusals.ts
 * @module server/http
 * @brief  The refusals every route family sends: 401 SIGN_IN_REQUIRED, 400 VALIDATION_FAILED,
 *         429 RATE_LIMITED, and any other code by the one status table.
 *
 * Responsibility: write the status and the `{ code }` body in one place, so the answer a client
 *                 reads cannot differ from route to route; `refuse` maps a code to its status.
 * Depends on:     fastify
 * Used by:        ./accountExport, ./adminGuard (and so every admin route), ./adminRounds,
 *                 ./adminSettings, ./auth, ./chat, ./handoff, ./leaderboards,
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

// The one table from a refusal's code to its HTTP status: the round and match use cases, the
// round commands, the admin settings, the pre-picks and the removal of a result.
const STATUS: Readonly<Record<string, number>> = {
  NOT_FOUND: 404,
  RESULT_NOT_FOUND: 404,
  FORBIDDEN: 403,
  ROUND_RUNNING: 409,
  NOT_A_HALVING_DAY: 409,
  IN_SEASON_UNAVAILABLE: 409,
  MATCH_CLOSED: 409,
  CONFIG_VERSION_CONFLICT: 409,
  PREFS_OFF: 409,
  ALREADY_REMOVED: 409,
  ROUND_SETTINGS_INVALID: 422,
  SETTING_INVALID: 422,
  PREFS_INVALID: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  ROUND_BUSY: 503,
  SERVER_BUSY: 503,
};

// A code the table does not list is a conflict with the state (the team and lock refusals).
export const statusOf = (code: string): number => STATUS[code] ?? 409;

// A refusal by its code; a refused setting adds its sentence and its key (O74).
export const refuse = (
  reply: FastifyReply,
  code: string,
  setting?: { readonly detail: string; readonly field: string | null },
) => reply.status(statusOf(code)).send({ code, ...setting });
