/**
 * @file   apps/server/src/config/env.ts
 * @module server/config
 * @brief  Validates runtime environment variables at startup.
 *
 * Responsibility: parse process.env with a strict zod schema, exit with a readable
 *                 message on invalid or missing values, expose a typed Env object; the
 *                 deployment settings (base path, public URL, trusted proxies, client, admin
 *                 and data directories, 09 §1) and the WebSocket origins derived from them.
 *                 Fail closed: NODE_ENV defaults to production and development features
 *                 need SMG_DEV=1, which is refused for a public (non-localhost) address; so is
 *                 a fixed key (no SMG_ROUND_KEY or SMG_RECOVERY_KEY under SMG_DEV or the tests)
 *                 with a public address or a listening address that is not loopback.
 *                 Website mode (SMG_AUTH_MODE=website, O66) needs the public address, the
 *                 trusted proxies, the proxy secret, the website's local address and its sync
 *                 token, or the server refuses to start (Bingo's checkWebsiteMode, D37).
 *                 SMG_CHAT_PROVIDER: the chat while the admin has chosen none (07 §2).
 * Depends on:     zod, @seasonal/kit (isLocalPath)
 * Used by:        ../main.ts, ../http/app.ts, ../cli, ./features, ../index, ../chat/provider
 * Spec:           docs/spec/10-repository-structure.md §4, §5; docs/spec/07-integration.md §7;
 *                 Bingo 08 §1.1, §5; Bingo 07 §2.3
 */
import { isLocalPath } from '@seasonal/kit';
import { z } from 'zod';

// An HTTP header name (the identity headers of website mode), lower-cased as Node gives them.
// The default of SMG_ROOM_FRAME_MS: how long the room merges its frames (the tests use it too).
export const ROOM_FRAME_MS_DEFAULT = 100;

const headerName = (fallback: string) =>
  z
    .string()
    .regex(/^[A-Za-z0-9-]{1,64}$/, 'a header name')
    .default(fallback)
    .transform((v) => v.toLowerCase());

