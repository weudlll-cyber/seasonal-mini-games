/**
 * @file   apps/web/src/bench/benchPages.tsx
 * @module web/bench
 * @brief  The bench's mounts of the sign-in, register, account-deleted and verification pages.
 *
 * Responsibility: these pages need (almost) nothing from the server: the forms and the notice need only the viewer's
 *                 session (signed out), the verification page the answers of its two calls (`calls`, as
 *                 ./benchBoards answers them). Its recording is written by hand (no played match shows the page) and
 *                 holds no seed or commitment: the kit's recorder refuses a 64-digit hex as a secret, so the mount
 *                 puts in a genuine pair (a seed and its SHA-256) and the page's own check runs on it. Each page is
 *                 drawn as the live page is, in the shell's frame.
 * Depends on:     react, ./benchBoards (the answer table), ./redaction, ../account/*, ../boards/VerifyPage, ../shell/*
 * Used by:        ./benchMounts
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { ReactElement } from 'react';

import { AccountDeleted } from '../account/DeleteAccount.js';
import { Register } from '../account/Register.js';
import { SignIn } from '../account/SignIn.js';
import { VerifyPage } from '../boards/VerifyPage.js';
import { ShellFrame, type ShellRoute } from '../shell/AppShell.js';
import { QUICK_TEST_BUILT } from '../shell/quickTestBuilt.js';
import { StaticSession, type SessionInfo } from '../shell/session.js';
import { framed, type BenchCalls } from './benchBoards.js';
import { unscrubbed } from './redaction.js';

// A seed and its SHA-256 (the digest of the seed's bytes): a genuine pair, so the page's check passes.
const SEED = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const COMMITMENT = '4884fdaafea47c29fea7159d0daddd9c085d6200e1359e85bb81736af6b7c837';

interface BenchPageProps {
  readonly session: SessionInfo;
}

function plain(recording: { readonly props: unknown }, route: ShellRoute, page: ReactElement) {
  const p = unscrubbed(recording.props) as BenchPageProps;
  return (
    <StaticSession session={p.session}>
      <ShellFrame route={route} dev={QUICK_TEST_BUILT}>
        {page}
      </ShellFrame>
    </StaticSession>
  );
}

export const signInScreen = (r: { readonly props: unknown }): ReactElement =>
  plain(r, { name: 'signIn' }, <SignIn />);

export const registerScreen = (r: { readonly props: unknown }): ReactElement =>
  plain(r, { name: 'register' }, <Register />);

export const accountDeletedScreen = (r: { readonly props: unknown }): ReactElement =>
  plain(r, { name: 'accountDeleted' }, <AccountDeleted />);

interface BenchVerifyProps extends BenchPageProps, BenchCalls {
  readonly roundId: string;
}

// The recorded proof's events get the genuine seed and commitment where the recorder could not hold them.
function withPair(calls: BenchCalls['calls']): BenchCalls['calls'] {
  return calls.map((call) => {
    const body = call.body as { readonly events?: readonly Record<string, unknown>[] } | null;
    if (body === null || body.events === undefined) return call;
    const events = body.events.map((e) =>
      e['type'] === 'RoundCreated'
        ? { ...e, commitment: COMMITMENT }
        : e['type'] === 'RoundEnded'
          ? { ...e, seed: SEED }
          : e,
    );
    return { ...call, body: { ...body, events } };
  });
}

export function verifyScreen(recording: { readonly props: unknown }): ReactElement {
  const p = unscrubbed(recording.props) as BenchVerifyProps;
  return framed(
    { session: p.session, games: [], calls: withPair(p.calls) },
    { name: 'verify', roundId: p.roundId },
    <VerifyPage roundId={p.roundId} />,
  );
}
