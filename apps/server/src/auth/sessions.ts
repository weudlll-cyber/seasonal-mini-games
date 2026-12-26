/**
 * @file   apps/server/src/auth/sessions.ts
 * @module server/auth
 * @brief  Session rows: create, look up by cookie token, touch, revoke (03 §3).
 *
 * Responsibility: a session id is 32 random bytes sent in the cookie; the database keeps
 *                 only its SHA-256. Each session carries a synchronizer CSRF token (03 §8).
 *                 Lookup loads the account's display name, roles and permissions (via role
 *                 assignments; a guest session gets the guest role's permissions) and
 *                 refuses revoked, expired and idle-expired sessions. Idle 7 days, absolute
 *                 30 days for players and guests (7 days in website mode, as Bingo); idle 30
 *                 minutes, absolute 8 hours for accounts with an admin role in either mode.
 *                 `endedAccountSession` tells an ended account session from no session. Dead sessions are purged by the retention job.
 * Depends on:     node:crypto, pg (types), ../db/pool
 * Used by:        ./sessionPlugin, ../http/routes/auth, ../http/routes/devSignIn, ./retention,
 *                 ../http/routes/adminAccounts, ../integration/accountChanges, ./superPromotion
 * Spec:           Bingo 03 §3, §8; Bingo 04 §3.1
 */
import { createHash, randomBytes } from 'node:crypto';

import type pg from 'pg';

import type { DbPool } from '../db/pool.js';

// Accounts with any of these roles get admin sessions: idle 30 minutes, absolute 8 hours
// (03 §3); players and guests idle 7 days, absolute 30 days.
const ADMIN_ROLES = ['super_admin', 'security_admin', 'game_admin', 'moderator'];

// The lifetimes the statements below take as parameters (03 §3); the tests assert against these.
export const ADMIN_IDLE_MIN = 30;
export const ADMIN_ABSOLUTE_H = 8;
export const PLAYER_IDLE_DAYS = 7;
export const PLAYER_ABSOLUTE_DAYS = 30;

type SessionKind = 'player' | 'admin' | 'guest';

export interface Session {
  readonly id: string;
  readonly accountId: string | null;
  readonly kind: SessionKind;
  readonly csrfToken: string;
  readonly displayName: string | null;
  // False for an account the website's handoff made (no password to change, T201).
  readonly hasPassword: boolean;
  readonly roles: readonly string[];
  readonly permissions: readonly string[];
}

// In website mode a player or guest session lives at most 7 days from its start (the
// website sign-in), the same as Bingo's (owner, 2026-11-09; DECISIONS T280).
export const WEBSITE_SESSION_DAYS = 7;

