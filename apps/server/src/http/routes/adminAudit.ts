/**
 * @file   apps/server/src/http/routes/adminAudit.ts
 * @module server/http
 * @brief  Admin routes of the audit log: list with filters, verify the hash chain.
 *
 * Responsibility: GET /api/v1/admin/audit?action=&actor=&before=&limit= (newest first,
 *                 `before` is the id cursor) and GET /api/v1/admin/audit/verify (index of the
 *                 first broken link, -1 when intact). Both need `audit.read`. Nothing can
 *                 change or delete an entry (05 §8).
 * Depends on:     fastify, @smg/contracts (AuditQuery), ../../admin/pgAuditLog, ./adminGuard
 * Used by:        ../app
 * Spec:           docs/spec/05-security-threat-model.md §8; Bingo 05 §3, Bingo 11 §3.10
 */
import { AuditQuery } from '@smg/contracts';
import type { FastifyInstance } from 'fastify';

import type { PgAuditLog } from '../../admin/pgAuditLog.js';
import { permitted, permittedWith } from './adminGuard.js';

export function registerAdminAudit(app: FastifyInstance, audit: PgAuditLog): void {
  app.get('/api/v1/admin/audit', async (request, reply) => {
    const input = await permittedWith(request, reply, 'audit.read', {
      part: 'query',
      schema: AuditQuery,
    });
    if (input === null) return reply;
    return { items: await audit.list(input.data) };
  });
  app.get('/api/v1/admin/audit/verify', async (request, reply) => {
    if ((await permitted(request, reply, 'audit.read')) === null) return reply;
    return { brokenAt: await audit.verify() };
  });
}