// The port range stays open so test runs can bind to an ephemeral port (0 → kernel picks).
// Local dev uses the fixed project port 3910 (10 §4).
const envSchema = z.object({
  // Fail closed: without NODE_ENV the server runs as production.
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  // Development features (quick sign-in, Quick Test, fast test rules, bots, system-abort
  // route, load accounts, a cookie without Secure) exist only with SMG_DEV=1 (audit S1).
  SMG_DEV: z.stringbool().default(false),
  SMG_HOST: z.string().min(1).default('127.0.0.1'),
  SMG_PORT: z.coerce.number().int().min(0).max(65535).default(3910),
  // One libpq URL; the integration test overrides it with the Testcontainers URL.
  DATABASE_URL: z.url(),
  // Whether the server migrates the database as it starts (development and tests). An install
  // sets it to false: there the migration step (`cli.js migrate`) connects as the database's
  // owner before the app, which only reads and writes rows (kit K90).
  SMG_MIGRATE_ON_START: z.stringbool().default(true),
  SMG_LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  // Feature flags (./features): e-mail verification, 2FA and outbound webhooks off, guests on.
  SMG_FEATURE_EMAIL_VERIFICATION: z.stringbool().default(false),
  SMG_FEATURE_TWO_FACTOR: z.stringbool().default(false),
  SMG_FEATURE_WEBHOOKS: z.stringbool().default(false),
  SMG_FEATURE_GUESTS: z.stringbool().default(true),
  // Browser origins allowed to open the WebSocket (06 §2), comma-separated; without it the
  // public URL's origin, else the local player and admin clients (allowedOrigins below).
  SMG_ALLOWED_ORIGINS: z
    .string()
    .optional()
    .transform((v) =>
      v
        ?.split(',')
        .map((o) => o.trim())
        .filter((o) => o.length > 0),
    ),
  // Where the app is reachable: "/" standalone, "/games/mini-games/" inside the website (09 §1).
  SMG_BASE_PATH: z
    .string()
    .regex(/^\/([\w-]+\/)*$/, 'starts and ends with "/", e.g. /games/mini-games/')
    .default('/'),
  // The public address (https://games.example.org/); its origin may open the WebSocket.
  SMG_PUBLIC_URL: z.url().optional(),
  // Proxies whose X-Forwarded-For is believed (Caddy's address); none by default.
  SMG_TRUSTED_PROXIES: z
    .string()
    .default('')
    .transform((v) =>
      v
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p.length > 0),
    ),
  // The built player client (index.html, assets/); the image sets it, development has none.
  SMG_WEB_DIR: z.string().optional(),
  // The built admin app, served under /admin/ beside the player client (needs SMG_WEB_DIR).
  SMG_ADMIN_DIR: z.string().optional(),
  // A writable directory (the uploads volume in production) for the maintenance flag.
  SMG_DATA_DIR: z.string().default('./data'),
  // Seals round seeds at rest (AES-256-GCM, 05 §3); 64 hex characters, required outside
  // development and tests (./roundKey).
  SMG_ROUND_KEY: z
    .string()
    .regex(/^[0-9a-f]{64}$/i, '64 hex characters')
    .optional(),
  // Keys the recovery codes' hashes (HMAC-SHA-256, kit K20): its own secret, never the round
  // key and never the one that seals the TOTP secrets; same form and rule as the round key.
  SMG_RECOVERY_KEY: z
    .string()
    .regex(/^[0-9a-f]{64}$/i, '64 hex characters')
    .optional(),
  // Group commit of the round actor (04 §5.3, 08 §7) and the scheduler's poll interval.
  SMG_ENGINE_BATCH_MS: z.coerce.number().int().min(5).max(100).default(20),
  SMG_ENGINE_BATCH_MAX: z.coerce.number().int().min(50).max(1_000).default(200),
  SMG_SCHEDULER_POLL_MS: z.coerce.number().int().min(50).max(1_000).default(100),
  // A round's room frames are merged over this window, the first sent at once (DECISIONS T49).
  SMG_ROOM_FRAME_MS: z.coerce.number().int().min(0).max(250).default(ROOM_FRAME_MS_DEFAULT),
  // Development only (with SMG_DEV=1): a local In Season feed, plain HTTP allowed, used instead
  // of the `seasons.feedUrl` setting (which takes https addresses only).
  SMG_DEV_FEED_URL: z.url().optional(),
  // Development only (with SMG_DEV=1): an open match with no round closes after this many
  // minutes, instead of the setting `match.lobbyIdleCloseMin` (60 by default), so a preview match
  // lives a day (T505): a day too when it is absent and NODE_ENV is development (`pnpm dev`, the
  // preview), not under the tests. Ignored without SMG_DEV; the setting and its default are not touched.
  SMG_DEV_LOBBY_IDLE_CLOSE_MIN: z.coerce.number().int().min(1).max(1_440).optional(),
  // How players sign in (O66, Bingo D37): the game's own accounts (standalone), or only through
  // the website's login, whose proxy passes the visitor as headers to GET <base>auth/website.
  // Production must set it (O307, `checkAuthModeGiven`); elsewhere `local` is the default.
  SMG_AUTH_MODE: z.enum(['local', 'website']).default('local'),
  // The identity headers' names (07 §7); the defaults are the website's.
  SMG_WEBSITE_HEADER_ID: headerName('X-Acting-User-Id'),
  SMG_WEBSITE_HEADER_NAME: headerName('X-Acting-User'),
  SMG_WEBSITE_HEADER_ROLES: headerName('X-Acting-User-Roles'),
  SMG_WEBSITE_HEADER_EMAIL_VERIFIED: headerName('X-Acting-User-Email-Verified'),
  SMG_WEBSITE_HEADER_CAN_HOST: headerName('X-Acting-User-Can-Host'),
  SMG_WEBSITE_HEADER_STEPS: headerName('X-Acting-User-Steps'),
  // The member's player figure code (kit K153, O212 K2); the kit keeps it only when it parses.
  SMG_WEBSITE_HEADER_FIGURE: headerName('X-Acting-User-Figure'),
  SMG_WEBSITE_HEADER_GUEST: headerName('X-Acting-Guest'),
  // The secret the game's proxy route sends in X-Smg-Proxy-Secret with the identity headers
  // (website mode needs it; the installer generates it). No other process knows it.
  SMG_WEBSITE_PROXY_SECRET: z.string().min(32).max(256).optional(),
  // The website's login page; the return path is appended URL-encoded (Bingo D43). A path on
  // the website's own origin, never another site.
  SMG_WEBSITE_LOGIN_PATH: z
    .string()
    .refine(isLocalPath, 'a path on the website, e.g. /login?next=')
    .default('/login?next='),
  // The website's local address for its account-changes feed (the installer writes
  // http://site:3800, the website's container on its Docker network, DECISIONS T233), and
  // the token the feed asks for (X-Games-Sync-Token); the installer fills both.
  SMG_WEBSITE_LOCAL_URL: z.url({ protocol: /^https?$/ }).optional(),
  SMG_WEBSITE_SYNC_TOKEN: z.string().min(16).max(256).optional(),
  // The chat in force while no admin has chosen one (`integrations.chatProvider`, 07 §2); the
  // installer writes hostEmbed for website mode, which defaults to it anyway (../chat/provider).
  SMG_CHAT_PROVIDER: z.enum(['none', 'builtin', 'hostEmbed']).optional(),
});

