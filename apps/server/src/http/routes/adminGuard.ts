/**
 * @file   apps/server/src/http/routes/adminGuard.ts
 * @module server/http
 * @brief  Permission check for admin routes, the two-factor gate of admin writes, and the
 *         audit actor of the request.
 *
 * Responsibility: answer 401 without a signed-in account and 403 without the permission
 *                 (code checks permissions, never role names, Bingo 03 §5.2); a write under
 *                 /api/v1/admin/ also passes the step-up gate when one is installed
 *                 (`features.twoFactor`, ./twoFactor: 403 AUTH_2FA_REQUIRED without a confirmed
 *                 factor, AUTH_STEP_UP_REQUIRED without a check in the last 10 minutes, Bingo
 *                 05 §3); otherwise give the route the actor its audit entry is written for
 *                 (account, roles, permissions, request id, address as its /24 or /48).
 *                 `permittedWith` adds the parse of the request's input (400 VALIDATION_FAILED).
 * Depends on:     fastify, zod, @seasonal/kit/server (storedAddress), @smg/application
 *                 (AuditActor), ./refusals
 * Used by:        every admin route (./admin*, ./seasons, ./leaderboards, the chat moderation
 *                 routes), ./matches, ./twoFactor (actorOf)
 * Spec:           docs/spec/05-security-threat-model.md §1, §8; Bingo 05 §3
 */
import { storedAddress } from '@seasonal/kit/server';
import type { AuditActor } from '@smg/application';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { signInRequired, validationFailed } from './refusals.js';

declare module 'fastify' {
  interface FastifyInstance {
    // Installed by ./twoFactor when the feature is on: the refusal code for a session's admin
    // write, or null when it may write.
    stepUpGate?: (sessionId: string) => Promise<string | null>;
  }
}

// The id in a path, the one shape every admin route that names a record reads.
export const idParams = z.object({ id: z.uuid() });

// Held by whoever may change the embed allowlist, the identity providers and the webhooks.
export const INTEGRATION_PERMISSION = 'integration.manage';

export type Actor = AuditActor & { readonly accountId: string };

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

export async function permitted(
  request: FastifyRequest,
  reply: FastifyReply,
  permission: string,
): Promise<Actor | null> {
  const s = request.session;
  if (s === null || s.accountId === null) {
    await signInRequired(reply);
    return null;
  }
  if (!s.permissions.includes(permission)) {
    await reply.status(403).send({ code: 'FORBIDDEN' });
    return null;
  }
  const gate = request.server.stepUpGate;
  if (
    gate !== undefined &&
    !READS.has(request.method) &&
    request.url.startsWith('/api/v1/admin/')
  ) {
    const refusal = await gate(s.id);
    if (refusal !== null) {
      await reply.status(403).send({ code: refusal });
      return null;
    }
  }
  return actorOf(request, s, s.accountId);
}

// The permission check and the parse of the request's body, query or params in one step: the
// actor and the checked data, or null once the 401/403/400 answer is sent. The refusals come in
// that order, the permission before the input, as the routes always answered. A bare schema
// reads the body; `{ part, schema }` reads the query or the params.
export async function permittedWith<T>(
  request: FastifyRequest,
  reply: FastifyReply,
  permission: string,
  input: z.ZodType<T> | { readonly part: 'query' | 'params'; readonly schema: z.ZodType<T> },
): Promise<{ readonly actor: Actor; readonly data: T } | null> {
  const actor = await permitted(request, reply, permission);
  if (actor === null) return null;
  const { part, schema } = 'part' in input ? input : { part: 'body' as const, schema: input };
  const parsed = schema.safeParse(request[part]);
  if (!parsed.success) {
    await validationFailed(reply);
    return null;
  }
  return { actor, data: parsed.data };
}

// The actor an audit entry is written for: the signed-in account (`accountId` of the session,
// which the caller has checked is not null), its roles and permissions, the request id and address.
export function actorOf(
  request: FastifyRequest,
  s: NonNullable<FastifyRequest['session']>,
  accountId: string,
): Actor {
  return {
    accountId,
    roles: s.roles,
    permissions: s.permissions,
    requestId: request.id,
    ip: storedAddress(request.ip),
  };
}
