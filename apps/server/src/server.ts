/**
 * @file   apps/server/src/server.ts
 * @module server
 * @brief  Composition root: loads env, starts Fastify and the gateway.
 *
 * Responsibility: `startServer`, run by ./main (`pnpm dev`, `node dist/main.js`, the
 *                 Dockerfile `server` command) and by the automated runs' test server with
 *                 their clock for the play limits (../tools/testServer, DECISIONS T406);
 *                 migrates the database first unless the install's migration step does
 *                 (SMG_MIGRATE_ON_START, T436); attaches the realtime gateway, recovers every
 *                 running round and starts its timers, starts the retention jobs (sessions,
 *                 handoff replay cache, chat messages), with SMG_FEATURE_WEBHOOKS the webhook
 *                 deliveries, in website mode the poller of the website's account-changes feed
 *                 (O66), and closes everything on SIGINT/SIGTERM (open batches written first).
 *                 The integration tests import buildApp directly.
 * Depends on:     ./config/env, ./db/pool, ./db/migrator, ./http/app, ./auth/retention,
 *                 ./chat/retention, ./integration/webhookDelivery, ./integration/accountFeed,
 *                 ./realtime/gateway
 * Used by:        ./main, ../tools/testServer
 * Spec:           docs/spec/04-software-architecture.md §2.1, §5.3; Bingo 08 §4
 */
import { startRetention } from './auth/retention.js';
import { startChatRetention } from './chat/retention.js';
import { allowedOrigins, loadEnv, type Env } from './config/env.js';
import { startAccountFeed } from './integration/accountFeed.js';
import { startWebhookDelivery } from './integration/webhookDelivery.js';
import { migrate } from './db/migrator.js';
import { createPool, type DbPool } from './db/pool.js';
import { buildApp, type App } from './http/app.js';
import { attachGateway } from './realtime/gateway.js';

// `limitsNow`: the play limits' clock, an automated run's that never waits; the real one without.
export async function startServer(
  extra: { readonly limitsNow?: () => number } = {},
): Promise<void> {
  const env = loadEnv();
  const pool = createPool(env.DATABASE_URL);
  const applied = env.SMG_MIGRATE_ON_START ? await migrate(pool) : [];
  const app = await buildApp({ env, pool, ...extra });
  if (applied.length > 0) app.fastify.log.info({ migrations: applied }, 'applied migrations');
  const io = attachGateway(app.fastify.server, {
    pool,
    play: app.runtime.play,
    series: app.runtime.series,
    limits: app.runtime.limits,
    chat: app.chat,
    cookieName: app.cookieName,
    allowedOrigins: allowedOrigins(env),
    embeds: app.embeds,
    path: `${env.SMG_BASE_PATH}ws`,
    sessionEnds: app.sessionEnds,
    roomFrameMs: env.SMG_ROOM_FRAME_MS,
    sockets: app.metrics.sockets,
  });
  const recovered = await app.runtime.start();
  if (recovered > 0) app.fastify.log.info({ rounds: recovered }, 'recovered running rounds');
  await app.fastify.listen({ host: env.SMG_HOST, port: env.SMG_PORT });
  const stopRetention = startRetention(pool);
  const stopChatRetention = startChatRetention(pool, app.settings);
  const stopWebhooks = env.SMG_FEATURE_WEBHOOKS ? startWebhookDelivery(app.webhooks) : () => {};
  const stopFeed = startFeed(env, pool, app);
  const shutdown = async (): Promise<void> => {
    stopRetention();
    stopChatRetention();
    stopWebhooks();
    stopFeed();
    await io.close();
    await app.fastify.close();
    await pool.end();
  };
  process.once('SIGINT', () => void shutdown().then(() => process.exit(0)));
  process.once('SIGTERM', () => void shutdown().then(() => process.exit(0)));
}

// Website mode: the website's account changes (checkWebsiteMode made sure of the settings).
function startFeed(env: Env, pool: DbPool, app: App): () => void {
  if (env.SMG_AUTH_MODE !== 'website') return () => {};
  return startAccountFeed({
    pool,
    issuer: new URL(env.SMG_PUBLIC_URL ?? '').origin,
    localUrl: env.SMG_WEBSITE_LOCAL_URL ?? '',
    token: env.SMG_WEBSITE_SYNC_TOKEN ?? '',
    sessionEnds: app.sessionEnds,
    log: app.fastify.log,
  });
}
