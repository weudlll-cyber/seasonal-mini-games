/**
 * @file   apps/web/src/shell/DemoMatch.tsx
 * @module web/shell
 * @brief  Development and the local preview only: the button that starts the chosen game's demo match (kit K171).
 *
 * Responsibility: one press opens the demo match of the game chosen in the Quick Test form, with
 *                 the hard cases the server forces (apps/server ../dev/demoMatch), and goes to its
 *                 waiting area, where the player is the host; the play script presses the same
 *                 button (e2e/play.spec.ts). Says so where the start is refused.
 * Depends on:     react, @smg/contracts (QuickTestStartedView), ./http, ./router,
 *                 ../components/fields
 * Used by:        ./QuickTest (also `startQuickTest`, the one call of POST /dev/quicktest)
 * Spec:           docs/spec/09-testing-strategy.md §4; kit HANDBOOK "The played match"
 */
import type { QuickTestStartedView } from '@smg/contracts';
import { useState, type ReactElement } from 'react';

import { ActionMessage } from '@seasonal/kit/react';

import { api } from './http.js';
import { navigate } from './router.js';

// POST /dev/quicktest, for the form and the demo button. Seating up to 29 bots takes longer than
// the kit's 10 s default for a call.
export const startQuickTest = (body: unknown): Promise<QuickTestStartedView> =>
  api<QuickTestStartedView>('/dev/quicktest', { method: 'POST', body, timeoutMs: 60000 });

export function DemoMatchButton(p: { readonly gameId: string }): ReactElement {
  const [problem, setProblem] = useState<string | null>(null);
  const start = (): void => {
    startQuickTest({ gameId: p.gameId, demo: true })
      .then((started) => {
        navigate({ name: 'match', code: started.matchCode });
      })
      .catch(() => {
        setProblem('The demo match could not start. Are you signed in?');
      });
  };
  return (
    <>
      <button type="button" className="sk-btn" onClick={start} data-testid="start-demo">
        Start the demo match
      </button>
      <p className="smg-muted">
        The game chosen above with 29 bots and the hard cases: long names, the hardest size, rounds
        that end by themselves. Start the round from the host menu.
      </p>
      {problem === null ? null : <ActionMessage tone="error">{problem}</ActionMessage>}
    </>
  );
}
