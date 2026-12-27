/**
 * @file   apps/web/src/live/retry.ts
 * @module web/live
 * @brief  Trying a refused load or watch again a second later (T185).
 *
 * Responsibility: say whether a failed request is worth trying again — the session's API
 *                 budget spent (429, 05 §5 / Bingo 03 §13), a server error, no answer at all —
 *                 or final (404, 403, …); and keep one pending retry (a ./useTimerSlot), `RETRY_MS`
 *                 later, cancelled when the caller says so or the component goes. The per-session
 *                 budget refills two requests a second and the socket's intents ten, so one
 *                 try a second gets through once the burst that spent it is over. The loads'
 *                 own time limit, `LIVE_LOAD_TIMEOUT_MS` (longer than the kit's 10 s).
 * Depends on:     react, ../shell/http (ApiError), ./useTimerSlot
 * Used by:        ./useMatch, ./useRound
 * Spec:           docs/spec/05-security-threat-model.md §5; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { useCallback } from 'react';

import { ApiError } from '../shell/http.js';
import { useTimerSlot } from './useTimerSlot.js';

const RETRY_MS = 1_000;

// The time limit of the match's and the round's load (C4: a call's own limit, with its reason).
// Every page loads both at once when a round ends; with many pages and bots a busy server answers
// them one after another, past the kit's 10 s. A load cut off at 10 s and tried again a second
// later leaves the server still working on the first one, so the queue never empties and no page
// gets the result (measured: 15 pages, 29 bots, none within 120 s). A load is let finish instead.
export const LIVE_LOAD_TIMEOUT_MS = 30_000;

// A refusal that passes (rate limit, server trouble, the network) rather than a final answer.
// No answer at all is the kit's status 0 (`NO_ANSWER`): a lost connection or a call past the
// kit's time limit, which a busy server's round end can reach; never final.
export function retryable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return error.status === 0 || error.status === 429 || error.status >= 500;
}

interface Retry {
  // Runs `again` after RETRY_MS, unless a retry is already pending.
  readonly later: (again: () => void) => void;
  readonly cancel: () => void;
}

export function useRetry(): Retry {
  const { keep, cancel } = useTimerSlot();
  const later = useCallback(
    (again: () => void) => {
      keep(RETRY_MS, again);
    },
    [keep],
  );
  return { later, cancel };
}
