/**
 * @file   apps/server/src/http/app.ts
 * @module server/http
 * @brief  Builds the Fastify instance of the server with every plugin and route wired.
 *
 * Responsibility: wire logging, security headers, problem-details, health, metrics, the
 *                 built client and admin app (image) or the placeholder page (development),
 *                 sessions and auth, the account's data export, password change, two-factor sign-in with the step-up gate
 *                 of admin writes, the admin routes (settings documents with every game's
 *                 document and their history, audit log, accounts, abuse signals, live rounds
 *                 with staff actions), the match and round
 *                 routes with their runtime, the boards (leaderboards, profiles, adjustments),
 *                 the chat (builtin with its moderation, or the deployment default of website
 *                 mode, ../chat/provider), the integration (handoff, embed allowlist,
 *                 public read API, webhooks; ./integrationWiring), in website mode the sign-in
 *                 through the website's proxy (./routes/websiteSignIn, O66; no registration,
 *                 password sign-in, password change or dev sign-in there) and, in development,
 *                 the Quick Test onto a fresh Fastify instance, for the registry's games or a
 *                 test's list (a phased fixture, 09 §4.2), under the base
 *                 path (SMG_BASE_PATH) and behind the trusted proxies. The caller owns the
 *                 lifecycle (listen, close, pool disposal). Adapted from Bingo's app.ts.
 * Depends on:     fastify, @smg/application, @smg/contracts, ../db/pool, ../auth/*, ../chat/*,
 *                 ../config/*, ../admin/*, ../integration/embedOrigins, ../round/runtime,
 *                 ./integrationWiring, ./plugins/*, ./routes/*
 * Used by:        ../main.ts, test/*, ../index
 * Spec:           docs/spec/04-software-architecture.md §2.1; docs/spec/06-data-model-api-realtime.md §3
 */
import { RateLimiter, SessionEnds } from '@seasonal/kit/server';
import { SettingsService } from '@smg/application';
import { PLATFORM_SETTINGS } from '@smg/contracts';
import Fastify, { LogController, type FastifyInstance, type FastifyServerOptions } from 'fastify';

import { PgAuditLog } from '../admin/pgAuditLog.js';
import { PgSettingsStore } from '../admin/pgSettingsStore.js';
import { RATE_RULES } from '../auth/rateRules.js';
import {
  cookieConfig,
  registerSessions,
  type CookieConfig,
  type SessionGuard,
} from '../auth/sessionPlugin.js';
import { createChat, type Chat } from '../chat/chat.js';
import { chatDefault, hostChatSource } from '../chat/provider.js';
import type { Env } from '../config/env.js';
import { featuresFrom, type Features } from '../config/features.js';
import type { DbPool } from '../db/pool.js';
import { EmbedAllowlist } from '../integration/embedOrigins.js';
import type { WebhookDelivery } from '../integration/webhookDelivery.js';
import {
  createRoundRuntime,
  gameDocuments,
  gameRules,
  type RoundRuntime,
} from '../round/runtime.js';
import type { InstalledGame } from '@smg-game/registry';
import { registerIntegration } from './integrationWiring.js';
import { registerProblemDetails } from './plugins/problem.js';
import { maintenanceFlag, registerMaintenance } from './plugins/maintenance.js';
import { registerSecurityHeaders } from './plugins/securityHeaders.js';
import { registerAccountExport } from './routes/accountExport.js';
import { registerAdminAccounts } from './routes/adminAccounts.js';
import { registerAdminAudit } from './routes/adminAudit.js';
import { registerAdminRounds } from './routes/adminRounds.js';
import { registerAdminSettings } from './routes/adminSettings.js';
import { registerLeaderboardRoutes } from './routes/leaderboards.js';
import { registerMatchRoutes } from './routes/matches.js';
import { registerClientError } from './routes/clientError.js';
import { registerQuickTest } from './routes/quickTest.js';
import { registerRoundRoutes } from './routes/rounds.js';
import { registerSeasonRoutes } from './routes/seasons.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerChatRoutes } from './routes/chat.js';
import { registerDevSignIn } from './routes/devSignIn.js';
import { registerHealth } from './routes/health.js';
import { createMetrics, registerMetrics, type MetricsHandle } from './routes/metrics.js';
import { registerPasswordChange } from './routes/password.js';
import { registerPlaceholder } from './routes/placeholder.js';
import { registerServerPageStyles } from './routes/serverPageStyles.js';
import { registerTwoFactor } from './routes/twoFactor.js';
import { registerWebClient } from './routes/webClient.js';
import { registerWebsiteSignIn } from './routes/websiteSignIn.js';

interface AppDeps {
  readonly env: Env;
  readonly pool: DbPool;
  // The installed games: the registry's, or a test's list with a phased fixture (09 §4.2).
  readonly games?: readonly InstalledGame[];
  // The play limits' clock: a test suite's, so it never waits for a host's or a team's
  // interval (../round/guessLimits); the real clock without one.
  readonly limitsNow?: () => number;
}

