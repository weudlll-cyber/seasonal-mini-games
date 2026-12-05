/**
 * @file   apps/server/test/websiteHealth.integration.test.ts
 * @module server/test
 * @brief  Website mode: the health address the website's watchdog asks (GAME-INTEGRATION §6).
 *
 * Responsibility: `GET /games/mini-games/readyz` answers 200 with no login, no cookie and no proxy
 *                 secret while the database responds, names no member and sets no cookie, and the
 *                 liveness route beside it does the same. It is the address the website adds to
 *                 `game_health_path` for mini-games (deploy/install/lib/games.sh).
 * Depends on:     vitest, ./harness, ./websiteHelpers
 * Spec:           docs/spec/07-integration.md §7; website docs/GAME-INTEGRATION.md "A game's health address"
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startHarness, stopHarness, SUITE_TIMEOUT_MS, type Harness } from './harness.js';
import { BASE, WEBSITE } from './websiteHelpers.js';

let harness: Harness;

beforeAll(async () => {
  harness = await startHarness(WEBSITE);
}, SUITE_TIMEOUT_MS);
afterAll(async () => {
  await stopHarness(harness);
}, SUITE_TIMEOUT_MS);

describe("the website's health address", () => {
  it.each(['readyz', 'healthz'])(
    '%s answers 200 to a bare request, with no cookie',
    async (name) => {
      const answer = await harness.built.fastify.inject({ method: 'GET', url: `${BASE}${name}` });
      expect(answer.statusCode).toBe(200);
      expect(answer.headers['set-cookie']).toBeUndefined();
    },
  );

  it('readyz is the database check: ready, and nothing about a member', async () => {
    const answer = await harness.built.fastify.inject({ method: 'GET', url: `${BASE}readyz` });
    const body = answer.json<{ status: string; websiteFeed: object }>();
    expect(body.status).toBe('ready');
    expect(Object.keys(body).sort()).toEqual(['status', 'websiteFeed']);
  });
});
