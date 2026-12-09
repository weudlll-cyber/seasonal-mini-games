/**
 * @file   apps/server/src/auth/accountExport.test.ts
 * @module server/auth
 * @brief  The shape of an account's export, without a database.
 *
 * Responsibility: with a pool that finds the account and nothing else, the export names every
 *                 section of the contract, writes times as ISO strings and carries no secret
 *                 column (the password hash is never selected); an unknown account gives null.
 * Depends on:     vitest, ./accountExport
 * Spec:           docs/PRIVACY-DATA.md
 */
import { describe, expect, it } from 'vitest';

import type { DbPool } from '../db/pool.js';
import { accountExport } from './accountExport.js';

const NOW = new Date('2026-12-02T01:00:00.000Z');
const CREATED = new Date('2026-11-01T10:00:00.000Z');

// A pool that answers the account's row and its roles, and no rows for any other table; it
// keeps every statement it was asked, to see which columns were read.
function fakePool(found: boolean) {
  const statements: string[] = [];
  const pool = {
    query: (sql: string) => {
      statements.push(sql);
      if (sql.includes('FROM smg.accounts') && found) {
        return Promise.resolve({
          rows: [
            {
              id: 'a1',
              email: null,
              email_verified_at: null,
              display_name: 'Someone',
              status: 'active',
              created_at: CREATED,
              updated_at: CREATED,
              last_login_at: null,
              steps: [],
              figure: null,
            },
          ],
        });
      }
      if (sql.includes('role_assignments'))
        return Promise.resolve({ rows: [{ role_id: 'player' }] });
      return Promise.resolve({ rows: [] });
    },
  };
  return { pool: pool as unknown as DbPool, statements };
}

describe('accountExport', () => {
  it('names every section of the contract, with times as ISO strings', async () => {
    const { pool } = fakePool(true);
    const data = await accountExport(pool, 'a1', NOW);
    expect(Object.keys(data ?? {}).sort()).toEqual(
      [
        'abuseSignals',
        'account',
        'boardAdjustments',
        'chatMessages',
        'chatReports',
        'chatSanctions',
        'exportedAt',
        'gamePreferences',
        'leagueAwards',
        'leagueEntries',
        'linkedIdentities',
        'matches',
        'results',
        'roundEvents',
        'sessions',
        'standings',
      ].sort(),
    );
    expect(data?.exportedAt).toBe('2026-12-02T01:00:00.000Z');
    expect(data?.account).toEqual({
      id: 'a1',
      email: null,
      emailVerifiedAt: null,
      displayName: 'Someone',
      status: 'active',
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
      lastLoginAt: null,
      steps: [],
      figure: null,
      roles: ['player'],
    });
  });

  it('never reads a secret column', async () => {
    const { pool, statements } = fakePool(true);
    await accountExport(pool, 'a1', NOW);
    const all = statements.join('\n');
    expect(all).not.toMatch(/password_hash|token_hash|csrf_token|totp|recovery_codes|seed_enc/);
  });

  it('gives null for an account that does not exist', async () => {
    const { pool } = fakePool(false);
    expect(await accountExport(pool, 'missing', NOW)).toBeNull();
  });
});
