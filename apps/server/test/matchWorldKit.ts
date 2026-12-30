/**
 * @file   apps/server/test/matchWorldKit.ts
 * @module server/test
 * @brief  A fake match world for the match push tests: no database, no socket.
 *
 * Responsibility: a small world (players, who is connected, the round, standings, series, the
 *                 end, who is team-locked, pre-picks, who listens) with the source the publisher
 *                 reads, a sink that keeps what was pushed, and `answer`, a `GET /matches/:code`
 *                 built from the same world and the same counters, so a test can hold an answer,
 *                 apply the pushes and compare it with a fresh one.
 * Depends on:     @smg/contracts (shapes), ../src/match/matchPush, ../src/match/publicIds,
 *                 ../src/realtime/matchPublisher
 * Used by:        ../src/realtime/matchPublisher.test.ts, ../src/realtime/matchPublisherWork.test.ts
 * Spec:           docs/notes/live-loads.md section 13
 */
import type { MatchPublicParts, MatchPushView } from '@smg/contracts';
import { vi } from 'vitest';

import { MatchPushes } from '../src/match/matchPush.js';
import { toPublic } from '../src/match/publicIds.js';
import { matchPublisher } from '../src/realtime/matchPublisher.js';

export const ID = 'm1';
export const numbers = new Map([
  ['acc-a', 'p1'],
  ['acc-b', 'p2'],
  ['acc-c', 'p3'],
]);

export interface World {
  status: string;
  showOnWebsite: boolean;
  players: { playerKey: string; name: string; team: string | null }[];
  connected: string[];
  round: { id: string; status: string } | null;
  teamStandings: { team: string; points: number }[];
  standings: { playerKey: string; points: number }[];
  series: { rounds: number; played: number; nextAt: number | null } | null;
  ended: { roundsPlayed: number } | null;
  locked: Set<string>;
  prefs: Record<string, unknown>;
  listening: Set<string>;
}

export function world(): World {
  return {
    status: 'lobby',
    showOnWebsite: false,
    players: [
      { playerKey: 'acc-a', name: 'Ann', team: null },
      { playerKey: 'acc-b', name: 'Bob', team: null },
    ],
    connected: ['acc-a'],
    round: null,
    teamStandings: [],
    standings: [],
    series: null,
    ended: null,
    locked: new Set(),
    prefs: {},
    listening: new Set(['acc-a', 'acc-b']),
  };
}

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

// The fake world's plain strings stand for the contract's unions.
export function publicOf(w: World): MatchPublicParts {
  return copy({
    status: w.status,
    showOnWebsite: w.showOnWebsite,
    host: 'Ann',
    players: w.players,
    connected: w.connected,
    round: w.round,
    teamStandings: w.teamStandings,
    standings: w.standings,
    series: w.series,
    ended: w.ended,
  }) as unknown as MatchPublicParts;
}

export function ownOf(w: World, key: string | null) {
  if (key === null || !w.players.some((p) => p.playerKey === key)) {
    return { youPlayer: false, teamLocked: false, myPrefs: null };
  }
  return { youPlayer: true, teamLocked: w.locked.has(key), myPrefs: w.prefs[key] ?? null };
}

export function player(w: World, key: string) {
  const found = w.players.find((p) => p.playerKey === key);
  if (found === undefined) throw new Error(`no player ${key}`);
  return found;
}

export interface Sent {
  room: MatchPushView[];
  own: { key: string; push: MatchPushView }[];
}

export function setup(w: World) {
  const pushes = new MatchPushes();
  const sent: Sent = { room: [], own: [] };
  const source = {
    publicParts: () => Promise.resolve({ code: 'ABC123', row: null, parts: publicOf(w) }),
    ownParts: (_row: null, key: string) => Promise.resolve(ownOf(w, key)),
    numbers: () => Promise.resolve(numbers),
    connected: () => w.connected,
    listening: (_id: string, key: string) => w.listening.has(key),
  };
  const sink = {
    room: (_id: string, push: MatchPushView) => sent.room.push(push),
    own: (_id: string, key: string, push: MatchPushView) => sent.own.push({ key, push }),
  };
  const publisher = matchPublisher({ source, sink, pushes }, 1_000);
  // A GET /matches/:code for a viewer, built from the same world.
  const answer = (viewer: string | null) => {
    const own = ownOf(w, viewer);
    const counters = pushes.of(ID).counters(viewer);
    const details = {
      ...publicOf(w),
      ...own,
      you: viewer === null ? null : (numbers.get(viewer) ?? null),
      frames: { ...counters, own: own.youPlayer ? counters.own : null },
    };
    return toPublic(details, numbers);
  };
  return { pushes, sent, publisher, answer };
}

// The window's end, then every build that was started has finished (fake timers on).
export async function settle(p: ReturnType<typeof setup>['publisher']): Promise<void> {
  await vi.advanceTimersByTimeAsync(1_000);
  await p.idle();
}

export type Answer = ReturnType<ReturnType<typeof setup>['answer']>;
export const withoutFrames = ({ frames: _frames, ...rest }: Answer) => rest;