export interface App {
  readonly fastify: FastifyInstance;
  readonly metrics: MetricsHandle;
  readonly settings: SettingsService;
  readonly audit: PgAuditLog;
  // Ended sessions (logout, suspension, password change): the gateway closes their sockets.
  readonly sessionEnds: SessionEnds;
  // Rounds, matches and their timers; started with `runtime.start()`, stopped on close.
  readonly runtime: RoundRuntime;
  // The builtin chat; the gateway sends its events.
  readonly chat: Chat;
  // The embed allowlist: the gateway's Origin check reads it too (Bingo 07 §3.4).
  readonly embeds: EmbedAllowlist;
  // Queued webhook deliveries; ../main sends them while SMG_FEATURE_WEBHOOKS is on.
  readonly webhooks: WebhookDelivery;
  readonly cookieName: string;
}

// Fastify with the logger, the trusted proxies (Caddy) and the base path: behind the website
// the app lives under /games/mini-games/ and the routes see the path without it.
function createFastify(env: Env): FastifyInstance {
  // Fastify builds the pino logger from this options object; passing a pre-made pino
  // instance would widen generics in a way exactOptionalPropertyTypes rejects.
  const loggerOptions: FastifyServerOptions['logger'] =
    env.NODE_ENV === 'test'
      ? false
      : {
          level: env.SMG_LOG_LEVEL,
          // Secrets and seeds never reach a log line (05 §3).
          // A phased round's live state never reaches a log either (05 §3.2).
          redact: [
            'req.headers.cookie',
            'req.headers["x-csrf-token"]',
            '*.seed',
            '*.secret',
            '*.prefs',
            '*.choice',
            '*.counts',
          ],
          ...(env.SMG_DEV
            ? { transport: { target: 'pino-pretty', options: { singleLine: true } } }
            : {}),
        };
  const proxies = env.SMG_TRUSTED_PROXIES;
  return Fastify({
    logger: loggerOptions,
    // The tests' own logs stay free of request lines (Fastify 5.12's `logController`, in place of
    // the deprecated `disableRequestLogging` option).
    logController: new LogController({ disableRequestLogging: env.NODE_ENV === 'test' }),
    trustProxy: proxies.length > 0 ? proxies : false,
    rewriteUrl: (request) => withoutBase(request.url ?? '/', env.SMG_BASE_PATH),
  });
}

// The metrics read at scrape time: the rounds in memory and the In Season feed's age.
function attachSources(metrics: MetricsHandle, runtime: RoundRuntime): void {
  metrics.attach({
    rounds: () => runtime.rounds.stats(),
    feedAgeSeconds: async () => {
      const at = (await runtime.seasons.feedState()).fetchedAt;
      return at === null ? null : (Date.now() - at) / 1_000;
    },
  });
}

// Problems, maintenance, metrics, health, and the built client (or the placeholder page).
function registerBasics(fastify: FastifyInstance, deps: AppDeps, metrics: MetricsHandle): void {
  registerProblemDetails(fastify);
  // `smg maintenance on`: no new match or round while the flag file exists (10 §6).
  registerMaintenance(fastify, maintenanceFlag(deps.env.SMG_DATA_DIR));
  registerMetrics(fastify, metrics);
  registerHealth(fastify, deps.pool, deps.env.SMG_AUTH_MODE === 'website');
  // The stylesheet of the pages the server writes itself (the CSP allows no inline style).
  registerServerPageStyles(fastify);
  // The built client in the image; the placeholder page in development (Vite serves it).
  if (deps.env.SMG_WEB_DIR === undefined) {
    registerPlaceholder(fastify, { dev: deps.env.SMG_DEV, port: deps.env.SMG_PORT });
  } else {
    registerWebClient(fastify, deps.env.SMG_WEB_DIR, deps.env.SMG_ADMIN_DIR);
  }
}

// The kit's SessionEnds: a listener that fails is logged and stops no other (T423).
function sessionEndsOf(fastify: FastifyInstance): SessionEnds {
  return new SessionEnds((error) => {
    fastify.log.error({ err: error }, 'A session-end listener failed');
  });
}

// Website mode's sign-in route (O66); null in local mode.
function signInPathOf(env: AppDeps['env']): string | null {
  return env.SMG_AUTH_MODE === 'website' ? `${env.SMG_BASE_PATH}auth/website` : null;
}

// What the session hook checks requests against; checkWebsiteMode (../config/env) makes sure
// website mode has its public address.
function sessionGuardOf(env: AppDeps['env'], embeds: EmbedAllowlist): SessionGuard {
  const website = env.SMG_AUTH_MODE === 'website';
  return {
    signInPath: signInPathOf(env),
    trustedProxies: env.SMG_TRUSTED_PROXIES,
    publicHost: website ? new URL(env.SMG_PUBLIC_URL ?? '').host : null,
    handoffOrigins: () => embeds.config().handoffOrigins,
  };
}

// What the pages may frame and be framed by: the host's chat room while the provider is
// hostEmbed, and in website mode the website's shared call view, nothing else there (07 §2);
// standalone, the allowlisted sites frame the game. Everything but development is behind TLS,
// as the session cookie is told.
function headerRulesOf(env: AppDeps['env'], embeds: EmbedAllowlist, chat: () => string) {
  const website = env.SMG_AUTH_MODE === 'website';
  return {
    mode: website ? ('website' as const) : ('standalone' as const),
    secure: !env.SMG_DEV,
    chat,
    sharedCall: website ? new URL('/embed/call/shared', env.SMG_PUBLIC_URL).href : '',
    embedOrigins: () => embeds.config().origins,
  };
}

