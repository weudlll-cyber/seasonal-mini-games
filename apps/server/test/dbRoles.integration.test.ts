/**
 * @file   apps/server/test/dbRoles.integration.test.ts
 * @module server/test
 * @brief  The two database roles on a real PostgreSQL: the conversion of a database made before
 *         them, and what the app role may and may not do afterwards (kit K90).
 *
 * Responsibility: a database migrated by the superuser (as an older install) is converted with
 *                 the kit's db-roles.sql (as ops/lib/config.sh apply_db_roles sends it); the
 *                 owner then runs the migration step, which grants the app role; the app role reads and writes rows, only adds to the event
 *                 logs, only reads the migration record and creates, alters and drops nothing; it
 *                 deletes an account a board adjustment names, whose name then goes (O171).
 *                 A fresh database migrates as the owner from nothing.
 * Depends on:     vitest, node:fs, pg (through ../src/db/pool), ./harness, ../src/db/migrator,
 *                 the kit's ops/lib/db-roles.sql
 * Spec:           DECISIONS T436; kit docs/OPERATIONS.md "Database roles"
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { APP_ROLE, migrate } from '../src/db/migrator.js';
import { createPool, type DbPool } from '../src/db/pool.js';
import { startHarness, stopHarness, SUITE_TIMEOUT_MS, type Harness } from './harness.js';

const PASSWORD = { smg_owner: 'owner-password-for-test', smg_app: 'app-password-for-the-test' };

// The kit's script with the game's names, as ops/lib/db-roles.sh fills it in.
function kitRolesSql(): string {
  const kit = path.dirname(createRequire(import.meta.url).resolve('@seasonal/kit/tokens.css'));
  return readFileSync(path.join(kit, '../ops/lib/db-roles.sql'), 'utf8')
    .replaceAll('__SCHEMA__', APP_ROLE.schema)
    .replaceAll('__OWNER__', 'smg_owner')
    .replaceAll('__APP__', APP_ROLE.role)
    .replaceAll('__OWNER_PASSWORD__', PASSWORD.smg_owner)
    .replaceAll('__APP_PASSWORD__', PASSWORD.smg_app);
}

let harness: Harness;
const opened: DbPool[] = [];

// A pool on `database` as `role`, or as the container's superuser.
function poolOn(database: string, role?: keyof typeof PASSWORD): DbPool {
  const url = new URL(harness.container.getConnectionUri());
  url.pathname = `/${database}`;
  if (role !== undefined) {
    url.username = role;
    url.password = PASSWORD[role];
  }
  const pool = createPool(url.href);
  opened.push(pool);
  return pool;
}

beforeAll(async () => {
  harness = await startHarness();
}, SUITE_TIMEOUT_MS);

afterAll(async () => {
  for (const pool of opened) await pool.end();
  await stopHarness(harness);
}, SUITE_TIMEOUT_MS);

const refused = (pool: DbPool, sql: string) =>
  expect(pool.query(sql), sql).rejects.toMatchObject({ code: '42501' });

// Without the right to change an adjustment, the app role still deletes an account one names:
// the foreign key takes the name off as the table's owner (O171).
async function deletesANamedAccount(app: DbPool): Promise<void> {
  const made = await app.query<{ id: string }>(
    `INSERT INTO smg.accounts (display_name, display_name_key) VALUES ('named', 'named')
     RETURNING id::text`,
  );
  const id = made.rows[0]?.id;
  await app.query(
    `INSERT INTO smg.leaderboard_adjustments (period_id, account_id, delta, reason)
     SELECT id, $1, 5, 'named' FROM smg.leaderboard_periods WHERE kind = 'all_time'`,
    [id],
  );
  await refused(app, 'UPDATE smg.leaderboard_adjustments SET account_id = NULL');
  await app.query('DELETE FROM smg.accounts WHERE id = $1', [id]);
  const left = await app.query('SELECT account_id::text FROM smg.leaderboard_adjustments');
  expect(left.rows).toEqual([{ account_id: null }]);
}

describe('the database roles (kit K90)', () => {
  it(
    'converts an older database and leaves the app role rows only',
    async () => {
      // The harness's database is migrated by the superuser: an install from before the roles.
      const database = new URL(harness.container.getConnectionUri()).pathname.slice(1);
      await harness.pool.query(kitRolesSql());
      // Idempotent, as the installer runs it again on every re-run and after a restore.
      await harness.pool.query(kitRolesSql());
      expect(await migrate(poolOn(database, 'smg_owner'))).toEqual([]);
      const app = poolOn(database, 'smg_app');
      const record = await app.query('SELECT count(*)::int AS n FROM smg.schema_migrations');
      expect((record.rows[0] as { n: number }).n).toBeGreaterThan(0);
      await app.query("UPDATE smg.website_feed SET cursor = '7'");
      await app.query(
        "INSERT INTO smg.embed_origins (origin, label, allow_auth_handoff) VALUES ('https://a.example', 'a', false)",
      );
      await app.query('DELETE FROM smg.embed_origins');
      for (const table of APP_ROLE.appendOnly) {
        await refused(app, `DELETE FROM smg.${table}`);
        await refused(app, `TRUNCATE smg.${table}`);
      }
      await refused(app, 'DELETE FROM smg.schema_migrations');
      await refused(app, 'CREATE TABLE smg.mine (id int)');
      await refused(app, 'ALTER TABLE smg.accounts ADD COLUMN mine int');
      await refused(app, 'DROP TABLE smg.accounts');
    },
    SUITE_TIMEOUT_MS,
  );

  it(
    'lets the owner build a new database from nothing, the app role ready after it',
    async () => {
      await harness.pool.query('CREATE DATABASE smg_fresh');
      const admin = poolOn('smg_fresh');
      await admin.query(kitRolesSql());
      const applied = await migrate(poolOn('smg_fresh', 'smg_owner'));
      expect(applied.length).toBeGreaterThan(0);
      const app = poolOn('smg_fresh', 'smg_app');
      // citext, made by the owner, is found by the app role too.
      await app.query("SELECT 'A'::citext = 'a'::citext");
      await refused(app, 'DELETE FROM smg.audit_log');
      await deletesANamedAccount(app);
    },
    SUITE_TIMEOUT_MS,
  );
});
