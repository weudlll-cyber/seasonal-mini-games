/**
 * @file   apps/web/src/live/useMatch.ts
 * @module web/live
 * @brief  A match as the page shows it: its details, kept fresh by pushes, and watched over the socket.
 *
 * Responsibility: load `GET /matches/:code` and watch the match room (`match.watch`, again after
 *                 every reconnect, so a player counts as connected for the roster). The room's
 *                 `match` pushes carry the changed parts and are applied to the held match with no
 *                 request (./heldMatch); the match is loaded again only at the first load, at
 *                 every (re)connect, when a push shows a missed one (a gap), and when the page
 *                 asks (`reload`, after the viewer's own join, leave, pre-pick or host action),
 *                 one load at a time (./oneAtATime). A load or a watch refused for the moment
 *                 (the session's API budget spent, the socket's 10 intents a second) is tried
 *                 again a second later (T185); the load waits up to `LIVE_LOAD_TIMEOUT_MS`
 *                 (./retry), not the kit's 10 s. The server takes the viewer's place in the match
 *                 at the watch, so once the viewer joins (or leaves) the room is watched afresh:
 *                 a player who joined on this page counts as connected for the roster (02 §4;
 *                 before, they showed "away" until a reload, journey 36), and the player's own
 *                 pushes (their own room) start. Leaves the room when the page goes.
 * Depends on:     react, @smg/contracts (shapes), ../shell/http, ./heldMatch, ./oneAtATime, ./retry,
 *                 ./socket
 * Used by:        ../match/MatchPage
 * Spec:           docs/notes/live-loads.md section 13; docs/spec/06-data-model-api-realtime.md
 *                 §3.1, §4.2, §4.3
 */
import type { MatchDetailsView } from '@smg/contracts';
import { useEffect, useMemo, useRef, useState } from 'react';

import { api, ApiError } from '../shell/http.js';
import { holdMatch } from './heldMatch.js';
import { oneAtATime } from './oneAtATime.js';
import { LIVE_LOAD_TIMEOUT_MS, retryable, useRetry } from './retry.js';
import { gameSocket, intent } from './socket.js';

interface MatchState {
  readonly match: MatchDetailsView | null;
  readonly missing: boolean;
  readonly reload: () => Promise<void>;
}

export function useMatch(code: string): MatchState {
  const [match, setMatch] = useState<MatchDetailsView | null>(null);
  const [missing, setMissing] = useState(false);
  // A refused load and a refused watch are each tried again (T185).
  const loadRetry = useRetry().later;
  const { later: watchRetry, cancel } = useRetry();
  const wantLoad = useRef<() => void>(() => undefined);
  const held = useMemo(
    () =>
      holdMatch(code, {
        show: setMatch,
        load: () => {
          wantLoad.current();
        },
      }),
    [code],
  );
  // One load at a time (./oneAtATime): a gap and an explicit load of the page can meet, and a
  // slow server must not get them stacked (measured: 6-8 at once on each of 12 pages).
  const reload = useMemo(() => {
    const once = oneAtATime(async (): Promise<void> => {
      try {
        const path = `/matches/${encodeURIComponent(code)}`;
        held.take(await api<MatchDetailsView>(path, { timeoutMs: LIVE_LOAD_TIMEOUT_MS }));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) setMissing(true);
        else if (retryable(error)) loadRetry(() => void once());
      }
    });
    return once;
  }, [code, held, loadRetry]);
  wantLoad.current = () => void reload();
  useEffect(() => {
    const socket = gameSocket();
    // Outside the room the page gets no push at all: a watch refused by the socket's limit
    // (a burst of intents when the page changes match) is sent again (T185). Nothing is replayed
    // after a (re)connect, so the held counters are forgotten and the match loads.
    const watch = (): void => {
      held.reset();
      void intent('match.watch', { code }).then((answer) => {
        if (answer.code === 'RATE_LIMITED') watchRetry(watch);
        return reload();
      });
    };
    watch();
    socket.on('connect', watch);
    socket.on('match', held.receive);
    return () => {
      socket.off('connect', watch);
      socket.off('match', held.receive);
      cancel();
      void intent('match.unwatch', { code });
    };
  }, [code, held, reload, watchRetry, cancel]);
  useRewatch(code, match?.youPlayer);
  return { match, missing, reload };
}

// A change of `youPlayer` after the first load (a join or a leave): unwatch, then watch again.
function useRewatch(code: string, player: boolean | undefined): void {
  const seen = useRef(player);
  useEffect(() => {
    const before = seen.current;
    seen.current = player;
    if (before === undefined || player === undefined || before === player) return;
    void intent('match.unwatch', { code }).then(() => intent('match.watch', { code }));
  }, [code, player]);
}
