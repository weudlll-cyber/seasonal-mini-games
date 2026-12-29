/**
 * @file   apps/web/src/live/useRound.ts
 * @module web/live
 * @brief  One round as the page shows it: the viewer's state, kept by the pushed frames, and the live feed.
 *
 * Responsibility: load `GET /rounds/:id/state` (the viewer's own view, 02 §11) once at the first
 *                 load, at every (re)connect and when a frame shows a missed one, and otherwise
 *                 apply what the frames carry (./heldRound): no request per frame. Loads never run
 *                 two at once (./oneAtATime). Keep the round's events as they arrive for the feed
 *                 (the room's public forms and the player's own events), newest first, at most 60,
 *                 each shown only once the state holds it, so the list and the panels never
 *                 disagree (T124). A round counting down loads once more just after it should have
 *                 opened (T127): the watch of the match room can join after the state answer, and
 *                 a frame in between is never seen. A load the server refused for the moment (the
 *                 session's API budget spent: 429) is tried again a second later until it passes
 *                 (T185); a load waits up to `LIVE_LOAD_TIMEOUT_MS` (./retry), not the kit's 10 s.
 *                 An answer for a round the page no longer shows is dropped (T81). The client
 *                 renders; the server decides.
 * Depends on:     react, @smg/contracts (shapes), ../shell/http, ./socket, ./retry, ./oneAtATime,
 *                 ./heldRound
 * Used by:        ../match/MatchPage, ../round/RoundScreen
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1, §4.4, §4.5; docs/notes/live-loads.md §12
 */
import type { RoundFrameView, RoundStateView } from '@smg/contracts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '../shell/http.js';
import { holdRound } from './heldRound.js';
import { oneAtATime } from './oneAtATime.js';
import { LIVE_LOAD_TIMEOUT_MS, retryable, useRetry } from './retry.js';
import { gameSocket } from './socket.js';

export interface FeedItem {
  readonly key: string;
  // The event's place in the round's log: shown once the state holds it (T124).
  readonly s: number;
  readonly at: number;
  readonly event: unknown;
}

export interface RoundLive {
  readonly state: RoundStateView | null;
  readonly feed: readonly FeedItem[];
  readonly reload: () => Promise<void>;
}

const FEED_LIMIT = 60;
// A countdown's load comes this long after the round should have opened (clocks apart).
const OPENING_SLACK_MS = 750;

// The events the shown state already holds (T124): a frame's events wait for the state that
// holds their effects, so the list, the panels and the header always show the same moment.
const heldBy = (feed: readonly FeedItem[], state: RoundStateView | null): readonly FeedItem[] =>
  state === null ? [] : feed.filter((item) => item.s <= state.seq);

// A frame's events for the feed; a room frame and the player's own are told apart in the key.
const itemsOf = (frame: RoundFrameView): FeedItem[] =>
  frame.events
    .filter((e) => e.event !== null)
    .map((e) => ({
      key: `${String(e.s)}${frame.s === undefined ? 'p' : 'r'}`,
      s: e.s,
      at: e.at,
      event: e.event,
    }));

// The round's state from the server, taken if it is still the round shown; the taken state
// or null. A load refused for the moment (429 when the session's API budget is spent, a server
// error, no answer) is tried again a second later, one retry pending at a time, until it
// passes or the round changes (T185).
function useStateLoad(roundId: string | null, take: (next: RoundStateView) => boolean) {
  const { later, cancel } = useRetry();
  // One load at a time (./oneAtATime): a gap and an explicit load of the page can meet.
  const load = useMemo(() => {
    const once = oneAtATime(async (): Promise<RoundStateView | null> => {
      if (roundId === null) return null;
      try {
        const path = `/rounds/${roundId}/state`;
        const next = await api<RoundStateView>(path, { timeoutMs: LIVE_LOAD_TIMEOUT_MS });
        return take(next) ? next : null;
      } catch (error) {
        if (retryable(error)) later(() => void once());
        return null;
      }
    });
    return once;
  }, [roundId, take, later]);
  // A retry for the round shown before never runs for the next one.
  useEffect(() => cancel, [load, cancel]);
  return load;
}

export function useRound(roundId: string | null): RoundLive {
  const [state, setState] = useState<RoundStateView | null>(null);
  const [feed, setFeed] = useState<readonly FeedItem[]>([]);
  const wantLoad = useRef<() => void>(() => undefined);
  const shown = useRef(roundId);
  shown.current = roundId;
  const held = useMemo(
    () =>
      holdRound(roundId, {
        current: () => shown.current,
        show: setState,
        applied: (frame) => {
          const items = itemsOf(frame).reverse();
          if (items.length > 0) setFeed((f) => [...items, ...f].slice(0, FEED_LIMIT));
        },
        load: () => {
          wantLoad.current();
        },
      }),
    [roundId],
  );
  const load = useStateLoad(roundId, held.take);
  wantLoad.current = () => void load();
  const reload = useCallback(async () => {
    await load();
  }, [load]);
  useEffect(() => {
    held.clear();
    setFeed([]);
    void load();
    const socket = gameSocket();
    // Nothing is replayed after a reconnect: the counters are forgotten and the state loads.
    const onConnect = (): void => {
      held.reset();
      void load();
    };
    socket.on('events', held.receive);
    socket.on('connect', onConnect);
    return () => {
      socket.off('events', held.receive);
      socket.off('connect', onConnect);
    };
  }, [held, load]);
  useOpening(state, reload);
  return { state, feed: heldBy(feed, state), reload };
}

// A round counting down loads its state again just after it opens, so the intro never stays
// at "Opens in 0 s" if the frame of the opening was missed (T127): the watch of the match room
// can join after the state answer, and a clock-driven change no later frame shows is a gap
// nothing detects.
function useOpening(state: RoundStateView | null, reload: () => Promise<void>): void {
  const opensAt = state?.status === 'countdown' ? (state.opensAt ?? null) : null;
  useEffect(() => {
    if (opensAt === null) return;
    const timer = window.setTimeout(
      () => {
        void reload();
      },
      Math.max(0, opensAt - Date.now()) + OPENING_SLACK_MS,
    );
    return () => {
      window.clearTimeout(timer);
    };
    // Each new state re-arms it: a load that still found the countdown (clocks apart) tries
    // again after OPENING_SLACK_MS, until the round is open.
  }, [opensAt, state, reload]);
}
