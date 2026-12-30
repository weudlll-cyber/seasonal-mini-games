/**
 * @file   apps/server/src/realtime/roundOut.ts
 * @module server/realtime
 * @brief  A round's frames out: events, frame counters and view pushes, per audience.
 *
 * Responsibility: what the gateway sends for a committed batch and for a phased round's release
 *                 (06 §4.4; live-loads note, section 11). The room's frame (merged over the
 *                 room window) carries the events' public forms, its counter and the push of the
 *                 spectator view, built once for everyone in the room. A roster player's own
 *                 frame carries their own events, their own counter and the push of their own
 *                 view, built per connected player: the one sent at the commit holds their own
 *                 events at once, the one at the room's frame what changed in their view since
 *                 (the log, the board, the roster); a player nobody listens for is not built
 *                 (their next frame then carries every part). The host's frame carries the host
 *                 events and a counter. A phased round's room and host frames come from its
 *                 delayed room, its committed batches send only the own frames. Every frame
 *                 names players by their number in the match (T104). What a batch that ends the
 *                 round sends waits for the end's steps (the series' next step, the match's push
 *                 with the standings and series state, ../round/roundEnd): the result is the
 *                 match's last news of the round, never ahead of it.
 * Depends on:     socket.io (types), ../match/play, ../match/publicIds, ../round/liveRound,
 *                 ./roomFrames
 * Used by:        ./gateway
 * Spec:           docs/spec/06-data-model-api-realtime.md §4.4; docs/spec/04-software-architecture.md §4.8
 */
import type { Server } from 'socket.io';

import type { Play } from '../match/play.js';
import { toPublic, type Numbers } from '../match/publicIds.js';
import type { LiveRound } from '../round/liveRound.js';
import type { RoomFrame } from './roomFrames.js';

export type PlayNamespace = ReturnType<Server['of']>;
type Committed = Parameters<Parameters<Play['rounds']['onCommitted']>[0]>;
type ReleasedOf = Parameters<Parameters<Play['rounds']['onReleased']>[0]>;
type View = Readonly<Record<string, unknown>>;

const viewOf = (round: LiveRound, key: string | null): View => round.view(key) as View;

// A player's own frames: only for those with a socket in their own room.
const listening = (play: PlayNamespace, round: LiveRound, key: string): boolean =>
  play.adapter.rooms.has(`match:${round.matchId}:player:${key}`);

// The room's frame as it goes out (after the merge): the events, the counter and the push of the
// spectator view, then each connected player's view changes. A finished round's view is
// the room's alone, so the players' views are not built.
export function roomOut(
  play: PlayNamespace,
  match: Play,
): (matchId: string, frame: RoomFrame, round: LiveRound) => void {
  return (matchId, frame, round) => {
    const numbers = match.numbers.of(matchId);
    const view = viewOf(round, null);
    play.to(`match:${matchId}`).emit('events', { ...frame, ...round.push.nextRoom(view, numbers) });
    if (view.role === 'result') return;
    for (const key of round.rosterKeys()) {
      if (!listening(play, round, key)) {
        round.push.forgetOwn(key);
        continue;
      }
      ownOut(play, round, key, { events: [], numbers });
    }
  };
}

// One own frame for a player, unless it would say nothing.
function ownOut(
  play: PlayNamespace,
  round: LiveRound,
  key: string,
  sent: { readonly events: readonly unknown[]; readonly numbers: Numbers },
): void {
  const { events, numbers } = sent;
  const stamp = round.push.nextOwn(key, viewOf(round, key), events.length > 0, numbers);
  if (stamp === null) return;
  play
    .to(`match:${round.matchId}:player:${key}`)
    .emit('events', { roundId: round.id, events: toPublic(events, numbers), ...stamp });
}

function hostOut(play: PlayNamespace, round: LiveRound, host: readonly unknown[], n: Numbers) {
  if (host.length === 0) return;
  play
    .to(`match:${round.matchId}:host`)
    .emit('events', { roundId: round.id, events: toPublic(host, n), ...round.push.nextHost() });
}

// One committed batch out: the room's public frame (merged), each player's own events and the
// host's events; after the match's push when the batch ends the round (../round/roundEnd).
export function sendCommitted(
  play: PlayNamespace,
  toRoom: (matchId: string, frame: RoomFrame, round: LiveRound) => void,
  match: Play,
  c: { round: Committed[0]; events: Committed[1]; how: Committed[2] },
): void {
  match.rounds.afterEnd(c.round.id, () => {
    deliver(play, toRoom, match, c);
  });
}

function deliver(
  play: PlayNamespace,
  toRoom: (matchId: string, frame: RoomFrame, round: LiveRound) => void,
  match: Play,
  c: { round: Committed[0]; events: Committed[1]; how: Committed[2] },
): void {
  const { round, events, how } = c;
  const frames = round.frames(events, how.held);
  // Players by their number in the match, never by account id (T104).
  const numbers = match.numbers.of(round.matchId);
  const s = events.at(-1)?.seq ?? 0;
  // Released Frost events repeat earlier seqs: `late` tells the client they are no gap. A
  // phased round's room hears nothing here: its delayed room sends (04 §4.8 rule 5).
  if (!round.phased) {
    const room = { roundId: round.id, s, events: toPublic(frames.room, numbers) };
    toRoom(round.matchId, how.late ? { ...room, late: true } : room, round);
  }
  for (const [key, own] of frames.players) {
    if (listening(play, round, key)) ownOut(play, round, key, { events: own, numbers });
    else round.push.forgetOwn(key);
  }
  hostOut(play, round, frames.host, numbers);
}

// A phased round's room and host frames, once they are one delay old, numbered by the round's
// release sequence (04 §4.8 rule 5).
export function sendReleased(
  play: PlayNamespace,
  toRoom: (matchId: string, frame: RoomFrame, round: LiveRound) => void,
  match: Play,
  r: { round: ReleasedOf[0]; released: ReleasedOf[1] },
): void {
  const { round, released } = r;
  match.rounds.afterEnd(round.id, () => {
    const numbers = match.numbers.of(round.matchId);
    if (released.room.length > 0) {
      const events = toPublic(released.room, numbers);
      toRoom(round.matchId, { roundId: round.id, s: released.rs, events }, round);
    }
    hostOut(play, round, released.host, numbers);
  });
}
