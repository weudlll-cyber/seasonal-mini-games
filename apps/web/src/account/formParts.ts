/**
 * @file   apps/web/src/account/formParts.ts
 * @module web/account
 * @brief  What the sign-in and register forms share: the submit flow.
 *
 * Responsibility: `useAccountSubmit` — runs the server call once through the kit's `useAction`
 *                 (busy while it runs, a second submit does nothing), keeps the refusal as a
 *                 sentence (./accountText) for the form's error line and goes to the lobby when
 *                 it succeeds. The fields and the error line are ../components/fields and the
 *                 kit's ActionMessage (S07-5).
 * Depends on:     react, @seasonal/kit/react, ../shell/router, ./accountText
 * Used by:        ./SignIn, ./Register
 * Spec:           Bingo 05 §2.1
 */
import { useAction } from '@seasonal/kit/react';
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
  const { busy, error, run } = useAction();
  const [problem, setProblem] = useState<string | null>(null);
  // The refusal is the account page's own sentence, handed over as the kit's `{ ok: false, error }`.
  const send = async (): Promise<unknown> => {
    try {
      await action();
      return { ok: true };
    } catch (e: unknown) {
      return { ok: false, error: accountError(e) };
    }
  };
  const submit = (event: SyntheticEvent): void => {
    event.preventDefault();
    const found = check();
    setProblem(found);
    if (found !== null) return;
    void run(send).then((worked) => {
      if (worked) navigate({ name: 'lobby' });
    });
  };
  return { error: problem ?? error, busy, submit };
}
