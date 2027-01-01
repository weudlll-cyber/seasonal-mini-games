/**
 * @file   apps/web/src/account/SignIn.tsx
 * @module web/account
 * @brief  Sign in with e-mail and password; the way to Register; the website's sign-in.
 *
 * Responsibility: the sign-in form (e-mail, password), the server's refusal in plain words
 *                 (./accountText), then the lobby. A link leads to Register. In website mode
 *                 (O66) there is no form: every "Sign in" link goes to the website's sign-in
 *                 route with the page shown as `next` (`SignInLink`, `useSignInHref` for the
 *                 header), and the sign-in and register addresses show that link alone
 *                 (`WebsiteSignIn`).
 * Depends on:     react, @seasonal/kit (websiteSignInHref), ../shell/session, ../shell/router,
 *                 ../components/fields, ./formParts, ./account.css
 * Used by:        ../shell/AppShell, ../lobby/Lobby, ./AccountPage, ../chat/ChatPanel
 * Spec:           Bingo 05 §2.1; Bingo 03 §2.1; docs/spec/07-integration.md §7
 */
import { websiteSignInHref } from '@seasonal/kit';
import { useState, type ReactElement, type ReactNode } from 'react';

import { ActionMessage } from '@seasonal/kit/react';

import { TextField } from '../components/fields.js';
import { OtherPage } from '../shell/OtherPage.js';
import { hrefOf } from '../shell/router.js';
import { useSession } from '../shell/session.js';
import { useAccountSubmit } from './formParts.js';
import './account.css';

// A normal page that scrolls as a whole (kit step B, ../shell/OtherPage).
export function SignIn(): ReactElement {
  return (
    <OtherPage>
      <SignInForm />
    </OtherPage>
  );
}

function SignInForm(): ReactElement {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, submit } = useAccountSubmit(() => signIn(email.trim(), password));
  return (
    <form className="sk-panel account-form" onSubmit={submit} data-testid="sign-in-form">
      <h1>Sign in</h1>
      <TextField
        label="E-mail"
        type="email"
        autoComplete="email"
        value={email}
        testId="sign-in-email"
        onChange={setEmail}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        testId="sign-in-password"
        onChange={setPassword}
      />
      {error === null ? null : <ActionMessage tone="error">{error}</ActionMessage>}
      <button
        type="submit"
        className="sk-btn sk-btn--primary"
        disabled={busy}
        data-testid="sign-in-submit"
      >
        Sign in
      </button>
      <p className="smg-muted">
        No account yet? <a href={hrefOf({ name: 'register' })}>Register</a>
      </p>
    </form>
  );
}

// Where "Sign in" leads: the game's form, or in website mode the website's sign-in for this page.
export function useSignInHref(): string {
  const signInPath = useSession().session?.signInPath ?? null;
  return signInPath === null ? hrefOf({ name: 'signIn' }) : websiteSignInHref(signInPath);
}

// A link to sign in (./useSignInHref).
export function SignInLink(p: {
  readonly className?: string;
  readonly testId?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <a className={p.className} href={useSignInHref()} data-testid={p.testId}>
      {p.children}
    </a>
  );
}

// Website mode: the sign-in and register addresses lead to the website's sign-in instead.
export function WebsiteSignIn(): ReactElement {
  return (
    <OtherPage>
      <section className="sk-panel account-form" data-testid="website-sign-in">
        <h1>Sign in</h1>
        <p>Players sign in with their Seasonal Entertainment account.</p>
        <SignInLink className="sk-btn sk-btn--primary">Sign in</SignInLink>
      </section>
    </OtherPage>
  );
}
