/**
 * @file   apps/server/test/accountExport.integration.test.ts
 * @module server/test
 * @brief  GET /me/export: a person's own data as one JSON file (docs/PRIVACY-DATA.md).
 *
 * Responsibility: an account that has played, chatted, been given points and an abuse signal
 *                 gets exactly those rows in the file and nothing of anyone else's; no secret
 *                 (password hash, session token or CSRF token) is in it; the moves of a round
 *                 still running are not; a guest gets 401; the export is limited
 *                 like the deletion (5 an account and address in 15 minutes). The test's
 *                 database is its own and goes with it.
 * Depends on:     vitest, ./harness
 * Spec:           docs/spec/06-data-model-api-realtime.md §3; docs/PRIVACY-DATA.md
 */
import type { AccountExportView } from '@smg/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startHarness, stopHarness, SUITE_TIMEOUT_MS, type Harness } from './harness.js';

const PASSWORD = 'a long enough test passphrase';

let harness: Harness;

beforeAll(async () => {
  harness = await startHarness();
}, SUITE_TIMEOUT_MS);
afterAll(async () => {
  await stopHarness(harness);
}, SUITE_TIMEOUT_MS);

// A registered account with its session cookie and the call of its own export.
async function member(name: string) {
  const app = harness.built.fastify;
  const made = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: { email: `${name}@example.com`, displayName: name, password: PASSWORD },
  });
  expect(made.statusCode).toBe(201);
  const value = made.cookies.find((c) => c.name === 'smg_session')?.value ?? '';
  const cookie = `smg_session=${value}`;
  const session = (
    await app.inject({ method: 'GET', url: '/api/v1/session', headers: { cookie } })
  ).json<{ csrfToken: string; account: { id: string } }>();
  const download = () =>
    app.inject({ method: 'GET', url: '/api/v1/me/export', headers: { cookie } });
  return { id: session.account.id, csrf: session.csrfToken, cookie, download };
}

// One match the account joined, with a round that ended and one still open, a result and a
// move in each, a league point, an adjustment, an abuse signal,
// a saved preference and a lobby chat line.
async function play(accountId: string, code: string): Promise<void> {
  const q = (sql: string, params: unknown[] = []) => harness.pool.query(sql, params);
  const match = await q(
    `INSERT INTO smg.matches (code, game_id, title, max_players, status)
     VALUES ($1, 'guess-the-number', 'Export match', 10, 'open') RETURNING id`,
    [code],
  );
  const matchId = (match.rows[0] as { id: string }).id;
  await q(
    'INSERT INTO smg.match_players (match_id, player_key, account_id) VALUES ($1, $2::text, $2::uuid)',
    [matchId, accountId],
  );
  for (const [index, status] of [
    [1, 'ended'],
    [2, 'open'],
  ] as const) {
    const round = await q(
      `INSERT INTO smg.rounds (match_id, round_index, game_id, status, secret_mode, season,
                               season_source, special_on, halving, teams_on, cooldown_ms,
                               settings, seed_enc)
       VALUES ($1, $2, 'guess-the-number', $3, 'individual', 'spring', 'manual', false, false,
               false, 3000, '{}', '\\x00') RETURNING id`,
      [matchId, index, status],
    );
    const roundId = (round.rows[0] as { id: string }).id;
    await q(
      `INSERT INTO smg.round_results (round_id, player_key, solved, guesses, points)
       VALUES ($1, $2, true, 3, 10)`,
      [roundId, accountId],
    );
    await q(
      `INSERT INTO smg.round_events (round_id, seq, type, payload, occurred_at, actor_account_id)
       VALUES ($1, 1, 'guess', '{"value":5}', now(), $2)`,
      [roundId, accountId],
    );
  }
  await q(
    `INSERT INTO smg.league_entries (period_id, account_id, points, wins, solves, matches)
     SELECT id, $1, 10, 1, 1, 1 FROM smg.leaderboard_periods WHERE kind = 'all_time'`,
    [accountId],
  );
  await q(
    `INSERT INTO smg.leaderboard_adjustments (period_id, account_id, delta, reason)
     SELECT id, $1, 5, 'a correction for export' FROM smg.leaderboard_periods WHERE kind = 'all_time'`,
    [accountId],
  );
  await q(
    "INSERT INTO smg.abuse_signals (account_id, kind, detail, weight) VALUES ($1, 'loginFailed', '203.0.113.7', 1)",
    [accountId],
  );
  await q(
    `INSERT INTO smg.account_game_prefs (account_id, game_id, prefs) VALUES ($1, 'mind-games', '{"a":1}')`,
    [accountId],
  );
  await q(
    `INSERT INTO smg.chat_messages (room_id, account_id, kind, body, body_shown)
     SELECT id, $1, 'player', 'hello export', 'hello export' FROM smg.chat_rooms WHERE kind = 'lobby'`,
    [accountId],
  );
}

