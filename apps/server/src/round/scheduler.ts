/**
 * @file   apps/server/src/round/scheduler.ts
 * @module server/round
 * @brief  Timed commands as rows in scheduled_actions: a round's open and time-up, a series' next step.
 *
 * Responsibility: the loop polls every `pollMs`, claims due rows with FOR UPDATE SKIP
 *                 LOCKED and a 30-second lease (safe with several instances), runs each
 *                 through its round in the order the rows were written (for one round its due
 *                 order: the countdown's batch writes `round_open` before `round_time_up`; the
 *                 rounds themselves side by side, so a slow round end holds no other round's
 *                 action), and marks it done; a failing action is
 *                 retried up to five times with a growing delay; one that cannot run yet
 *                 (`NotYet`, a series' next round while the server is full) comes again every
 *                 2 s without counting, until it runs (O139). Rows are written by the
 *                 batch that starts a countdown (./pgRoundStore), so a restarted server
 *                 continues every round. The round itself catches up with time, so a late
 *                 firing changes nothing (DECISIONS T32). A `match_autostart` row (a series'
 *                 next round or close, 04 §4.8 rule 7) goes to its handler, which claims it
 *                 once. Adapted from Bingo's pgScheduler.ts.
 * Depends on:     node:crypto, ../db/pool, ./rounds
 * Used by:        ../main, test/*
 * Spec:           docs/spec/04-software-architecture.md §5.5; docs/spec/06-data-model-api-realtime.md §2.5
 */
import { randomUUID } from 'node:crypto';

import type { DbPool } from '../db/pool.js';
import type { Rounds } from './rounds.js';

// A claimed row is leased this long; a row at most this many are claimed per poll.
const LEASE_S = 30;
const CLAIM_LIMIT = 50;
// A failing action runs again after (attempts so far) times this many seconds, up to MAX_ATTEMPTS.
const RETRY_STEP_S = 1;
const MAX_ATTEMPTS = 5;

// An action that could not run yet and is to run again later without counting as a failure:
// a series' next round refused while the server runs as many rounds as it can (O139).
export class NotYet extends Error {}
const NOT_YET_S = 2;

interface ActionRow {
  id: string;
  round_id: string;
  kind: string; // 'round_open', 'round_time_up', 'match_autostart'; a stale 'special' may remain
  attempts: number;
}

export class RoundScheduler {
  private readonly owner = `smg-${randomUUID()}`;
  private timer: NodeJS.Timeout | null = null;
  private running: Promise<void> | null = null;

  constructor(
    private readonly pool: DbPool,
    private readonly rounds: Rounds,
    private readonly pollMs: number,
    // A series' next round or close (04 §4.8 rule 7, ../match/series), by the action's id.
    private readonly autostart: (actionId: string) => Promise<void>,
  ) {}

  start(): void {
    const tick = (): void => {
      this.running = this.runDue()
        .catch((error: unknown) => {
          console.error('[smg] scheduler tick failed:', error);
        })
        .finally(() => {
          if (this.timer !== null) this.timer = setTimeout(tick, this.pollMs);
        });
    };
    this.timer = setTimeout(tick, this.pollMs);
  }

  async stop(): Promise<void> {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    await this.running;
  }

  private async runDue(): Promise<void> {
    const claimed = await this.pool.query<ActionRow>(
      `UPDATE smg.scheduled_actions SET lease_owner = $1, lease_until = now() + make_interval(secs => $2)
       WHERE id IN (
         SELECT id FROM smg.scheduled_actions
         WHERE done_at IS NULL AND due_at <= now() AND (lease_until IS NULL OR lease_until < now())
         ORDER BY due_at, id LIMIT $3 FOR UPDATE SKIP LOCKED)
       RETURNING id::text, round_id::text, kind, attempts`,
      [this.owner, LEASE_S, CLAIM_LIMIT],
    );
    // The due order only decides which rows are claimed; the rows of one round run in the order
    // they were written, and the rounds side by side: one round's slow commit (a round end writes
    // its results and standings) holds back its own rows and no other round's, nor a series' next
    // round.
    const rows = [...claimed.rows].sort((a, b) => Number(a.id) - Number(b.id));
    const byRound = new Map<string, ActionRow[]>();
    for (const row of rows) byRound.set(row.round_id, [...(byRound.get(row.round_id) ?? []), row]);
    await Promise.all(
      [...byRound.values()].map(async (group) => {
        for (const row of group) await this.runOne(row);
      }),
    );
  }

  private async runOne(row: ActionRow): Promise<void> {
    try {
      if (row.kind === 'match_autostart') {
        await this.autostart(row.id);
      } else if (row.kind === 'round_open' || row.kind === 'round_time_up') {
        const round = await this.rounds.get(row.round_id);
        await round?.run({ type: row.kind === 'round_open' ? 'open' : 'timeUp' });
      }
      // Any other kind (a stale row of the old 'special' kind, still allowed by the table's
      // CHECK) runs nothing and is marked done.
      await this.pool.query('UPDATE smg.scheduled_actions SET done_at = now() WHERE id = $1', [
        row.id,
      ]);
    } catch (error) {
      if (error instanceof NotYet) {
        await this.pool.query(
          `UPDATE smg.scheduled_actions SET lease_until = NULL, done_at = NULL,
             due_at = now() + make_interval(secs => $2) WHERE id = $1`,
          [row.id, NOT_YET_S],
        );
        return;
      }
      const attempts = row.attempts + 1;
      console.error(
        `[smg] action ${row.kind} for ${row.round_id} failed (${String(attempts)}):`,
        error,
      );
      await this.pool.query(
        `UPDATE smg.scheduled_actions SET attempts = $2, lease_until = NULL,
           due_at = now() + make_interval(secs => $4),
           done_at = CASE WHEN $2 >= $3 THEN now() END
         WHERE id = $1`,
        [row.id, attempts, MAX_ATTEMPTS, attempts * RETRY_STEP_S],
      );
    }
  }
}
