/**
 * @file   apps/server/src/match/nextSettings.ts
 * @module server/match
 * @brief  The host's saved settings for the next round of a series.
 *
 * Responsibility: the shape of `matches.next_settings` and its write, so the play service, the
 *                 series routes and the series runner share it without importing each other
 *                 (04 §4.8 rule 7).
 * Depends on:     @smg/game-sdk (Season), ../db/pool (types)
 * Used by:        ./play, ./series, ../http/routes/series
 * Spec:           docs/spec/04-software-architecture.md §4.8 rule 7
 */
import type { Season } from '@smg/game-sdk';

import type { DbPool } from '../db/pool.js';

export interface NextSettings {
  readonly choices: Readonly<Record<string, unknown>>;
  readonly season: Season | null;
}

// The host's settings for the next round of a series (matches.next_settings).
export async function rememberNext(
  pool: DbPool,
  matchId: string,
  next: NextSettings,
): Promise<void> {
  await pool.query('UPDATE smg.matches SET next_settings = $2 WHERE id = $1', [matchId, next]);
}