describe('GET /me/export', () => {
  it('answers the account its own rows as a file, and nobody else’s', async () => {
    const me = await member('exporter');
    const other = await member('bystander');
    await play(me.id, 'EXPRT1');
    await play(other.id, 'OTHER1');
    const res = await me.download();
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/^attachment; filename=".+\.json"$/);
    expect(res.headers['cache-control']).toBe('no-store');
    const data = res.json<AccountExportView>();
    expect(data.account).toMatchObject({
      id: me.id,
      email: 'exporter@example.com',
      displayName: 'exporter',
      roles: ['player'],
    });
    expect(data.matches.map((m) => m.code)).toEqual(['EXPRT1']);
    expect(data.results.map((r) => r.matchCode)).toEqual(['EXPRT1', 'EXPRT1']);
    expect(data.leagueEntries).toMatchObject([{ period: 'All time', points: 10 }]);
    expect(data.boardAdjustments).toMatchObject([{ delta: 5, reason: 'a correction for export' }]);
    expect(data.abuseSignals).toMatchObject([{ kind: 'loginFailed', detail: '203.0.113.7' }]);
    expect(data.gamePreferences).toMatchObject([{ gameId: 'mind-games', prefs: { a: 1 } }]);
    expect(data.chatMessages).toMatchObject([{ room: 'lobby', body: 'hello export' }]);
    expect(data.sessions).toHaveLength(1);
    expect(res.body).not.toContain('OTHER1');
    expect(res.body).not.toContain('bystander');
  });

  it('shows the moves of a round only once it has ended', async () => {
    const me = await member('secretkeeper');
    await play(me.id, 'SECRT1');
    const data = (await me.download()).json<AccountExportView>();
    expect(data.results.map((r) => r.roundIndex)).toEqual([1, 2]);
    expect(data.roundEvents.map((e) => [e.roundIndex, e.type])).toEqual([[1, 'guess']]);
  });

  it('holds no secret: no password hash, session token or CSRF token', async () => {
    const me = await member('nosecrets');
    const hash = await harness.pool.query<{ h: string }>(
      'SELECT password_hash AS h FROM smg.accounts WHERE id = $1',
      [me.id],
    );
    const body = (await me.download()).body;
    expect(body).not.toContain(hash.rows[0]?.h ?? 'missing');
    expect(body).not.toContain(me.csrf);
    expect(body).not.toContain(me.cookie.split('=')[1] ?? 'missing');
    expect(body).not.toMatch(/password|token/i);
  });
});

describe('who may export, and how often', () => {
  it('refuses a request without an account', async () => {
    const res = await harness.built.fastify.inject({ method: 'GET', url: '/api/v1/me/export' });
    expect(res.statusCode).toBe(401);
  });

  it('is limited like the deletion: five in 15 minutes for an account and address', async () => {
    const me = await member('hurried');
    for (let i = 0; i < 5; i++) expect((await me.download()).statusCode).toBe(200);
    const sixth = await me.download();
    expect(sixth.statusCode).toBe(429);
    expect(sixth.json<{ code: string }>().code).toBe('RATE_LIMITED');
  });
});
