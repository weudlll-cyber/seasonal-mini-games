/**
 * @file   apps/server/src/round/roundSql.ts
 * @module server/round
 * @brief  The two round rules several queries share, written once: which rounds are running, and
 *         which results count.
 *
 * Responsibility: `RUNNING_STATUSES` (a round that is created, counting down or open), the same
 *                 list as SQL (`RUNNING_SQL`) and as a test (`isRunning`); and `RESULT_COUNTED`,
 *                 the condition on a `smg.round_results` row aliased `rr` that staff have not
 *                 removed it (smg.round_result_removals, 06 §3.2), for every query that adds up
 *                 results (standings, league awards). Constants only: nothing here takes input.
 * Depends on:     (nothing)
 * Used by:        ./pgResults, ./pgRoundStore, ../league/awards, ../match/play,
 *                 ../admin/liveRounds
 * Spec:           docs/spec/06-data-model-api-realtime.md §2.3, §3.2
 */
const RUNNING_STATUSES: ReadonlySet<string> = new Set(['created', 'countdown', 'open']);

// For `WHERE r.status IN ...`, built from the set so the two never differ.
export const RUNNING_SQL = `(${[...RUNNING_STATUSES].map((s) => `'${s}'`).join(', ')})`;

export const isRunning = (status: string): boolean => RUNNING_STATUSES.has(status);

// For a query on `smg.round_results rr`: the row has not been removed by staff.
export const RESULT_COUNTED = `NOT EXISTS (SELECT 1 FROM smg.round_result_removals x
       WHERE x.round_id = rr.round_id AND x.player_key = rr.player_key)`;
