/**
 * @file   apps/server/src/http/routes/adminSettings.ts
 * @module server/http
 * @brief  Admin routes of the settings documents: list, read one, save a new version, the
 *         version history with its diffs, and rollback.
 *
 * Responsibility: GET /api/v1/admin/settings (the document ids), GET …/settings/:id (its
 *                 definitions, overrides, values and the keys the viewer may edit), PUT
 *                 …/settings/:id (a new version; every key checked against its definition
 *                 and its edit permission, audited by the service), GET …/settings/:id/versions
 *                 (newest first, each with its changes), POST …/settings/:id/rollback (a new
 *                 version with the overrides of `toVersion`, checked and audited like an edit,
 *                 as `settings.rollback`; a stale `version` is 409 CONFIG_VERSION_CONFLICT).
 *                 Reading needs `admin.view`; each key's edit permission is checked per key.
 *                 A key this install cannot switch on is named in the view (`unavailable`, with
 *                 its reason) and a version switching it on is refused with 422
 *                 SETTING_UNAVAILABLE: `antiMulti.requireLinkedChat` without a handoff provider
 *                 (05 §6, T103). In website mode that key is left out of the view instead
 *                 (its stored override stays and has no effect, T222). The integrations view
 *                 names the chat in effect where the deployment's default supplies it
 *                 (`inEffect`, with its reason, T240).
 * Depends on:     fastify, @smg/application (SettingsService), @smg/contracts,
 *                 ../../admin/settingsVersions, ../../chat/provider, ../../db/pool,
 *                 ../../match/rosterRules, ./adminGuard
 * Used by:        ../app
 * Spec:           docs/spec/08-admin-settings.md §1, §2; docs/spec/06-data-model-api-realtime.md §3.2
 */
import { SettingsError, type SettingsService } from '@smg/application';
import {
  SettingsRollbackBody,
  SettingsUpdateBody,
  type SettingsDocumentView,
} from '@smg/contracts';
import type { FastifyInstance, FastifyReply } from 'fastify';

import { settingsVersions, versionOverrides } from '../../admin/settingsVersions.js';
import { chatInEffect, type ChatDefault } from '../../chat/provider.js';
import type { DbPool } from '../../db/pool.js';
import {
  LINKED_CHAT,
  LINKED_CHAT_UNAVAILABLE,
  linkedChatAvailable,
} from '../../match/rosterRules.js';
import { permitted, permittedWith } from './adminGuard.js';

const STATUS = {
  NOT_FOUND: 404,
  FORBIDDEN: 403,
  SETTING_INVALID: 422,
  CONFIG_VERSION_CONFLICT: 409,
};

// The install the settings are read for: website mode (O66) and the chat's default.
interface SettingsInstall {
  readonly settings: SettingsService;
  readonly pool: DbPool;
  readonly website: boolean;
  readonly chat: ChatDefault | null;
}

// What this install does to the linked-chat rule of the `security` document (05 §6): in website
// mode the key is hidden (T222, its stored override stays and has no effect); without a handoff
// provider it is named unavailable with the reason the form shows (T103). Every other document is
// shown as stored.
interface Adaptation {
  readonly hidden: readonly string[];
  readonly unavailable: Readonly<Record<string, string>>;
}

async function adaptation(install: SettingsInstall, id: string): Promise<Adaptation> {
  if (id !== 'security') return { hidden: [], unavailable: {} };
  if (install.website) return { hidden: [LINKED_CHAT], unavailable: {} };
  const usable = await linkedChatAvailable(install.pool);
  return { hidden: [], unavailable: usable ? {} : { [LINKED_CHAT]: LINKED_CHAT_UNAVAILABLE } };
}

// A new version that switches on a key this install cannot use is refused.
async function refusedKey(
  install: SettingsInstall,
  id: string,
  overrides: Readonly<Record<string, { value?: unknown }>>,
): Promise<string | null> {
  const { unavailable } = await adaptation(install, id);
  return Object.keys(unavailable).find((k) => overrides[k]?.value === true) ?? null;
}

