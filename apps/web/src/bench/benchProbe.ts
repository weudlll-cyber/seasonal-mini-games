/**
 * @file   apps/web/src/bench/benchProbe.ts
 * @module web/bench
 * @brief  What the page offers the kit's game recorder (K319): `window.__game.read(screen)` and `names()`.
 *
 * Responsibility: a screen publishes what it is given while it is shown (`useBenchScreen`; the round screen
 *                 through `useBenchRound`), and the played match reads it at the lobby and at every change of
 *                 phase through `window.__game` (e2e/play/screens). JSON only: the state the server sent this
 *                 viewer (never a secret before the round has ended) and the names the screen shows, which the
 *                 recorder replaces by "Player N". Keys the recorder takes for secrets are stood in for
 *                 (./redaction). Only the development builds and the local preview's build (the Quick Test's
 *                 flag) publish anything; a production build holds hooks that do nothing.
 * Depends on:     react, @smg/contracts, @smg/game-sdk (types), ../live/socket (serverNow), ../live/useRound (FeedItem),
 *                 ./redaction
 * Used by:        ../round/RoundScreen, ../main (install), ./BenchPage, ./benchScreens
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { MatchStandingView, RoundStateView, TeamName } from '@smg/contracts';
import type { OwnMatchPart } from '@smg/game-sdk';
import { useEffect } from 'react';

import { serverNow } from '../live/socket.js';
import type { FeedItem } from '../live/useRound.js';
import { redacted, scrubbed, type BenchState } from './redaction.js';

// What the round screen is given that its picture depends on (the rest are handlers and nodes).
export interface BenchRoundProps {
  readonly gameId: string;
  readonly viewerKey: string | null;
  readonly state: BenchState;
  readonly feed: readonly FeedItem[];
  readonly teamPoints: readonly { readonly team: TeamName; readonly points: number }[];
  readonly standings: readonly MatchStandingView[];
  // The viewer's own part of a phased match without its save function (the screen is given a stand-in).
  readonly own: Omit<OwnMatchPart, 'save'> | null;
  readonly roundNo: number | null;
}

// A screen's reading: its props and the time of the render that published them.
interface Reading {
  readonly props: unknown;
  readonly state: { readonly now: number };
}

const BENCH_BUILT: boolean = import.meta.env.DEV || import.meta.env.VITE_SMG_DEMO === '1';

// The screens shown now, by name, with the names each shows (in the order it shows them).
const shown = new Map<string, { readonly reading: Reading; readonly names: readonly string[] }>();

declare global {
  interface Window {
    __game?: {
      read: (screen: string) => unknown;
      names: () => string[];
    };
  }
}

if (BENCH_BUILT) {
  window.__game = {
    read: (screen) => {
      const one = shown.get(screen);
      return one === undefined ? undefined : (JSON.parse(JSON.stringify(one.reading)) as unknown);
    },
    names: () => [...new Set([...shown.values()].flatMap((one) => one.names))],
  };
}

// Publishes a screen's props under its name while it is shown (`name` null: no screen of this reading now); a
// no-op in a production build. The props go through ./redaction's `scrubbed`.
export function useBenchScreen(
  name: string | null,
  props: unknown,
  names: readonly string[],
): void {
  // The time of this render, as the screen takes it: a picture drawn from the recording at this time is the same.
  const now = serverNow();
  useEffect(() => {
    if (!BENCH_BUILT || name === null) return undefined;
    shown.set(name, { reading: { props: scrubbed(props), state: { now } }, names });
    return () => {
      shown.delete(name);
    };
  });
}

// The names the page shows, in the roster's order, then the standings'.
function namesOf(state: BenchState, standings: readonly MatchStandingView[]): string[] {
  const keys = [...state.roster.map((row) => row.playerKey), ...Object.keys(state.names)];
  const seen = [...new Set(keys)].map((key) => state.names[key]);
  const all = [...seen, ...standings.map((row) => row.name)];
  return [...new Set(all.filter((name): name is string => typeof name === 'string'))];
}

// Publishes the round screen's props while it is shown.
export function useBenchRound(given: {
  readonly live: { readonly state: RoundStateView | null; readonly feed: readonly FeedItem[] };
  readonly gameId: string;
  readonly viewerKey: string | null;
  readonly teamPoints: BenchRoundProps['teamPoints'];
  readonly standings: readonly MatchStandingView[];
  readonly own?: OwnMatchPart | undefined;
  readonly roundNo?: number | null;
}): void {
  const { live, own } = given;
  // A running round only: the result carries the revealed secret, and is drawn inside the match page
  // (./benchScreens `useBenchMatch`), not here.
  const { state } = live;
  const running = state !== null && state.status !== 'ended' && state.status !== 'aborted';
  const props: BenchRoundProps | null = running
    ? {
        gameId: given.gameId,
        viewerKey: given.viewerKey,
        state: redacted(state),
        feed: live.feed,
        teamPoints: given.teamPoints,
        standings: given.standings,
        own:
          own === undefined
            ? null
            : { roundIndex: own.roundIndex, prefs: own.prefs, refusedPrePick: own.refusedPrePick },
        roundNo: given.roundNo ?? null,
      }
    : null;
  useBenchScreen(
    props === null ? null : 'round',
    props,
    props === null ? [] : namesOf(props.state, props.standings),
  );
}
