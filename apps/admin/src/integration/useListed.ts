/**
 * @file   apps/admin/src/integration/useListed.ts
 * @module admin/integration
 * @brief  The list a panel of the Integration area shows, with its confirm dialog and writes.
 *
 * Responsibility: load the list from its route on mount and after every confirmed action (the
 *                 kit's `useLoad`: a failed load is a sentence with a way to try again, `failed`);
 *                 give the page's one confirm dialog (../ConfirmDialog `useConfirm`); `put`
 *                 sends a change that needs no confirmation (Enable) and loads the list
 *                 again, or keeps the refusal in plain words as `problem`.
 * Depends on:     react, @seasonal/kit/react (useLoad), ../ConfirmDialog, ../http
 * Used by:        ./ProvidersPanel, ./OriginsPanel, ./WebhooksPanel
 * Spec:           Bingo 11 §1
 */
import { useLoad } from '@seasonal/kit/react';
import { useState, type ReactElement } from 'react';

import { useConfirm, type ConfirmRequest } from '../ConfirmDialog.js';
import { api, failureText } from '../http.js';

interface Listed<T> {
  readonly data: T | null;
  // Loads the list again (a confirmed action, a saved form, Try again).
  readonly load: () => void;
  // The sentence of a load that failed, else null.
  readonly failed: string | null;
  readonly dialog: ReactElement | null;
  readonly open: (r: ConfirmRequest) => void;
  readonly problem: string | null;
  readonly put: (path: string, body: unknown, what: string) => void;
}

export function useListed<T>(path: string): Listed<T> {
  const loaded = useLoad(() => api<T>(path), path);
  const [problem, setProblem] = useState<string | null>(null);
  const load = loaded.retry;
  const [dialog, open] = useConfirm(load);
  const put = (to: string, body: unknown, what: string): void => {
    setProblem(null);
    api(to, { method: 'PUT', body })
      .then(load)
      .catch((e: unknown) => {
        setProblem(failureText(e, what));
      });
  };
  const data = loaded.kind === 'ready' ? loaded.value : null;
  return {
    data,
    load,
    failed: loaded.kind === 'failed' ? loaded.error : null,
    dialog,
    open,
    problem,
    put,
  };
}