function unavailableReply(reply: FastifyReply, key: string): FastifyReply {
  return reply.status(422).send({ code: 'SETTING_UNAVAILABLE', detail: key });
}

// A document as this install shows it: its adaptation applied, and the chat in effect named on
// the integrations page (T240).
async function viewFor(
  install: SettingsInstall,
  id: string,
  permissions: readonly string[],
): Promise<SettingsDocumentView> {
  const view = await install.settings.view(id, permissions);
  const { hidden, unavailable } = await adaptation(install, id);
  const shown = {
    ...view,
    defs: view.defs.filter((d) => !hidden.includes(d.key)),
    values: Object.fromEntries(Object.entries(view.values).filter(([k]) => !hidden.includes(k))),
    editable: view.editable.filter((k) => !hidden.includes(k)),
  };
  if (Object.keys(unavailable).length > 0) return { ...shown, unavailable };
  if (id !== 'integrations') return shown;
  const inEffect = await chatInEffect(install.settings, install.chat);
  return Object.keys(inEffect).length === 0 ? shown : { ...shown, inEffect };
}

export function registerAdminSettings(app: FastifyInstance, install: SettingsInstall): void {
  const { settings } = install;
  app.get('/api/v1/admin/settings', async (request, reply) => {
    if ((await permitted(request, reply, 'admin.view')) === null) return reply;
    return { ids: settings.ids() };
  });
  app.get('/api/v1/admin/settings/:id', async (request, reply) => {
    const actor = await permitted(request, reply, 'admin.view');
    if (actor === null) return reply;
    const { id } = request.params as { id: string };
    return viewFor(install, id, actor.permissions).catch((e: unknown) => failed(reply, e));
  });
  app.put('/api/v1/admin/settings/:id', async (request, reply) => {
    const input = await permittedWith(request, reply, 'admin.view', SettingsUpdateBody);
    if (input === null) return reply;
    const { actor, data } = input;
    const { id } = request.params as { id: string };
    const key = await refusedKey(install, id, data.overrides);
    if (key !== null) return unavailableReply(reply, key);
    return settings.update(id, data, actor).catch((e: unknown) => failed(reply, e));
  });
  registerHistory(app, install);
}

function registerHistory(app: FastifyInstance, install: SettingsInstall): void {
  const { settings, pool } = install;
  app.get('/api/v1/admin/settings/:id/versions', async (request, reply) => {
    if ((await permitted(request, reply, 'admin.view')) === null) return reply;
    const { id } = request.params as { id: string };
    if (!settings.ids().includes(id)) return reply.status(404).send({ code: 'NOT_FOUND' });
    return { items: await settingsVersions(pool, id) };
  });
  app.post('/api/v1/admin/settings/:id/rollback', async (request, reply) => {
    const input = await permittedWith(request, reply, 'admin.view', SettingsRollbackBody);
    if (input === null) return reply;
    const { actor, data } = input;
    const { id } = request.params as { id: string };
    if (!settings.ids().includes(id)) return reply.status(404).send({ code: 'NOT_FOUND' });
    const { version, toVersion, comment } = data;
    const stored = await versionOverrides(pool, id, toVersion);
    if (stored === null) return reply.status(404).send({ code: 'VERSION_NOT_FOUND' });
    const overrides = settings.known(id, stored);
    const key = await refusedKey(install, id, overrides);
    if (key !== null) return unavailableReply(reply, key);
    const change = {
      version,
      overrides,
      comment: `Rollback to version ${String(toVersion)}: ${comment}`,
    };
    return settings
      .update(id, change, actor, 'settings.rollback')
      .catch((e: unknown) => failed(reply, e));
  });
}

function failed(reply: FastifyReply, error: unknown): FastifyReply {
  if (!(error instanceof SettingsError)) throw error;
  // A refused value names its setting (`field`) for the admin table (O74).
  return reply
    .status(STATUS[error.code])
    .send({ code: error.code, detail: error.detail, field: error.field });
}
