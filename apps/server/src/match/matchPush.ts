/**
 * @file   apps/server/src/match/matchPush.ts
 * @module server/match
 * @brief  A match's counters and pushes: what each watcher is told next, and the revision.
 *
 * Responsibility: live-loads note, section 13. One per match, in memory, made when the match
 *                 first needs one. It counts the `match` pushes of the room (one count for
 *                 everyone watching, the match's revision: it goes up by one with every push, a
 *                 push carrying every change since the one before) and of each player (their
 *                 own, for the parts only they see) and says which parts changed since the
 *                 last push on a channel: a part is compared by its JSON with what was last
 *                 sent, so a part that did not change is never sent again and a push that would
 *                 say nothing is not made (`null`). The epoch is a short id of this record: a
 *                 server that restarts, or forgets a closed match, makes a new one, so every
 *                 page sees a gap and loads once. The counters are what `GET /matches/:code`
 *                 reports (`counters`). Players are named by their number in the match (T104).
 * Depends on:     node:crypto, @smg/contracts (shapes), ./publicIds
 * Used by:        ./play, ../http/routes/matchDetails, ../realtime/matchPublisher
 * Spec:           docs/notes/live-loads.md section 13; docs/spec/06-data-model-api-realtime.md §4.4
 */
import { randomUUID } from 'node:crypto';

import type { MatchCounters, MatchOwnParts, MatchPublicParts, MatchPushView } from '@smg/contracts';

import { toPublic, type Numbers } from './publicIds.js';

// Why a match changed, and for whom it matters most (`who`, a player key): the reasons of
// live-loads note, section 13. `started` and `kicked`/`left` can change a player's own parts.
export interface MatchChange {
  readonly why:
    | 'joined'
    | 'left'
    | 'kicked'
    | 'presence'
    | 'team'
    | 'created'
    | 'started'
    | 'ended'
    | 'series'
    | 'website'
    | 'admin'
    | 'closed';
  readonly who?: string;
}

type Parts = Readonly<Record<string, unknown>>;

// The parts last sent on a channel, by name, as JSON (equal text is an unchanged part).
type Sent = Map<string, string>;

// What a push says about its place and its content: the channel, the epoch, the count, the parts.
export interface Pushed<K extends 'room' | 'own'> {
  readonly ch: K;
  readonly e: string;
  readonly n: number;
  readonly set: MatchPushView['set'];
}

// The parts of `parts` that differ from `sent`, which is updated; translated to numbers.
function changed(sent: Sent, parts: Parts, numbers: Numbers): MatchPushView['set'] {
  const set: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(parts)) {
    const json = (JSON.stringify(value) as string | undefined) ?? 'undefined';
    if (sent.get(name) === json) continue;
    sent.set(name, json);
    set[name] = value;
  }
  return toPublic(set, numbers);
}

interface Own {
  n: number;
  readonly sent: Sent;
}

export class MatchPush {
  readonly epoch = randomUUID().slice(0, 8);
  private roomN = 0;
  private readonly room: Sent = new Map();
  private readonly own = new Map<string, Own>();

  // The counters an answer built now continues from; `own` for the given player key, else null.
  counters(ownKey: string | null): MatchCounters {
    const own = ownKey === null ? null : (this.own.get(ownKey)?.n ?? 0);
    return { e: this.epoch, room: this.roomN, own };
  }

  // The room's next push: the public parts that changed, or null when none did.
  nextRoom(parts: MatchPublicParts, numbers: Numbers): Pushed<'room'> | null {
    const set = changed(this.room, parts, numbers);
    if (Object.keys(set).length === 0) return null;
    this.roomN += 1;
    return { ch: 'room', e: this.epoch, n: this.roomN, set };
  }

  // Nobody listens for this player: their next own push carries every part.
  forgetOwn(key: string): void {
    this.own.get(key)?.sent.clear();
  }

  // A player's next own push, or null when none of their parts changed.
  nextOwn(key: string, parts: MatchOwnParts, numbers: Numbers): Pushed<'own'> | null {
    let own = this.own.get(key);
    if (own === undefined) {
      own = { n: 0, sent: new Map() };
      this.own.set(key, own);
    }
    const set = changed(own.sent, parts, numbers);
    if (Object.keys(set).length === 0) return null;
    own.n += 1;
    return { ch: 'own', e: this.epoch, n: own.n, set };
  }
}

// The records of the matches this server has pushed for.
export class MatchPushes {
  private readonly byMatch = new Map<string, MatchPush>();

  of(matchId: string): MatchPush {
    let push = this.byMatch.get(matchId);
    if (push === undefined) {
      push = new MatchPush();
      this.byMatch.set(matchId, push);
    }
    return push;
  }

  // A closed match's record leaves memory; a later answer makes a new one (a new epoch).
  forget(matchId: string): void {
    this.byMatch.delete(matchId);
  }
}