export type Env = z.infer<typeof envSchema>;

// The development player client's port and origin; the tests' sockets come from the origin, the
// placeholder page names the port.
export const DEV_CLIENT_PORT = 5410;
export const DEV_CLIENT_ORIGIN = `http://localhost:${String(DEV_CLIENT_PORT)}`;
const DEV_ORIGINS = [
  DEV_CLIENT_ORIGIN,
  `http://127.0.0.1:${String(DEV_CLIENT_PORT)}`,
  'http://localhost:5411',
  'http://127.0.0.1:5411',
];

// The origins allowed to open the WebSocket: the list given, else the public URL's, else
// the local development clients.
export function allowedOrigins(env: Env): readonly string[] {
  if (env.SMG_ALLOWED_ORIGINS !== undefined) return env.SMG_ALLOWED_ORIGINS;
  if (env.SMG_PUBLIC_URL !== undefined) return [new URL(env.SMG_PUBLIC_URL).origin];
  return DEV_ORIGINS;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const LOOPBACK_HOSTS = new Set([...LOCAL_HOSTS, '::1']);

// The fixed key of ./roundKey is derived from a label in this source: anyone can compute it.
// It is used when development or the tests run without the real key.
function usesFixedKey(env: Env): boolean {
  const noKey = env.SMG_ROUND_KEY === undefined || env.SMG_RECOVERY_KEY === undefined;
  return (env.SMG_DEV || env.NODE_ENV === 'test') && noKey;
}

// Development features and a fixed key on a public address would be an open door: refuse to start.
function checkDevSafe(env: Env): Env {
  const host = env.SMG_PUBLIC_URL === undefined ? null : new URL(env.SMG_PUBLIC_URL).hostname;
  const publicAddress = host !== null && !LOCAL_HOSTS.has(host);
  if (env.SMG_DEV && publicAddress) {
    throw new Error(
      `SMG_DEV=1 is refused for the public address ${host}: development features stay on localhost`,
    );
  }
  if (usesFixedKey(env) && publicAddress) {
    throw new Error(
      `a fixed key is refused for the public address ${host}: set SMG_ROUND_KEY and SMG_RECOVERY_KEY`,
    );
  }
  if (usesFixedKey(env) && !LOOPBACK_HOSTS.has(env.SMG_HOST)) {
    throw new Error(
      `a fixed key is refused on ${env.SMG_HOST}: listen on 127.0.0.1 or set SMG_ROUND_KEY and SMG_RECOVERY_KEY`,
    );
  }
  return env;
}

// Website mode without its settings would sign nobody in or trust anyone: refuse to start.
function checkWebsiteMode(env: Env): Env {
  if (env.SMG_AUTH_MODE !== 'website') return env;
  const missing = [
    env.SMG_PUBLIC_URL === undefined ? 'SMG_PUBLIC_URL' : null,
    env.SMG_TRUSTED_PROXIES.length === 0 ? 'SMG_TRUSTED_PROXIES' : null,
    env.SMG_WEBSITE_PROXY_SECRET === undefined ? 'SMG_WEBSITE_PROXY_SECRET' : null,
    env.SMG_WEBSITE_LOCAL_URL === undefined ? 'SMG_WEBSITE_LOCAL_URL' : null,
    env.SMG_WEBSITE_SYNC_TOKEN === undefined ? 'SMG_WEBSITE_SYNC_TOKEN' : null,
  ].filter((name) => name !== null);
  if (missing.length > 0) {
    throw new Error(`SMG_AUTH_MODE=website needs ${missing.join(', ')}`);
  }
  return env;
}

// A production start must say how players sign in (standalone `local` or embedded `website`,
// O307): a missing value would choose one by accident. Outside production `local` is the default.
function checkAuthModeGiven(env: Env, source: NodeJS.ProcessEnv): Env {
  if (env.NODE_ENV === 'production' && (source['SMG_AUTH_MODE'] ?? '') === '') {
    throw new Error('SMG_AUTH_MODE must be set in production: local (standalone) or website');
  }
  return env;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (parsed.success) {
    return checkWebsiteMode(checkDevSafe(checkAuthModeGiven(parsed.data, source)));
  }
  // Keep the message compact — users running `pnpm dev` without a .env file need the hint,
  // not a wall of zod issues.
  const issues = parsed.error.issues
    .map((issue) => `  ${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment:\n${issues}`);
}
