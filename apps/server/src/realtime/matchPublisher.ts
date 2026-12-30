/**
 * @file   apps/server/src/realtime/matchPublisher.ts
 * @module server/realtime
 * @brief  Tells a match's watchers what changed: one `match` push per change, built once.
 *
 * Responsibility: live-loads note, section 13. A change of a match (`Play.changed`) makes one
 *                 build: the match's public parts are read once (`source.publicParts`), the
 *                 changed ones go to the room as one push with the room's next count (the
 *                 match's revision), and, where the reason can change a player's own parts
 *                 (`started` for every player who listens, `left` and `kicked` for that player),
 *                 each such player's own parts are read and the changed ones go to that player's
 *                 room with their own count. Changes arrive at most once a second per match (the
 *                 window of ./perKeyAtMost, the later ones folded into one build), builds of a
 *                 match run one at a time and in order, so counts follow the order they were
 *                 sent in; a build that fails sends nothing and counts nothing (the next change
 *                 carries what it missed). A round's end (`ended`) is built at once, outside the
 *                 window, and `built` tells when it is sent: the round's result waits for it
 *                 (../round/roundEnd). A closed match's record is forgotten after its last
 *                 push. It knows no database and no socket: `source` reads, `sink` sends.
 * Depends on:     @smg/contracts (shapes), ../match/matchPush, ../match/publicIds, ./perKeyAtMost
 * Used by:        ./matchOut
 * Spec:           docs/notes/live-loads.md section 13; docs/spec/06-data-model-api-realtime.md §4.2
 */
import type { MatchOwnParts, MatchPublicParts, MatchPushView } from '@smg/contracts';

import type { MatchChange, MatchPushes } from '../match/matchPush.js';
import type { Numbers } from '../match/publicIds.js';
import { perKeyAtMost } from './perKeyAtMost.js';

// `R` is what the source reads of a match once and hands back for each player's own parts (the row).
export interface MatchSource<R> {
  // The match's public parts and its code, or null when it is gone.
  publicParts(matchId: string): Promise<{ code: string; row: R; parts: MatchPublicParts } | null>;
  // One player's own parts; `active` are the keys of the match's active players.
  ownParts(row: R, key: string, active: readonly string[]): Promise<Omit<MatchOwnParts, 'you'>>;
  numbers(matchId: string): Promise<Numbers>;
  // The keys of the players connected now, and whether anyone listens in a player's own room.
  connected(matchId: string): readonly string[];
  listening(matchId: string, key: string): boolean;
}

export interface MatchSink {
  room(matchId: string, push: MatchPushView): void;
  own(matchId: string, key: string, push: MatchPushView): void;
}

// Whose own parts a change can alter: all who listen, named players, or nobody.
type Targets = Set<string> | 'all';

const CLOSED = new Set(['closed', 'aborted']);

// The players a change can alter the own parts of: a round's start fixes everyone's team (O26),
// a player who left or was removed no longer plays.
function targetsOf(change: MatchChange): Targets | null {
  if (change.why === 'started') return 'all';
  if ((change.why === 'left' || change.why === 'kicked') && change.who !== undefined) {
    return new Set([change.who]);
  }
  return null;
}

function merge(into: Targets | null, more: Targets | null): Targets | null {
  if (into === 'all' || more === null) return into;
  if (more === 'all' || into === null) return more;
  return new Set([...into, ...more]);
}

interface Pending {
  running: boolean;
  again: boolean;
  own: Targets | null;
  // The running builds, up to their last one (a change during a build makes one more after it).
  done: Promise<void>;
}

const fresh = (): Pending => ({ running: false, again: false, own: null, done: Promise.resolve() });

// A round's end is built at once, not at the window's end: its result waits for it (../round/roundEnd).
const AT_ONCE = new Set<MatchChange['why']>(['ended']);

export interface MatchPublisher {
  // A match changed (every `Play.changed`): the build comes within the window.
  readonly changed: (matchId: string, change: MatchChange) => void;
  // Resolves when the builds that carry the changes made so far are done and sent (a failed one is
  // logged, and the caller goes on).
  readonly built: (matchId: string) => Promise<void>;
  // Builds that are running or wait; resolves when they are done.
  readonly idle: () => Promise<void>;
}

type Io<R> = { source: MatchSource<R>; sink: MatchSink; pushes: MatchPushes };

// One build: the public parts once for the room, the own parts of the players `own` names.
async function publish<R>(io: Io<R>, matchId: string, own: Targets | null): Promise<void> {
  const { source, sink, pushes } = io;
  const built = await source.publicParts(matchId);
  if (built === null) return;
  const numbers = await source.numbers(matchId);
  const push = pushes.of(matchId);
  const room = push.nextRoom(built.parts, numbers);
  if (room !== null) sink.room(matchId, { code: built.code, ...room });
  const active = built.parts.players.map((p) => p.playerKey);
  const keys = own === 'all' ? source.connected(matchId) : [...(own ?? [])];
  for (const key of keys) {
    if (!source.listening(matchId, key)) {
      push.forgetOwn(key);
      continue;
    }
    const mine = await source.ownParts(built.row, key, active);
    const out = push.nextOwn(key, { ...mine, you: numbers.get(key) ?? null }, numbers);
    if (out !== null) sink.own(matchId, key, { code: built.code, ...out });
  }
  if (CLOSED.has(built.parts.status)) pushes.forget(matchId);
}

// What a build takes: the own targets collected so far, and that a change has come since.
function claim(state: Pending): Targets | null {
  const own = state.own;
  state.again = false;
  state.own = null;
  return own;
}

export function matchPublisher<R>(io: Io<R>, windowMs: number): MatchPublisher {
  const pending = new Map<string, Pending>();
  const runs = new Set<Promise<void>>();

  // One build at a time per match; a change during a build makes one more after it. The promise
  // resolves when the last of them is done.
  function run(matchId: string): Promise<void> {
    // A build at the window's end with no change noted is harmless: it compares and says nothing.
    const state = pending.get(matchId) ?? fresh();
    pending.set(matchId, state);
    if (state.running) {
      state.again = true;
      return state.done;
    }
    state.running = true;
    state.done = (async () => {
      try {
        do await publish(io, matchId, claim(state));
        while (state.again);
      } catch (error) {
        console.error('[smg] match push failed:', error);
      } finally {
        state.running = false;
        // Own targets noted meanwhile wait for the build at the window's end.
        if (state.own === null) pending.delete(matchId);
      }
    })();
    return state.done;
  }

  function start(matchId: string): void {
    const done = run(matchId).finally(() => runs.delete(done));
    runs.add(done);
  }

  const capped = perKeyAtMost(windowMs, start);

  return {
    changed(matchId, change) {
      const state = pending.get(matchId) ?? fresh();
      pending.set(matchId, state);
      state.own = merge(state.own, targetsOf(change));
      if (AT_ONCE.has(change.why)) start(matchId);
      else capped(matchId);
    },
    built: (matchId) => pending.get(matchId)?.done ?? Promise.resolve(),
    async idle() {
      while (runs.size > 0) await Promise.all([...runs]);
    },
  };
}
