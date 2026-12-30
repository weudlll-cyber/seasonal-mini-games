/**
 * @file   apps/web/src/live/useSteadyRound.ts
 * @module web/live
 * @brief  The round as the match page shows it: never gone between two rounds.
 *
 * Responsibility: while the next round's state is on its way (the match names a new round, its
 *                 state loads once) the last one stays, so the page shows no loading line between
 *                 two rounds (O249 a); a match with no round shows none. The round's end needs no
 *                 guard and no load any more: the server pushes the match (standings, series, the
 *                 round's end) before the round's result, so the held match is never behind the
 *                 held result (live-loads note, section 14).
 * Depends on:     @smg/contracts (shapes), react, ./useRound
 * Used by:        ../match/MatchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §4, §9
 */
import type { MatchDetailsView, RoundStateView } from '@smg/contracts';
import { useRef } from 'react';

import type { RoundLive } from './useRound.js';

export function useSteadyRound(match: MatchDetailsView | null, live: RoundLive): RoundLive {
  const held = useRef<RoundStateView | null>(null);
  if (match === null || match.round === null) held.current = null;
  else if (live.state !== null) held.current = live.state;
  return { ...live, state: held.current };
}
