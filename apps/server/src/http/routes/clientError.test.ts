/**
 * @file   apps/server/src/http/routes/clientError.test.ts
 * @module server/http
 * @brief  The development route that takes the client's page errors into the log (DECISIONS O219).
 *
 * Responsibility: a well-formed record answers 204 and is logged as an error line; a record with an
 *                 unknown kind, a missing field or an extra field answers 400 and logs nothing.
 * Depends on:     vitest, fastify, ./clientError
 * Spec:           docs/DECISIONS.md O219
 */
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';

import { registerClientError } from './clientError.js';

const record = {
  kind: 'render',
  source: 'page',
  message: 'scene exploded',
  stack: 'Error: scene exploded\n    at Scene',
  url: 'http://127.0.0.1:4410/games/mini-games/#/match/ABC123',
  build: '{"commit":"1da4eb9"}',
};

async function post(body: unknown): Promise<{ status: number; logged: unknown[] }> {
  const logged: unknown[] = [];
  const app = Fastify();
  // Stand in for the logger's error call; the route's line is what the test reads.
  app.addHook('onRequest', (request, _reply, done) => {
    request.log.error = (obj: unknown) => logged.push(obj);
    done();
  });
  registerClientError(app);
  const answer = await app.inject({
    method: 'POST',
    url: '/api/v1/dev/client-error',
    payload: body as object,
  });
  await app.close();
  return { status: answer.statusCode, logged };
}

describe('POST /api/v1/dev/client-error (O219)', () => {
  it('logs a well-formed record as an error line', async () => {
    const { status, logged } = await post(record);
    expect(status).toBe(204);
    expect(logged).toEqual([{ clientError: record }]);
  });

  it('refuses an unknown kind, a missing field and an extra field, and logs nothing', async () => {
    for (const bad of [
      { ...record, kind: 'other' },
      { ...record, stack: undefined },
      { ...record, extra: 1 },
    ]) {
      const { status, logged } = await post(bad);
      expect(status).toBe(400);
      expect(logged).toEqual([]);
    }
  });
});
