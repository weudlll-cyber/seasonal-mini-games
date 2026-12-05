/**
 * @file   apps/server/test/accountDeletion.integration.test.ts
 * @module server/test
 * @brief  Deleting an account a board adjustment names (DECISIONS O171).
 *
 * Responsibility: an account named in a board adjustment, as the corrected player or as the staff
 *                 member who made it, deletes itself (DELETE /me); the adjustment stays with its
 *                 points and reason and loses that name only. While the account exists, nothing
 *                 changes or removes a row, taking a name off included. The test's database is
 *                 its own and goes with it.
 * Depends on:     vitest, ./harness
 * Spec:           docs/spec/06-data-model-api-realtime.md §2.6
 */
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

// A registered account with its session: its id and its own deletion.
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
  const remove = () =>
    app.inject({
      method: 'DELETE',
      url: '/api/v1/me',
      payload: { password: PASSWORD },
      headers: { cookie, 'x-csrf-token': session.csrfToken },
    });
  return { id: session.account.id, remove };
}

async function adjust(accountId: string, actorId: string, reason: string): Promise<void> {
  await harness.pool.query(
    `INSERT INTO smg.leaderboard_adjustments (period_id, account_id, delta, reason, actor_account_id)
     SELECT id, $1, 5, $3, $2 FROM smg.leaderboard_periods WHERE kind = 'all_time'`,
    [accountId, actorId, reason],
  );
}

async function kept(reason: string) {
  const r = await harness.pool.query<{ account: string | null; actor: string | null }>(
    `SELECT account_id::text AS account, actor_account_id::text AS actor, delta
     FROM smg.leaderboard_adjustments WHERE reason = $1`,
    [reason],
  );
  return r.rows;
}

describe('deleting an account a board adjustment names', () => {
  it('lets the corrected player go and keeps the correction without the name', async () => {
    const player = await member('corrected');
    const staff = await member('corrector');
    await adjust(player.id, staff.id, 'for the player');
    expect((await player.remove()).statusCode).toBe(204);
    expect(await kept('for the player')).toEqual([{ account: null, actor: staff.id, delta: 5 }]);
    // Then the staff member who made it.
    expect((await staff.remove()).statusCode).toBe(204);
    expect(await kept('for the player')).toEqual([{ account: null, actor: null, delta: 5 }]);
  });

  it('lets an account go that is both names of one correction', async () => {
    const both = await member('both-sides');
    await adjust(both.id, both.id, 'for themselves');
    expect((await both.remove()).statusCode).toBe(204);
    expect(await kept('for themselves')).toEqual([{ account: null, actor: null, delta: 5 }]);
  });

  it('keeps every row unchanged while its accounts exist', async () => {
    const player = await member('staying');
    await adjust(player.id, player.id, 'stays');
    const refused = [
      'UPDATE smg.leaderboard_adjustments SET account_id = NULL',
      'UPDATE smg.leaderboard_adjustments SET actor_account_id = NULL',
      'UPDATE smg.leaderboard_adjustments SET delta = 50',
      'DELETE FROM smg.leaderboard_adjustments',
    ];
    for (const sql of refused) {
      await expect(harness.pool.query(sql), sql).rejects.toThrow(/append-only/);
    }
    expect(await kept('stays')).toEqual([{ account: player.id, actor: player.id, delta: 5 }]);
  });
});