function tokenHash(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

export interface NewSession {
  readonly token: string;
  readonly csrfToken: string;
  // From now to the session's absolute end: the cookie's lifetime.
  readonly absoluteDays: number;
}

// playerDays: a player or guest session's absolute lifetime (WEBSITE_SESSION_DAYS in website
// mode); admin sessions keep 8 hours either way.
export async function createSession(
  pool: DbPool,
  accountId: string | null,
  userAgent: string | null,
  playerDays = PLAYER_ABSOLUTE_DAYS,
): Promise<NewSession> {
  const token = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  const made = await pool.query<{ lifetime_s: number }>(
    `INSERT INTO smg.sessions (account_id, token_hash, csrf_token, kind, expires_at, idle_expires_at, user_agent)
     SELECT $1, $2, $3, k.kind,
       now() + CASE k.kind WHEN 'admin' THEN make_interval(hours => $7) ELSE make_interval(days => $6) END,
       now() + CASE k.kind WHEN 'admin' THEN make_interval(mins => $8) ELSE make_interval(days => $9) END, $4
     FROM (SELECT CASE
       WHEN $1::uuid IS NULL THEN 'guest'
       WHEN EXISTS (SELECT 1 FROM smg.role_assignments ra
                     WHERE ra.account_id = $1::uuid AND ra.role_id = ANY($5)) THEN 'admin'
       ELSE 'player' END AS kind) k
     RETURNING extract(epoch FROM expires_at - now())::float8 AS lifetime_s`,
    [
      accountId,
      tokenHash(token),
      csrfToken,
      userAgent,
      ADMIN_ROLES,
      playerDays,
      ADMIN_ABSOLUTE_H,
      ADMIN_IDLE_MIN,
      PLAYER_IDLE_DAYS,
    ],
  );
  const lifetimeS = made.rows[0]?.lifetime_s;
  if (lifetimeS === undefined) throw new Error('no session was made');
  return { token, csrfToken, absoluteDays: lifetimeS / 86_400 };
}

interface SessionRow {
  id: string;
  account_id: string | null;
  kind: SessionKind;
  csrf_token: string;
  display_name: string | null;
  has_password: boolean | null;
  roles: string[] | null;
  permissions: string[] | null;
}

// Loads a live session and slides its idle expiry. Unknown or dead tokens give null.
export async function findSession(pool: DbPool, token: string): Promise<Session | null> {
  const result = await pool.query<SessionRow>(
    `UPDATE smg.sessions s SET last_seen_at = now(),
       idle_expires_at = now() + CASE s.kind WHEN 'admin' THEN make_interval(mins => $2)
                                              ELSE make_interval(days => $3) END
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL
         AND s.expires_at > now() AND s.idle_expires_at > now()
     RETURNING s.id, s.account_id, s.kind, s.csrf_token,
       (SELECT a.display_name FROM smg.accounts a WHERE a.id = s.account_id AND a.status = 'active') AS display_name,
       (SELECT a.password_hash IS NOT NULL FROM smg.accounts a WHERE a.id = s.account_id) AS has_password,
       (SELECT array_agg(ra.role_id ORDER BY ra.role_id) FROM smg.role_assignments ra
          WHERE ra.account_id = s.account_id) AS roles,
       (SELECT array_agg(DISTINCT rp.permission) FROM smg.role_permissions rp
          WHERE rp.role_id = 'guest' AND s.account_id IS NULL
             OR rp.role_id IN (SELECT ra.role_id FROM smg.role_assignments ra WHERE ra.account_id = s.account_id)
       ) AS permissions`,
    [tokenHash(token), ADMIN_IDLE_MIN, PLAYER_IDLE_DAYS],
  );
  const row = result.rows[0];
  if (row === undefined) return null;
  // A suspended or deleted account has no display name here: treat it as signed out.
  if (row.account_id !== null && row.display_name === null) return null;
  return {
    id: row.id,
    accountId: row.account_id,
    kind: row.kind,
    csrfToken: row.csrf_token,
    displayName: row.display_name,
    hasPassword: row.has_password === true,
    roles: row.roles ?? [],
    permissions: row.permissions ?? [],
  };
}

// After findSession found nothing: whether the token names a session of an active account
// that has ended (expired, idle or revoked). In website mode the client then signs in again
// through the website (DECISIONS T282); a guest's, a suspended or a deleted account's: false.
export async function endedAccountSession(pool: DbPool, token: string): Promise<boolean> {
  const r = await pool.query(
    `SELECT 1 FROM smg.sessions s JOIN smg.accounts a ON a.id = s.account_id
      WHERE s.token_hash = $1 AND a.status = 'active'`,
    [tokenHash(token)],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function revokeSession(pool: DbPool, sessionId: string): Promise<void> {
  await pool.query('UPDATE smg.sessions SET revoked_at = now() WHERE id = $1', [sessionId]);
}

// Every session of an account except one (a password change keeps only the current one).
export async function revokeOtherSessions(
  pool: DbPool,
  accountId: string,
  keepSessionId: string,
): Promise<string[]> {
  const r = await pool.query<{ id: string }>(
    `UPDATE smg.sessions SET revoked_at = now()
     WHERE account_id = $1 AND id <> $2 AND revoked_at IS NULL RETURNING id`,
    [accountId, keepSessionId],
  );
  return r.rows.map((row) => row.id);
}

// Every live session of an account ends (the website locked it, changed its rights or
// deleted it, O66); their ids, so their sockets close.
export async function revokeAccountSessions(
  db: DbPool | pg.PoolClient,
  accountId: string,
): Promise<string[]> {
  const r = await db.query<{ id: string }>(
    `UPDATE smg.sessions SET revoked_at = now()
     WHERE account_id = $1 AND revoked_at IS NULL RETURNING id`,
    [accountId],
  );
  return r.rows.map((row) => row.id);
}

// The ids of an account's sessions (their sockets close when the account is deleted).
export async function accountSessionIds(pool: DbPool, accountId: string): Promise<string[]> {
  const r = await pool.query<{ id: string }>('SELECT id FROM smg.sessions WHERE account_id = $1', [
    accountId,
  ]);
  return r.rows.map((row) => row.id);
}

// Revoked and expired sessions are deleted by the daily retention job (audit S3).
export async function purgeDeadSessions(pool: DbPool): Promise<number> {
  const result = await pool.query(
    'DELETE FROM smg.sessions WHERE revoked_at IS NOT NULL OR expires_at < now() OR idle_expires_at < now()',
  );
  return result.rowCount ?? 0;
}
