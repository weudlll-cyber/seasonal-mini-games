/**
 * @file   apps/server/src/http/routes/clientError.ts
 * @module server/http
 * @brief  POST /api/v1/dev/client-error: a page error of the player client, into the server's log.
 *
 * Responsibility: take the record the client sends when a page error happens (kind, source, message,
 *                 stack, address, build; every field cut to a fixed length) and write it as one error
 *                 line, so a blank page seen in the preview leaves its stack in the preview's log
 *                 (O219). Registered only in development builds (SMG_DEV=1), like every development
 *                 route; it needs no sign-in, since a page that crashed may have lost its session.
 *                 The record holds no secret: the client sends only what its own console shows.
 * Depends on:     fastify, zod
 * Used by:        ../app
 * Spec:           docs/DECISIONS.md O219
 */
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

export const clientErrorBody = z
  .object({
    kind: z.enum(['render', 'script', 'promise']),
    source: z.enum(['page', 'extension']),
    message: z.string().max(500),
    stack: z.string().max(4000),
    url: z.string().max(300),
    build: z.string().max(300),
  })
  .strict();

export function registerClientError(app: FastifyInstance): void {
  app.post('/api/v1/dev/client-error', async (request, reply) => {
    const parsed = clientErrorBody.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ code: 'VALIDATION_FAILED' });
    request.log.error({ clientError: parsed.data }, 'page error of the client');
    return reply.status(204).send();
  });
}
