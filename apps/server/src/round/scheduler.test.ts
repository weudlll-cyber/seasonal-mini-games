/**
 * @file   apps/server/src/round/scheduler.test.ts
 * @module server/round
 * @brief  The scheduler runs the kinds it knows and skips any other.
 *
 * Responsibility: a stale row of the old 'special' kind (still allowed by the table's CHECK)
 *                 runs no round command and is marked done; round_open and round_time_up
 *                 run `open` and `timeUp`; the rows of different rounds run side by side.
 * Depends on:     vitest, ./scheduler
 * Spec:           docs/spec/04-software-architecture.md §5.5
 */
import { describe, expect, it, vi } from 'vitest';

import type { DbPool } from '../db/pool.js';
import type { Rounds } from './rounds.js';
import { RoundScheduler } from './scheduler.js';

function schedulerFor(rows: { id: string; round_id: string; kind: string; attempts: number }[]) {
  const run = vi.fn(() => Promise.resolve());
  const get = vi.fn(() => Promise.resolve({ run }));
  const query = vi.fn((sql: string) =>
    Promise.resolve(sql.includes('RETURNING') ? { rows } : { rows: [] }),
  );
  const scheduler = new RoundScheduler(
    { query } as unknown as DbPool,
    { get } as unknown as Rounds,
    1000,
    () => Promise.resolve(),
  );
  return { scheduler, run, get, query };
}

async function runDue(scheduler: RoundScheduler): Promise<void> {
  await (scheduler as unknown as { runDue(): Promise<void> }).runDue();
}

describe('RoundScheduler kinds', () => {
  it('skips an unknown kind, runs no round command and marks the row done', async () => {
    const { scheduler, run, get, query } = schedulerFor([
      { id: '1', round_id: '9', kind: 'special', attempts: 0 },
    ]);
    await runDue(scheduler);
    expect(get).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
    expect(query.mock.calls.some(([sql]) => sql.includes('SET done_at = now()'))).toBe(true);
  });

  it('runs round_open as open and round_time_up as timeUp', async () => {
    const { scheduler, run } = schedulerFor([
      { id: '1', round_id: '9', kind: 'round_open', attempts: 0 },
      { id: '2', round_id: '9', kind: 'round_time_up', attempts: 0 },
    ]);
    await runDue(scheduler);
    expect(run.mock.calls).toEqual([[{ type: 'open' }], [{ type: 'timeUp' }]]);
  });

  it('does not hold a round’s action, nor a series’ next round, behind another round’s slow commit', async () => {
    const rows = [
      { id: '1', round_id: '9', kind: 'round_time_up', attempts: 0 },
      { id: '2', round_id: '8', kind: 'match_autostart', attempts: 0 },
    ];
    const gate: { open: () => void } = { open: () => undefined };
    const query = vi.fn((sql: string) =>
      Promise.resolve(sql.includes('RETURNING') ? { rows } : { rows: [] }),
    );
    const started: string[] = [];
    const rounds = {
      get: () =>
        Promise.resolve({
          run: () => {
            started.push('timeUp');
            return new Promise<void>((resolve) => (gate.open = resolve));
          },
        }),
    };
    const scheduler = new RoundScheduler(
      { query } as unknown as DbPool,
      rounds as unknown as Rounds,
      1000,
      () => {
        started.push('autostart');
        return Promise.resolve();
      },
    );
    const done = runDue(scheduler);
    await vi.waitFor(() => {
      expect([...started].sort()).toEqual(['autostart', 'timeUp']);
    });
    gate.open();
    await done;
  });
});
