/**
 * @file   apps/server/src/http/routes/adminWebhooks.ts
 * @module server/http
 * @brief  The admin's webhook endpoints: list, create (secret shown once), change, remove, and
 *         an endpoint's recent deliveries.
 *
 * Responsibility: for `integration.manage`: the endpoints with their last delivery and whether
 *                 the feature is on (SMG_FEATURE_WEBHOOKS; off, nothing is queued or sent); a new
 *                 endpoint answers its secret once; every write is audited, never the secret.
 * Depends on:     fastify, @smg/application (audit), @smg/contracts, ../../integration/webhooks,
 *                 ./adminGuard
 * Used by:        ../app
 * Spec:           docs/spec/07-integration.md §1, §3.2; Bingo 07 §5; Bingo 05 §3
 */
import type { AuditLog } from '@smg/application';
import { WebhookEndpointBody } from '@smg/contracts';
import type { FastifyInstance } from 'fastify';

import type { WebhookStore } from '../../integration/webhooks.js';
import { idParams, INTEGRATION_PERMISSION, permitted, permittedWith } from './adminGuard.js';

interface WebhookRouteDeps {
  readonly store: WebhookStore;
  readonly audit: AuditLog;
  readonly enabled: boolean;
}

export function registerAdminWebhooks(app: FastifyInstance, deps: WebhookRouteDeps): void {
  registerReads(app, deps);
  registerWrites(app, deps);
}

function registerReads(app: FastifyInstance, deps: WebhookRouteDeps): void {
  const { store } = deps;
  app.get('/api/v1/admin/webhooks', async (request, reply) => {
    if ((await permitted(request, reply, INTEGRATION_PERMISSION)) === null) return reply;
    return { feature: deps.enabled, endpoints: await store.list() };
  });

  app.get('/api/v1/admin/webhooks/:id/deliveries', async (request, reply) => {
    if ((await permitted(request, reply, INTEGRATION_PERMISSION)) === null) return reply;
    const params = idParams.safeParse(request.params);
    if (!params.success) return reply.status(404).send({ code: 'NOT_FOUND' });
    return { deliveries: await store.deliveries(params.data.id) };
  });
}

function registerWrites(app: FastifyInstance, deps: WebhookRouteDeps): void {
  const { store, audit } = deps;
  app.post('/api/v1/admin/webhooks', async (request, reply) => {
    const input = await permittedWith(request, reply, INTEGRATION_PERMISSION, WebhookEndpointBody);
    if (input === null) return reply;
    const { actor, data } = input;
    const made = await store.create(data, actor.accountId);
    await audit.append(actor, {
      action: 'webhook.create',
      targetType: 'webhook',
      targetId: made.id,
      diff: data,
    });
    return reply.status(201).send(made);
  });

  app.put('/api/v1/admin/webhooks/:id', async (request, reply) => {
    const input = await permittedWith(request, reply, INTEGRATION_PERMISSION, WebhookEndpointBody);
    if (input === null) return reply;
    const { actor, data } = input;
    const params = idParams.safeParse(request.params);
    const changed = params.success ? await store.update(params.data.id, data) : null;
    if (changed === null) return reply.status(404).send({ code: 'NOT_FOUND' });
    await audit.append(actor, {
      action: 'webhook.update',
      targetType: 'webhook',
      targetId: changed.id,
      diff: data,
    });
    return changed;
  });

  app.delete('/api/v1/admin/webhooks/:id', async (request, reply) => {
    const actor = await permitted(request, reply, INTEGRATION_PERMISSION);
    if (actor === null) return reply;
    const params = idParams.safeParse(request.params);
    if (!params.success || !(await store.remove(params.data.id))) {
      return reply.status(404).send({ code: 'NOT_FOUND' });
    }
    await audit.append(actor, {
      action: 'webhook.remove',
      targetType: 'webhook',
      targetId: params.data.id,
      diff: null,
    });
    return reply.status(204).send();
  });
}