// How players sign in: local accounts with passwords (and, in development, the quick
// sign-in), or in website mode only through the website's proxy (O66, Bingo D37).
function registerSignIn(
  fastify: FastifyInstance,
  deps: AppDeps & { cookie: CookieConfig; features: Features; sessionEnds: SessionEnds },
): void {
  const { env, pool, cookie, features, sessionEnds } = deps;
  const website = env.SMG_AUTH_MODE === 'website';
  const signInPath = signInPathOf(env);
  // One limiter for the two password checks of an account: its change and its deletion
  // (per account and address, owner decision O130).
  const passwordLimit = new RateLimiter(RATE_RULES.loginAccountIp);
  registerAuthRoutes(fastify, { pool, cookie, features, sessionEnds, signInPath, passwordLimit });
  // The own data as a file, in both modes (PROD-READINESS, docs/PRIVACY-DATA.md).
  registerAccountExport(fastify, { pool });
  if (website) {
    registerWebsiteSignIn(fastify, { env, pool, cookie, sessionEnds });
    return;
  }
  registerPasswordChange(fastify, { pool, sessionEnds, limit: passwordLimit });
  // Development only: quick sign-in as host or player (never in a production build).
  if (env.SMG_DEV) registerDevSignIn(fastify, { pool, cookie, sessionEnds });
}

export async function buildApp(deps: AppDeps): Promise<App> {
  const fastify = createFastify(deps.env);
  // Development features only with SMG_DEV=1 (fail closed).
  const isDev = deps.env.SMG_DEV;
  const audit = new PgAuditLog(deps.pool);
  const documents = { ...PLATFORM_SETTINGS, ...gameDocuments(deps.games) };
  const rules = gameRules(deps.games);
  const settings = new SettingsService(documents, new PgSettingsStore(deps.pool), audit, rules);
  // Loaded before the first request: the CSP's frame-ancestors and the CORS checks read it.
  const embeds = new EmbedAllowlist(deps.pool);
  await embeds.list();
  const chatFallback = chatDefault(deps.env);
  const website = deps.env.SMG_AUTH_MODE === 'website';
  const chatSource = hostChatSource(settings, chatFallback, deps.env.SMG_PUBLIC_URL);
  await registerSecurityHeaders(fastify, headerRulesOf(deps.env, embeds, chatSource));
  const metrics = createMetrics();
  const observe = metrics.rounds;
  registerBasics(fastify, deps, metrics);
  const cookie = cookieConfig(!isDev, deps.env.SMG_BASE_PATH);
  const sessionEnds = sessionEndsOf(fastify);
  await registerSessions(fastify, deps.pool, cookie, sessionGuardOf(deps.env, embeds));
  const features = featuresFrom(deps.env);
  registerSignIn(fastify, { ...deps, cookie, features, sessionEnds });
  registerTwoFactor(fastify, { pool: deps.pool, env: deps.env, features, audit });
  registerAdminSettings(fastify, { settings, pool: deps.pool, website, chat: chatFallback });
  registerAdminAudit(fastify, audit);
  registerAdminAccounts(fastify, { pool: deps.pool, audit, sessionEnds });
  // The installed games and the limits' clock come with `deps` (a test's, or none).
  const runtime = createRoundRuntime(deps.env, deps.pool, settings, { ...deps, observe });
  attachSources(metrics, runtime);
  const { play, limits, store } = runtime;
  registerMatchRoutes(fastify, { play, settings, series: runtime.series, pool: deps.pool, limits });
  registerRoundRoutes(fastify, { play, limits, store, pool: deps.pool });
  registerSeasonRoutes(fastify, { pool: deps.pool, seasons: runtime.seasons, audit });
  registerLeaderboardRoutes(fastify, { pool: deps.pool, audit });
  registerAdminRounds(fastify, { play, pool: deps.pool, audit, settings });
  const chat = createChat(deps.pool, settings, runtime.rounds, chatFallback);
  registerChatRoutes(fastify, { chat, audit });
  const integration = { ...deps, features, embeds, audit, cookie, sessionEnds, runtime };
  const webhooks = registerIntegration(fastify, integration);
  if (isDev) registerQuickTest(fastify, { play, pool: deps.pool, settings });
  if (isDev) registerClientError(fastify);
  fastify.addHook('onClose', () => runtime.stop());
  return {
    fastify,
    metrics,
    settings,
    audit,
    sessionEnds,
    runtime,
    chat,
    embeds,
    webhooks,
    cookieName: cookie.name,
  };
}

// "/games/mini-games/api/v1/x" → "/api/v1/x" when the base path is "/games/mini-games/".
function withoutBase(url: string, base: string): string {
  if (base === '/') return url;
  if (url === base.slice(0, -1)) return '/';
  return url.startsWith(base) ? url.slice(base.length - 1) : url;
}
