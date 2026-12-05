/**
 * @file   apps/server/src/auth/retention.ts
 * @module server/auth
 * @brief  Retention jobs: revoked and expired sessions and old webhook deliveries daily, spent
 *         handoff `jti`s hourly.
 *
 * Responsibility: run each purge once at start and then on its interval; a failure is logged
 *                 and tried again next time. Bingo's match/retention.ts without its marks purge
 *                 (there are no marks here), plus the replay cache of the handoff (Bingo 04 §3.6)
 *                 and the webhook deliveries past their retention (O171).
 * Depends on:     ./sessions, ../integration/handoff, ../integration/webhookDelivery, ../db/pool
 * Used by:        ../server
 * Spec:           Bingo 03 §3, §4, §19; docs/spec/07-integration.md §3.2
 */
import type { DbPool } from '../db/pool.js';
import { purgeReplayCache } from '../integration/handoff.js';
import { purgeOldDeliveries } from '../integration/webhookDelivery.js';
import { purgeDeadSessions } from './sessions.js';

function every(ms: number, what: string, purge: () => Promise<unknown>): () => void {
  const run = (): void => {
    purge().catch((error: unknown) => {
      console.error(`[smg] ${what} retention failed:`, error);
    });
  };
  run();
  const timer = setInterval(run, ms);
  return () => {
    clearInterval(timer);
  };
}

export function startRetention(pool: DbPool): () => void {
  const stops = [
    every(24 * 3600_000, 'session', () => purgeDeadSessions(pool)),
    // Also with the webhooks switched off: entries from before stay no longer.
    every(24 * 3600_000, 'webhook delivery', () => purgeOldDeliveries(pool)),
    // A spent `jti` is needed only until its token expires (a minute and a half at most).
    every(3600_000, 'handoff replay cache', () => purgeReplayCache(pool)),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}
