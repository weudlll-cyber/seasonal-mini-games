/**
 * @file   apps/web/src/bench/benchProbe.ts
 * @module web/bench
 * @brief  What the page offers the kit's game recorder (K319): `window.__game.read(screen)` and `names()`.
 *
 * Responsibility: the round screen publishes the props it is given (`useBenchRound`, called by
 *                 ../round/RoundScreen), and the played match reads them at the lobby and at every change of
 *                 phase through `window.__game` (e2e/play/screens). JSON only: the state the server sent this
 *                 viewer (never a secret before the round has ended) and the names it shows, in the roster's
 *                 order, which the recorder replaces by "Player N". Only the development builds and the local
 *                 preview's build (the Quick Test's flag) publish anything; a production build holds a hook
 *                 that does nothing.
 * Depends on:     react, @smg/contracts, ../live/socket (serverNow), ../live/useRound (FeedItem)
 * Used by:        ../round/RoundScreen, ../main (install), ./BenchPage
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { MatchStandingView, RoundStateView, TeamName } from '@smg/contracts';
import type { OwnMatchPart } from '@smg/game-sdk';
import { useEffect } from 'react';

import { serverNow } from '../live/socket.js';
import type { FeedItem } from '../live/useRound.js';
import { redacted, type BenchState } from './redaction.js';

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

interface Reading {
  readonly props: BenchRoundProps;
  readonly state: { readonly now: number };
}

const BENCH_BUILT: boolean = import.meta.env.DEV || import.meta.env.VITE_SMG_DEMO === '1';

let round: Reading | null = null;

// The names the page shows, in the roster's order, then the standings' (a fixed order).
function namesOf(r: Reading): string[] {
  const { state, standings } = r.props;
  const keys = [...state.roster.map((row) => row.playerKey), ...Object.keys(state.names)];
  const seen = [...new Set(keys)].map((key) => state.names[key]);
  const all = [...seen, ...standings.map((row) => row.name)];
  return [...new Set(all.filter((name): name is string => typeof name === 'string'))];
}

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
    read: (screen) =>
      screen === 'round' && round !== null
        ? (JSON.parse(JSON.stringify(round)) as unknown)
        : undefined,
    names: () => (round === null ? [] : namesOf(round)),
  };
}

// Publishes the round screen's props while it is shown; a no-op in a production build.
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
  // The time of this render, as the screen takes it: a picture drawn from the recording at this time is the same.
  const now = serverNow();
  useEffect(() => {
    // A running round only: the result carries the revealed secret, which the recorder refuses by its name, and the
    // bench draws no result (./BenchPage).
    const { state } = live;
    if (!BENCH_BUILT || state === null || state.status === 'ended' || state.status === 'aborted') {
      return undefined;
    }
    round = {
      props: {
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
      },
      state: { now },
    };
    return () => {
      round = null;
    };
  });
}
