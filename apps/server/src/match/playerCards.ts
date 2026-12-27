/**
 * @file   apps/server/src/match/playerCards.ts
 * @module server/match
 * @brief  What the views show beside a player key: name, figure and Discord steps, in one read.
 *
 * Responsibility: for a list of player keys (an account id, or a bot's `bot-NN`), one query on
 *                 smg.accounts returns each account's display name, figure and steps. Name: the
 *                 account's display name, else the key (a bot's key is its name). Figure: the
 *                 one stored at the member's last website sign-in (smg.accounts.figure: the
 *                 website's code, else the random figure of the website user id,
 *                 ../auth/websiteAccounts), else the kit's random figure of that key (an account
 *                 without the website, as in local dev mode: its own id; a bot: its own key), so
 *                 a player's figure never changes and every view draws the same one (kit K153,
 *                 O212 K2). Steps: those the website sent at the last sign-in (checked then, at
 *                 most three, O66), only for the keys that have any, so a standalone install
 *                 sends none. Everything is computed here, so no account id leaves the server
 *                 (DECISIONS T104: the views name players by their number in the match).
 *                 `withFigure` and `withSteps` add the optional field of a view row.
 * Depends on:     @seasonal/kit (figureCode, randomFigure), @smg/contracts (types), ../db/pool,
 *                 ./playerKey
 * Used by:        ./matches (displayNames), ../http/routes/matchDetails, ../http/routes/rounds,
 *                 ../league/boards, ../league/profiles
 * Spec:           docs/spec/07-integration.md §7; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { figureCode, randomFigure } from '@seasonal/kit';
import type { PlayerStepView } from '@smg/contracts';

import type { DbPool } from '../db/pool.js';
import { accountKeys } from './playerKey.js';

export type NamesByKey = Record<string, string>;
export type FiguresByKey = Readonly<Record<string, string>>;
export type StepsByKey = Readonly<Record<string, readonly PlayerStepView[]>>;

export interface PlayerCards {
  readonly names: NamesByKey;
  readonly figures: FiguresByKey;
  readonly steps: StepsByKey;
}

interface AccountRow {
  readonly id: string;
  readonly display_name: string;
  readonly figure: string | null;
  readonly steps: PlayerStepView[];
}

// The cards of the keys: a name and a figure for each, steps for those that have some.
export async function playerCards(pool: DbPool, keys: readonly string[]): Promise<PlayerCards> {
  const accounts = accountKeys(keys);
  const rows =
    accounts.length === 0
      ? []
      : (
          await pool.query<AccountRow>(
            `SELECT id::text, display_name, figure, steps FROM smg.accounts
             WHERE id::text = ANY($1)`,
            [accounts],
          )
        ).rows;
  const names: Record<string, string> = Object.fromEntries(keys.map((k) => [k, k]));
  const chosen = new Map<string, string>();
  const steps: Record<string, readonly PlayerStepView[]> = {};
  for (const row of rows) {
    names[row.id] = row.display_name;
    if (row.figure !== null) chosen.set(row.id, row.figure);
    if (row.steps.length > 0) steps[row.id] = row.steps;
  }
  const figures = Object.fromEntries(
    [...new Set(keys)].map((k) => [k, chosen.get(k) ?? figureCode(randomFigure(k))]),
  );
  return { names, figures, steps };
}

// `{ figure }` for a row whose key has one, else nothing (the field is optional in the contract).
export function withFigure(figure: string | undefined): { figure?: string } {
  return figure === undefined ? {} : { figure };
}

// `{ steps }` for a row with steps, else nothing (the field is optional in the contract).
export function withSteps(steps: readonly PlayerStepView[] | undefined): {
  steps?: readonly PlayerStepView[];
} {
  return steps === undefined || steps.length === 0 ? {} : { steps };
}
