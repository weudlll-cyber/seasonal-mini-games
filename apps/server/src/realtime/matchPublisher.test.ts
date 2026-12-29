/**
 * @file   apps/server/src/realtime/matchPublisher.test.ts
 * @module server/realtime
 * @brief  The match's pushes: each reason of a change counts and carries the right parts.
 *
 * Responsibility: live-loads note section 13, on a fake world with no database and no socket.
 *                 Every reason of a change (joined, left, kicked, presence, team, created,
 *                 started, ended (with the series' state), website, admin, closed) makes one room push with the
 *                 next count (the revision) and exactly the parts it changed; a change that
 *                 changes nothing makes none; after every push the match a page holds (an
 *                 answer, then the pushes in order by the contract's `stepMatch`) equals a fresh
 *                 answer built from the same world, for a player, another player and a guest.
 * Depends on:     vitest, @smg/contracts, ../match/matchPush, ../../test/matchWorldKit
 * Spec:           docs/notes/live-loads.md section 13; docs/spec/06-data-model-api-realtime.md §4.2
 */
import { stepMatch } from '@smg/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ID,
  player,
  settle,
  setup,
  withoutFrames,
  world,
  type World,
} from '../../test/matchWorldKit.js';
import type { MatchChange } from '../match/matchPush.js';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

// A change in the world and what it must push.
const REASONS: { change: MatchChange; make: (w: World) => void; room: string[] }[] = [
  {
    change: { why: 'joined', who: 'acc-c' },
    make: (w) => w.players.push({ playerKey: 'acc-c', name: 'Cy', team: null }),
    room: ['players'],
  },
  {
    change: { why: 'presence', who: 'acc-b' },
    make: (w) => w.connected.push('acc-b'),
    room: ['connected'],
  },
  {
    change: { why: 'team', who: 'acc-b' },
    make: (w) => {
      player(w, 'acc-b').team = 'red';
    },
    room: ['players'],
  },
  {
    change: { why: 'created' },
    make: (w) => {
      w.status = 'open';
      w.round = { id: 'r1', status: 'created' };
    },
    room: ['round', 'status'],
  },
  {
    change: { why: 'started' },
    make: (w) => {
      w.round = { id: 'r1', status: 'countdown' };
      player(w, 'acc-a').team = 'blue';
      w.locked.add('acc-a');
    },
    room: ['players', 'round'],
  },
  {
    change: { why: 'ended' },
    // One push carries the round's end, the standings and the series' played and nextAt.
    make: (w) => {
      w.round = { id: 'r1', status: 'ended' };
      w.standings = [{ playerKey: 'acc-a', points: 10 }];
      w.teamStandings = [{ team: 'blue', points: 10 }];
      w.series = { rounds: 3, played: 1, nextAt: 1_000 };
    },
    room: ['round', 'series', 'standings', 'teamStandings'],
  },
  {
    change: { why: 'website' },
    make: (w) => {
      w.showOnWebsite = true;
    },
    room: ['showOnWebsite'],
  },
  {
    change: { why: 'admin' },
    make: (w) => {
      w.standings = [];
    },
    room: ['standings'],
  },
  {
    change: { why: 'kicked', who: 'acc-b' },
    make: (w) => {
      w.players = w.players.filter((p) => p.playerKey !== 'acc-b');
    },
    room: ['players'],
  },
  {
    change: { why: 'closed' },
    make: (w) => {
      w.status = 'closed';
      w.ended = { roundsPlayed: 1 };
    },
    room: ['ended', 'status'],
  },
];

describe('the match publisher, per reason of a change', () => {
  it('counts every reason once and pushes exactly the parts it changed', async () => {
    const w = world();
    const { sent, publisher, pushes } = setup(w);
    // The first push of a match carries every public part (nothing was sent before).
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    expect(sent.room).toHaveLength(1);
    expect(sent.room[0]?.n).toBe(1);
    for (const [i, c] of REASONS.entries()) {
      const before = pushes.of(ID).counters(null).room;
      c.make(w);
      publisher.changed(ID, c.change);
      await settle(publisher);
      const push = sent.room.at(-1);
      expect(sent.room).toHaveLength(i + 2);
      expect(Object.keys(push?.set ?? {}).sort()).toEqual(c.room.sort());
      expect(push?.n).toBe(before + 1);
      // The closed match's record is forgotten after its last push.
      if (c.change.why === 'closed') expect(pushes.of(ID).counters(null).room).toBe(0);
    }
  });
});

describe('a held match', () => {
  it('keeps the held match equal to a fresh answer after every push, for each viewer', async () => {
    const w = world();
    const { sent, publisher, answer } = setup(w);
    // Pages load first, then every change is pushed.
    const holders = ['acc-a', 'acc-b', null].map((viewer) => ({ viewer, held: answer(viewer) }));
    const seen = { room: 0, own: 0 };
    for (const c of REASONS.filter((r) => r.change.why !== 'closed')) {
      c.make(w);
      publisher.changed(ID, c.change);
      await settle(publisher);
      for (const h of holders) {
        for (const p of sent.room.slice(seen.room)) {
          const next = stepMatch(h.held, p);
          expect(next.kind).toBe('apply');
          if (next.kind === 'apply') h.held = next.match;
        }
        for (const o of sent.own.slice(seen.own).filter((x) => x.key === h.viewer)) {
          const next = stepMatch(h.held, o.push);
          expect(next.kind).toBe('apply');
          if (next.kind === 'apply') h.held = next.match;
        }
        expect(withoutFrames(h.held)).toEqual(withoutFrames(answer(h.viewer)));
      }
      seen.room = sent.room.length;
      seen.own = sent.own.length;
    }
  });
});

describe('a change that changes nothing', () => {
  it('pushes nothing when a change changed nothing', async () => {
    const w = world();
    const { sent, publisher, pushes } = setup(w);
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    const revision = pushes.of(ID).counters(null).room;
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    expect(sent.room).toHaveLength(1);
    expect(pushes.of(ID).counters(null).room).toBe(revision);
  });
});
