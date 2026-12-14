/**
 * @file   apps/web/src/live/useSteadyRound.ts
 * @module web/live
 * @brief  The round as the match page shows it: never ahead of the match, never gone between two.
 *
 * Responsibility: a round's state and its match arrive by two loads. A state that says the round is
 *                 over is shown only with a match loaded after that end (its standings, or the
 *                 match closed, so its summary): the match is loaded at once, and until it says so
 *                 too the state shown before stays. While the next round's state is on its way the
 *                 last one stays too, so the page shows no result without standings, no "aborted"
 *                 page before a closed match's summary and no loading line between two rounds
 *                 (O249 a, d).
 * Depends on:     react, @smg/contracts (shapes), ./useRound
 * Used by:        ../match/MatchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §4, §9
 */
import type { MatchDetailsView, RoundStateView } from '@smg/contracts';
import { useEffect, useRef } from 'react';

import type { RoundLive } from './useRound.js';

const DONE = new Set(['ended', 'aborted']);

// Whether the state says the round is over and the match does not yet.
const ahead = (match: MatchDetailsView, state: RoundStateView): boolean =>
  DONE.has(state.status) && !DONE.has(match.round?.status ?? '');

export function useSteadyRound(
  match: MatchDetailsView | null,
  live: RoundLive,
  reload: () => Promise<void>,
): RoundLive {
  const held = useRef<RoundStateView | null>(null);
  const early = match !== null && live.state !== null && ahead(match, live.state);
  // One load per round's end; where it still comes too early, the match's own frame brings the next.
  const ended = early ? live.state?.roundId : undefined;
  useEffect(() => {
    if (ended !== undefined) void reload();
  }, [ended, reload]);
  if (match === null || match.round === null) held.current = null;
  else if (live.state !== null && !early) held.current = live.state;
  return { ...live, state: held.current };
}
