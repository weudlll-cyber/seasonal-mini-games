/**
 * @file   apps/server/src/auth/accountExport.ts
 * @module server/auth
 * @brief  A person's own data as one JSON document (GET /me/export).
 *
 * Responsibility: the account row, its roles, sessions (without the token hash and CSRF token),
 *                 linked website or host identities, saved game preferences, abuse signals, chat
 *                 reports and sanctions, and (./accountExportPlay) its matches, results, moves,
 *                 boards and chat. The shape is the contract's `AccountExportView`; what it
 *                 holds is what docs/PRIVACY-DATA.md lists for a person. The password hash, the
 *                 two-factor secret and the recovery codes stay out: they are secrets, not the
 *                 person's history. Null when the account does not exist.
 * Depends on:     @smg/contracts (AccountExportView), ../db/pool, ./accountExportPlay
 * Used by:        ../http/routes/accountExport
 * Spec:           docs/PRIVACY-DATA.md; docs/PROD-READINESS.md; Bingo 03 §19 (read, not copied)
 */
import type { AccountExportView } from '@smg/contracts';

import type { DbPool } from '../db/pool.js';
import {
  chatMessagesOf,
  eventsOf,
  leagueOf,
  matchesOf,
  resultsOf,
  standingsOf,
} from './accountExportPlay.js';

type Part<K extends keyof AccountExportView> = AccountExportView[K];

const iso = (d: Date | null): string | null => d?.toISOString() ?? null;

interface AccountRow {
  id: string;
  email: string | null;
  email_verified_at: Date | null;
  display_name: string;
  status: string;
  created_at: Date;
  updated_at: Date;
  last_login_at: Date | null;
  steps: unknown;
  figure: string | null;
}

async function accountOf(pool: DbPool, id: string): Promise<Part<'account'> | null> {
  const found = await pool.query<AccountRow>(
    `SELECT id, email, email_verified_at, display_name, status, created_at, updated_at,
            last_login_at, steps, figure
       FROM smg.accounts WHERE id = $1`,
    [id],
  );
  const a = found.rows[0];
  if (a === undefined) return null;
  const roles = await pool.query<{ role_id: string }>(
    'SELECT role_id FROM smg.role_assignments WHERE account_id = $1 ORDER BY role_id',
    [id],
  );
  return {
    id: a.id,
    email: a.email,
    emailVerifiedAt: iso(a.email_verified_at),
    displayName: a.display_name,
    status: a.status,
    createdAt: a.created_at.toISOString(),
    updatedAt: a.updated_at.toISOString(),
    lastLoginAt: iso(a.last_login_at),
    steps: Array.isArray(a.steps) ? (a.steps as unknown[]) : [],
    figure: a.figure,
    roles: roles.rows.map((r) => r.role_id),
  };
}

async function sessionsOf(pool: DbPool, id: string): Promise<Part<'sessions'>> {
  const r = await pool.query<{
    kind: string;
    created_at: Date;
    last_seen_at: Date;
    expires_at: Date;
    revoked_at: Date | null;
    user_agent: string | null;
  }>(
    `SELECT kind, created_at, last_seen_at, expires_at, revoked_at, user_agent
       FROM smg.sessions WHERE account_id = $1 ORDER BY created_at`,
    [id],
  );
  return r.rows.map((x) => ({
    kind: x.kind,
    createdAt: x.created_at.toISOString(),
    lastSeenAt: x.last_seen_at.toISOString(),
    expiresAt: x.expires_at.toISOString(),
    revokedAt: iso(x.revoked_at),
    userAgent: x.user_agent,
  }));
}

async function identitiesOf(pool: DbPool, id: string): Promise<Part<'linkedIdentities'>> {
  const r = await pool.query<{
    provider: string;
    subject: string;
    last_claims: unknown;
    linked_at: Date;
  }>(
    `SELECT p.name AS provider, i.subject, i.last_claims, i.linked_at
       FROM smg.external_identities i JOIN smg.identity_providers p ON p.id = i.provider_id
      WHERE i.account_id = $1 ORDER BY i.linked_at`,
    [id],
  );
  return r.rows.map((x) => ({
    provider: x.provider,
    subject: x.subject,
    claims: x.last_claims,
    linkedAt: x.linked_at.toISOString(),
  }));
}

async function preferencesOf(pool: DbPool, id: string): Promise<Part<'gamePreferences'>> {
  const r = await pool.query<{ game_id: string; prefs: unknown; updated_at: Date }>(
    'SELECT game_id, prefs, updated_at FROM smg.account_game_prefs WHERE account_id = $1 ORDER BY game_id',
    [id],
  );
  return r.rows.map((x) => ({
    gameId: x.game_id,
    prefs: x.prefs,
    updatedAt: x.updated_at.toISOString(),
  }));
}

async function abuseOf(pool: DbPool, id: string): Promise<Part<'abuseSignals'>> {
  const r = await pool.query<{ kind: string; detail: string; weight: number; at: Date }>(
    'SELECT kind, detail, weight, at FROM smg.abuse_signals WHERE account_id = $1 ORDER BY at, id',
    [id],
  );
  return r.rows.map((x) => ({
    kind: x.kind,
    detail: x.detail,
    weight: x.weight,
    at: x.at.toISOString(),
  }));
}

// The reports the account filed and the mutes and bans it received.
async function moderationOf(
  pool: DbPool,
  id: string,
): Promise<Pick<AccountExportView, 'chatReports' | 'chatSanctions'>> {
  const reports = await pool.query<{ reason: string; status: string; created_at: Date }>(
    'SELECT reason, status, created_at FROM smg.chat_reports WHERE reporter_id = $1 ORDER BY created_at, id',
    [id],
  );
  const sanctions = await pool.query<{
    kind: string;
    scope: string;
    reason: string;
    created_at: Date;
    expires_at: Date | null;
    lifted_at: Date | null;
  }>(
    `SELECT kind, scope, reason, created_at, expires_at, lifted_at
       FROM smg.chat_sanctions WHERE account_id = $1 ORDER BY created_at, id`,
    [id],
  );
  return {
    chatReports: reports.rows.map((x) => ({
      reason: x.reason,
      status: x.status,
      createdAt: x.created_at.toISOString(),
    })),
    chatSanctions: sanctions.rows.map((x) => ({
      kind: x.kind,
      scope: x.scope,
      reason: x.reason,
      createdAt: x.created_at.toISOString(),
      expiresAt: iso(x.expires_at),
      liftedAt: iso(x.lifted_at),
    })),
  };
}

export async function accountExport(
  pool: DbPool,
  accountId: string,
  now: Date,
): Promise<AccountExportView | null> {
  const account = await accountOf(pool, accountId);
  if (account === null) return null;
  return {
    exportedAt: now.toISOString(),
    account,
    sessions: await sessionsOf(pool, accountId),
    linkedIdentities: await identitiesOf(pool, accountId),
    gamePreferences: await preferencesOf(pool, accountId),
    matches: await matchesOf(pool, accountId),
    results: await resultsOf(pool, accountId),
    standings: await standingsOf(pool, accountId),
    roundEvents: await eventsOf(pool, accountId),
    ...(await leagueOf(pool, accountId)),
    abuseSignals: await abuseOf(pool, accountId),
    chatMessages: await chatMessagesOf(pool, accountId),
    ...(await moderationOf(pool, accountId)),
  };
}
