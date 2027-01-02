/**
 * @file   apps/web/src/bench/benchVerify.tsx
 * @module web/bench
 * @brief  The bench's mount of the verification page: a recording in, the page drawn from its answers.
 *
 * Responsibility: the page reads the round's proof and its result from the server, so its recording holds those two
 *                 answers (`calls`, as ./benchBoards answers them) and the viewer's session. The played match's
 *                 recorder writes the proof's seed and commitment as stand-ins of the same shape (64 digits, `standIn` of
 *                 e2e/play/screens), and two stand-ins are no pair: the page's own check would fail on them. The mount
 *                 puts a genuine pair (a seed and its SHA-256) where the recording holds them, so the check runs and
 *                 passes as it does on a live round, and the page is drawn in the shell's frame.
 * Depends on:     react, ./benchBoards (the answer table), ./benchScreens, ./redaction, ../boards/VerifyPage
 * Used by:        ./benchMounts
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { ReactElement } from 'react';

import { VerifyPage } from '../boards/VerifyPage.js';
import { framed, type BenchCalls } from './benchBoards.js';
import { SIGNED_OUT, type BenchVerifyProps } from './benchScreens.js';
import { unscrubbed } from './redaction.js';

// A seed and its SHA-256 (the digest of the seed's bytes): a genuine pair, so the page's check passes.
const SEED = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const COMMITMENT = '4884fdaafea47c29fea7159d0daddd9c085d6200e1359e85bb81736af6b7c837';

// The recorded proof's events get the genuine seed and commitment where the recording holds a stand-in.
const PAIR: Readonly<Record<string, Record<string, string>>> = {
  RoundCreated: { commitment: COMMITMENT },
  RoundEnded: { seed: SEED },
};

function withPair(calls: BenchCalls['calls']): BenchCalls['calls'] {
  return calls.map((call) => {
    const body = call.body as { readonly events?: readonly Record<string, unknown>[] } | null;
    if (body === null || body.events === undefined) return call;
    const events = body.events.map((e) => ({ ...e, ...PAIR[String(e['type'])] }));
    return { ...call, body: { ...body, events } };
  });
}

export function verifyScreen(recording: { readonly props: unknown }): ReactElement {
  const p = unscrubbed(recording.props) as BenchVerifyProps;
  return framed(
    { session: p.session ?? SIGNED_OUT, games: [], calls: withPair(p.calls) },
    { name: 'verify', roundId: p.roundId },
    <VerifyPage roundId={p.roundId} />,
  );
}
