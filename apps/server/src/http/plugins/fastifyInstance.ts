/**
 * @file   apps/server/src/http/plugins/fastifyInstance.ts
 * @module server/http
 * @brief  The Fastify instance of the server, made before any plugin or route is added.
 *
 * Responsibility: `createFastify` makes Fastify with the logger (secrets and a phased round's live
 *                 state redacted), the trusted proxies (Caddy) and the base path: behind the
 *                 website the app lives under /games/mini-games/ and the routes see the path
 *                 without it. It also adds an `onRoute` hook and returns the growing list of
 *                 "METHOD /path" entries of every route registered (HEAD is Fastify's own copy of
 *                 each GET and stays out), so it must run before the first route is added.
 * Depends on:     fastify, ../../config/env
 * Used by:        ../app (`App.routes`, read by test/authzSetup)
 * Spec:           docs/spec/04-software-architecture.md §2.1; docs/spec/09-testing-strategy.md §6
 */
import Fastify, { LogController, type FastifyInstance, type FastifyServerOptions } from 'fastify';

import type { Env } from '../../config/env.js';

export function createFastify(env: Env): {
  readonly fastify: FastifyInstance;
  readonly routes: readonly string[];
} {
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
  const fastify = Fastify({
    logger: loggerOptions,
    // The tests' own logs stay free of request lines (Fastify 5.12's `logController`, in place of
    // the deprecated `disableRequestLogging` option).
    logController: new LogController({ disableRequestLogging: env.NODE_ENV === 'test' }),
    trustProxy: proxies.length > 0 ? proxies : false,
    rewriteUrl: (request) => withoutBase(request.url ?? '/', env.SMG_BASE_PATH),
  });
  const routes: string[] = [];
  fastify.addHook('onRoute', (route) => {
    for (const method of [route.method].flat()) {
      if (method !== 'HEAD') routes.push(`${method} ${route.url}`);
    }
  });
  return { fastify, routes };
}

// "/games/mini-games/api/v1/x" → "/api/v1/x" when the base path is "/games/mini-games/".
function withoutBase(url: string, base: string): string {
  if (base === '/') return url;
  if (url === base.slice(0, -1)) return '/';
  return url.startsWith(base) ? url.slice(base.length - 1) : url;
}
