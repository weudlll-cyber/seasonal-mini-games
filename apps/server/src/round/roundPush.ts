/**
 * @file   apps/server/src/round/roundPush.ts
 * @module server/round
 * @brief  A round's frame counters and view pushes: what each recipient audience is told next.
 *
 * Responsibility: live-loads note, section 11. One per live round. It counts the frames sent on
 *                 each channel (the room's, each roster player's own, the host's) and builds the
 *                 `view` of a frame: the parts of the round view that changed since the last
 *                 frame on that channel, never the whole view again. The room's push comes from
 *                 the spectator view (built once per merged frame, for everyone in the room); a
 *                 roster player's own push comes from their own view (the game's player view:
 *                 their guesses, the log without their own lines, their row of the board, their
 *                 deadlines), so it differs from the room's where a viewer's view differs. The
 *                 views are the round's own (`LiveRound.view`): Frost's cut, a phased round's
 *                 delayed cut and the secrets' end are decided there, so a push never shows more
 *                 than a state answer built at that moment would. Once the round has ended the
 *                 room's push is the whole result view, once (`full`), and an own frame carries
 *                 no view: the room's is everyone's. Players are named by their number in the
 *                 match, as in every frame (T104). The counters are what a state answer reports
 *                 (`counters`), read in the same step as its view.
 * Depends on:     node:crypto, @smg/contracts (parts, shapes), ../match/publicIds
 * Used by:        ./liveRound, ../realtime/gateway
 * Spec:           docs/notes/live-loads.md section 11; docs/spec/06-data-model-api-realtime.md §4.4
 */
import { randomUUID } from 'node:crypto';

import { splitView, type FrameChannel, type FrameCounters, type ViewPush } from '@smg/contracts';

import { toPublic, type Numbers } from '../match/publicIds.js';

type View = Readonly<Record<string, unknown>>;

// What a frame on one channel says about its place: the channel, the epoch and the count.
export interface Stamp {
  readonly ch: FrameChannel;
  readonly e: string;
  readonly n: number;
}

// The parts last sent on a channel, by name, as JSON (equal text is an unchanged part).
type Sent = Map<string, string>;

const RESULT = JSON.stringify('result');

// The push that takes a recipient from what `sent` says it holds to `view`; `sent` is updated.
function pushOf(sent: Sent, view: View, numbers: Numbers): ViewPush {
  const parts = splitView(view);
  const seq = typeof view.seq === 'number' ? view.seq : 0;
  // The first push of a finished round replaces the held view: a result shares few parts with it.
  const full = parts.role === 'result' && sent.get('role') !== RESULT;
  if (full) sent.clear();
  const set: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(parts)) {
    const json = (JSON.stringify(value) as string | undefined) ?? 'undefined';
    if (sent.get(name) === json) continue;
    sent.set(name, json);
    set[name] = value;
  }
  const gone = [...sent.keys()].filter((name) => !(name in parts));
  for (const name of gone) sent.delete(name);
  return {
    seq,
    set: toPublic(set, numbers),
    ...(gone.length > 0 && !full ? { gone } : {}),
    ...(full ? { full: true as const } : {}),
  };
}

interface Own {
  n: number;
  readonly sent: Sent;
}

export class RoundPush {
  // A new round object (a recovery) is a new epoch: its counts start again, pages load once.
  readonly epoch = randomUUID().slice(0, 8);
  private roomN = 0;
  private hostN = 0;
  private readonly room: Sent = new Map();
  private readonly own = new Map<string, Own>();

  // The counters a state answer built now is at; `own` only for a roster player's own key.
  counters(ownKey: string | null): FrameCounters {
    const own = ownKey === null ? null : (this.own.get(ownKey)?.n ?? 0);
    return { e: this.epoch, room: this.roomN, own, host: this.hostN };
  }

  // The room's next frame: its stamp and the push of the spectator view (built once, for all).
  nextRoom(view: View, numbers: Numbers): Stamp & { readonly view: ViewPush } {
    this.roomN += 1;
    return { ch: 'room', e: this.epoch, n: this.roomN, view: pushOf(this.room, view, numbers) };
  }

  nextHost(): Stamp {
    this.hostN += 1;
    return { ch: 'host', e: this.epoch, n: this.hostN };
  }

  // Nobody listens for this player: what was last sent is no base any more, so their next own
  // frame carries every part (a page that connects then loads a state answer first).
  forgetOwn(key: string): void {
    this.own.get(key)?.sent.clear();
  }

  // A roster player's next own frame, or null when it would say nothing: no events and no view
  // part changed. The view is the player's own, built by the caller from cached round data.
  nextOwn(
    key: string,
    view: View | null,
    hasEvents: boolean,
    numbers: Numbers,
  ): (Stamp & { readonly view?: ViewPush }) | null {
    let own = this.own.get(key);
    if (own === undefined) {
      own = { n: 0, sent: new Map() };
      this.own.set(key, own);
    }
    // A finished round's view is the room's (one for everybody): the own frame has none.
    const shown = view === null || view.role === 'result' ? null : view;
    const push = shown === null ? null : pushOf(own.sent, shown, numbers);
    const changed = push !== null && (Object.keys(push.set).length > 0 || push.gone !== undefined);
    if (!hasEvents && !changed) return null;
    own.n += 1;
    return { ch: 'own', e: this.epoch, n: own.n, ...(push === null ? {} : { view: push }) };
  }
}
