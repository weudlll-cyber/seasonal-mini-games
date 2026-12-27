/**
 * @file   apps/server/test/session.ts
 * @module server/test
 * @brief  A signed-in test client: dev quick sign-in, cookie and CSRF token on every call.
 *
 * Responsibility: sign in through POST /api/v1/dev/sign-in, read the CSRF token from GET
 *                 /api/v1/session, and send both with every request, as a browser does
 *                 (`clientOf` is that client for any cookie and token, website mode's too).
 * Depends on:     fastify (inject)
 * Used by:        ./*.integration.test.ts
 * Spec:           Bingo 03 §3, §8
 */
import type { FastifyInstance, LightMyRequestResponse } from 'fastify';

export interface Client {
  readonly cookie: string;
  readonly csrf: string;
  post(url: string, body: unknown): Promise<LightMyRequestResponse>;
  put(url: string, body: unknown): Promise<LightMyRequestResponse>;
  get(url: string): Promise<LightMyRequestResponse>;
  del(url: string): Promise<LightMyRequestResponse>;
}

export async function signIn(
  app: FastifyInstance,
  as: 'host' | 'admin' | 'player-1' | 'player-2' | 'player-3',
): Promise<Client> {
  const r = await app.inject({ method: 'POST', url: '/api/v1/dev/sign-in', payload: { as } });
  const cookie = `smg_session=${r.cookies.find((c) => c.name === 'smg_session')?.value ?? ''}`;
  const s = await app.inject({ method: 'GET', url: '/api/v1/session', headers: { cookie } });
  const csrf = s.json<{ csrfToken: string }>().csrfToken;
  return clientOf(app, cookie, csrf);
}

export const MEMBER_PASSWORD = 'a long enough test passphrase';

// A registered account (e-mail `<name>@example.org`) with its session: id, cookie and CSRF token.
export async function registerMember(app: FastifyInstance, name: string) {
  const made = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: { email: `${name}@example.org`, displayName: name, password: MEMBER_PASSWORD },
  });
  if (made.statusCode !== 201)
    throw new Error(`registering ${name} answered ${String(made.statusCode)}`);
  const value = made.cookies.find((c) => c.name === 'smg_session')?.value ?? '';
  const cookie = `smg_session=${value}`;
  const session = (
    await app.inject({ method: 'GET', url: '/api/v1/session', headers: { cookie } })
  ).json<{ csrfToken: string; account: { id: string } }>();
  return { id: session.account.id, csrf: session.csrfToken, cookie };
}

// The client for a session's cookie and CSRF token; `base` is put before every url (website
// mode serves the API under its base path).
export function clientOf(app: FastifyInstance, cookie: string, csrf: string, base = ''): Client {
  const headers = { cookie, 'x-csrf-token': csrf };
  const send = (method: 'POST' | 'PUT', url: string, body: unknown) =>
    app.inject({ method, url: `${base}${url}`, payload: body as object, headers });
  return {
    cookie,
    csrf,
    post: (url, body) => send('POST', url, body),
    put: (url, body) => send('PUT', url, body),
    get: (url) => app.inject({ method: 'GET', url: `${base}${url}`, headers }),
    del: (url) => app.inject({ method: 'DELETE', url: `${base}${url}`, headers }),
  };
}
