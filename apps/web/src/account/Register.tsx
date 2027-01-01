/**
 * @file   apps/web/src/account/Register.tsx
 * @module web/account
 * @brief  Create an account: display name, e-mail, password; then signed in, in the lobby.
 *
 * Responsibility: the register form with the spec's rules shown and checked before sending
 *                 (./accountText), the server's refusal in plain words, then the lobby
 *                 (the server signs the new account in). E-mail verification stays behind
 *                 its feature flag. A link leads to Sign in.
 * Depends on:     react, ../components/fields, ../shell/session, ../shell/router, ./accountText, ./formParts,
 *                 ./account.css
 * Used by:        ../shell/AppShell
 * Spec:           Bingo 05 §2.1; Bingo 03 §2.1
 */
import { useState, type ReactElement } from 'react';

import { ActionMessage } from '@seasonal/kit/react';

import { TextField } from '../components/fields.js';
import { OtherPage } from '../shell/OtherPage.js';
import { hrefOf } from '../shell/router.js';
import { useSession } from '../shell/session.js';
import { PASSWORD_HINT, registerProblem, type RegisterValues } from './accountText.js';
import { useAccountSubmit } from './formParts.js';
import './account.css';

// A normal page that scrolls as a whole (kit step B, ../shell/OtherPage).
export function Register(): ReactElement {
  return (
    <OtherPage>
      <RegisterForm />
    </OtherPage>
  );
}

function RegisterForm(): ReactElement {
  const { register } = useSession();
  const [v, setV] = useState<RegisterValues>({ displayName: '', email: '', password: '' });
  const set = (key: keyof RegisterValues) => (value: string) => {
    setV((old) => ({ ...old, [key]: value }));
  };
  const { error, busy, submit } = useAccountSubmit(
    () => register({ ...v, displayName: v.displayName.trim(), email: v.email.trim() }),
    () => registerProblem(v),
  );
  return (
    <form className="sk-panel account-form" onSubmit={submit} data-testid="register-form">
      <h1>Register</h1>
      <TextField
        label="Display name"
        type="text"
        autoComplete="nickname"
        value={v.displayName}
        testId="register-displayName"
        help="3 to 24 letters or digits; shown to other players"
        onChange={set('displayName')}
      />
      <TextField
        label="E-mail"
        type="email"
        autoComplete="email"
        value={v.email}
        testId="register-email"
        help="Never shown to other players"
        onChange={set('email')}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        value={v.password}
        testId="register-password"
        help={PASSWORD_HINT}
        onChange={set('password')}
      />
      {error === null ? null : <ActionMessage tone="error">{error}</ActionMessage>}
      <button
        type="submit"
        className="sk-btn sk-btn--primary"
        disabled={busy}
        data-testid="register-submit"
      >
        Create account
      </button>
      <p className="smg-muted">
        Already have an account? <a href={hrefOf({ name: 'signIn' })}>Sign in</a>
      </p>
    </form>
  );
}
