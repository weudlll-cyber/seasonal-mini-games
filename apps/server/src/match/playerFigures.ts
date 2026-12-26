/**
 * @file   apps/server/src/match/playerFigures.ts
 * @module server/match
 * @brief  Every player's figure code, for the views that show players (kit K153, O212 K2).
 *
 * Responsibility: for each player key (an account id or a bot's `bot-NN`) the code of the figure
 *                 to draw: the one stored at the member's last website sign-in
 *                 (smg.accounts.figure: the website's code, else the random figure of the website
 *                 user id, ../auth/websiteAccounts), else the kit's random figure of that key (an
 *                 account without the website, as in local dev mode: its own id; a bot: its own
 *                 key), so a player's figure never changes and every view draws
 *                 the same one. The code is computed here, so no account id leaves the server
 *                 (DECISIONS T104: the views name players by their number in the match).
 * Depends on:     @seasonal/kit (figureCode, randomFigure), ../db/pool, ./playerKey
 * Used by:        ../http/routes/matchDetails, ../http/routes/rounds, ../league/boards
 * Spec:           docs/spec/07-integration.md §7; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { figureCode, randomFigure } from '@seasonal/kit';

import type { DbPool } from '../db/pool.js';
import { accountKeys } from './playerKey.js';

export type FiguresByKey = Readonly<Record<string, string>>;

// A figure code for every key: the member's chosen one, else the key's random figure.
export async function playerFigures(pool: DbPool, keys: readonly string[]): Promise<FiguresByKey> {
  const accounts = accountKeys(keys);
  const chosen = new Map<string, string>();
  if (accounts.length > 0) {
    const r = await pool.query<{ id: string; figure: string }>(
      `SELECT id::text, figure FROM smg.accounts WHERE id::text = ANY($1) AND figure IS NOT NULL`,
      [accounts],
    );
    for (const row of r.rows) chosen.set(row.id, row.figure);
  }
  return Object.fromEntries(
    [...new Set(keys)].map((k) => [k, chosen.get(k) ?? figureCode(randomFigure(k))]),
  );
}

// `{ figure }` for a row whose key has one, else nothing (the field is optional in the contract).
export function withFigure(figure: string | undefined): { figure?: string } {
  return figure === undefined ? {} : { figure };
}
