/**
 * @file   apps/web/src/account/formParts.ts
 * @module web/account
 * @brief  What the sign-in and register forms share: the submit flow.
 *
 * Responsibility: `useAccountSubmit` — runs the server call once (busy while it runs), keeps the
 *                 refusal as a sentence (./accountText) for the form's `Problem` line and goes to
 *                 the lobby when it succeeds. The fields and the error line are
 *                 ../components/fields (S07-5).
 * Depends on:     react, ../shell/router, ./accountText
 * Used by:        ./SignIn, ./Register
 * Spec:           Bingo 05 §2.1
 */
import { useState, type SyntheticEvent } from 'react';

import { navigate } from '../shell/router.js';
import { accountError } from './accountText.js';

// `check` returns a sentence for a form that must not be sent yet, else null.
export function useAccountSubmit(
  action: () => Promise<void>,
  check: () => string | null = () => null,
): {
  readonly error: string | null;
  readonly busy: boolean;
  readonly submit: (event: SyntheticEvent) => void;
} {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = (event: SyntheticEvent): void => {
    event.preventDefault();
    const problem = check();
    setError(problem);
    if (problem !== null) return;
    setBusy(true);
    action()
      .then(() => {
        navigate({ name: 'lobby' });
      })
      .catch((e: unknown) => {
        setError(accountError(e));
        setBusy(false);
      });
  };
  return { error, busy, submit };
}
