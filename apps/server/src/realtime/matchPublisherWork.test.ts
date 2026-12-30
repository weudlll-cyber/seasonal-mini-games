/**
 * @file   apps/server/src/realtime/matchPublisherWork.test.ts
 * @module server/realtime
 * @brief  The match's pushes: own parts, numbers, epoch and gaps, windows and failures.
 *
 * Responsibility: a player's own parts go only to that player (everyone who listens at a
 *                 round's start, the one who left or was removed); players are named by number in
 *                 everything pushed; a closed match's record is forgotten, so a page holding the
 *                 old epoch sees a gap; a page tells the next, a held and a missed push apart;
 *                 changes in one window fold into one build, builds of a match never overlap, a
 *                 failed build counts nothing.
 * Depends on:     vitest, @smg/contracts, ../match/matchPush, ../../test/matchWorldKit
 * Spec:           docs/notes/live-loads.md section 13; docs/spec/06-data-model-api-realtime.md §4.2
 */
import { stepMatch, type MatchPushView } from '@smg/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ID, numbers, ownOf, publicOf, settle, setup, world } from '../../test/matchWorldKit.js';
import { MatchPushes } from '../match/matchPush.js';
import { matchPublisher } from './matchPublisher.js';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('a player own parts', () => {
  it('go at a round start to every player who listens, and to nobody else', async () => {
    const w = world();
    w.connected = ['acc-a', 'acc-b', 'acc-c'];
    w.listening = new Set(['acc-a', 'acc-b']);
    const { sent, publisher, pushes } = setup(w);
    w.locked.add('acc-a');
    publisher.changed(ID, { why: 'started' });
    await settle(publisher);
    expect(sent.own.map((o) => o.key).sort()).toEqual(['acc-a', 'acc-b']);
    expect(sent.own.find((o) => o.key === 'acc-a')?.push).toMatchObject({
      ch: 'own',
      n: 1,
      set: { you: 'p1', youPlayer: true, teamLocked: true, myPrefs: null },
    });
    // Nothing of a player's own goes into the room's push.
    for (const p of sent.room) expect(Object.keys(p.set)).not.toContain('teamLocked');
    // A player nobody listens for is not counted.
    expect(pushes.of(ID).counters('acc-c').own).toBe(0);
    // A later change that changes no own part sends no own push.
    publisher.changed(ID, { why: 'started' });
    await settle(publisher);
    expect(sent.own).toHaveLength(2);
  });

  it('go to the player who left or was removed, alone', async () => {
    const w = world();
    const { sent, publisher } = setup(w);
    w.players = w.players.filter((p) => p.playerKey !== 'acc-b');
    publisher.changed(ID, { why: 'kicked', who: 'acc-b' });
    await settle(publisher);
    expect(sent.own).toHaveLength(1);
    expect(sent.own[0]).toMatchObject({
      key: 'acc-b',
      push: { set: { you: 'p2', youPlayer: false, teamLocked: false, myPrefs: null } },
    });
  });

  it('name players by their number in everything pushed', async () => {
    const w = world();
    const { sent, publisher } = setup(w);
    w.standings = [{ playerKey: 'acc-a', points: 3 }];
    publisher.changed(ID, { why: 'ended' });
    await settle(publisher);
    publisher.changed(ID, { why: 'started' });
    await settle(publisher);
    const text = JSON.stringify([sent.room, sent.own.map((o) => o.push)]);
    expect(text).not.toContain('acc-');
    expect(text).toContain('p1');
  });
});

describe('the count and the epoch', () => {
  it('show a page that holds the old epoch a gap once the record was forgotten', async () => {
    const w = world();
    const { sent, publisher, answer } = setup(w);
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    const held = answer('acc-a');
    w.status = 'closed';
    publisher.changed(ID, { why: 'closed' });
    await settle(publisher);
    const last = sent.room.at(-1) as MatchPushView;
    expect(stepMatch(held, last).kind).toBe('apply');
    const fresh = answer('acc-a');
    expect(fresh.frames.e).not.toBe(held.frames.e);
    expect(fresh.frames.room).toBe(0);
    expect(stepMatch(held, { ...last, e: fresh.frames.e }).kind).toBe('gap');
  });

  it('are judged by the page: next, held, missed, and an own push it holds no count for', async () => {
    const w = world();
    const { sent, publisher, answer } = setup(w);
    const held = answer('acc-a');
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    w.connected.push('acc-b');
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    const [first, second] = sent.room as [MatchPushView, MatchPushView];
    expect(stepMatch(held, second).kind).toBe('gap');
    const next = stepMatch(held, first);
    expect(next.kind).toBe('apply');
    if (next.kind !== 'apply') return;
    expect(stepMatch(next.match, first).kind).toBe('stale');
    expect(stepMatch(next.match, second).kind).toBe('apply');
    const guest = answer(null);
    expect(stepMatch(guest, { ch: 'own', e: guest.frames.e, n: 1, set: {} }).kind).toBe('gap');
  });
});

describe('the match publisher under load', () => {
  it('folds the changes of a window into one build and never builds a match twice at once', async () => {
    const w = world();
    const gate: { open: () => void } = { open: () => undefined };
    const seen = { builds: 0, now: 0, most: 0 };
    const sent: MatchPushView[] = [];
    const publisher = matchPublisher(
      {
        source: {
          publicParts: async () => {
            seen.builds += 1;
            seen.now += 1;
            seen.most = Math.max(seen.most, seen.now);
            if (seen.builds === 1) await new Promise<void>((r) => (gate.open = r));
            seen.now -= 1;
            return { code: 'ABC123', row: null, parts: publicOf(w) };
          },
          ownParts: () => Promise.resolve(ownOf(w, null)),
          numbers: () => Promise.resolve(numbers),
          connected: () => [],
          listening: () => false,
        },
        sink: { room: (_id, p) => sent.push(p), own: () => undefined },
        pushes: new MatchPushes(),
      },
      1_000,
    );
    publisher.changed(ID, { why: 'joined', who: 'acc-b' });
    for (let i = 0; i < 5; i += 1) {
      w.connected = [...w.connected, `acc-${String(i)}`];
      publisher.changed(ID, { why: 'presence' });
    }
    await vi.advanceTimersByTimeAsync(1_000);
    expect(seen.builds).toBe(1);
    gate.open();
    await settle(publisher);
    // One build for the first change, one after it for all that came meanwhile.
    expect(seen.builds).toBe(2);
    expect(seen.most).toBe(1);
    expect(sent.map((p) => p.n)).toEqual([1]);
  });
});

describe('a round’s end', () => {
  it('is built at once inside the window, with the standings and the series, and `built` tells when', async () => {
    const w = world();
    const { sent, publisher } = setup(w);
    publisher.changed(ID, { why: 'presence' });
    w.round = { id: 'r1', status: 'ended' };
    w.standings = [{ playerKey: 'acc-a', points: 10 }];
    w.series = { rounds: 3, played: 1, nextAt: 5_000 };
    publisher.changed(ID, { why: 'ended' });
    // No timer is advanced: the window of the first change does not hold the end back.
    await publisher.built(ID);
    const last = sent.room.at(-1);
    expect(Object.keys(last?.set ?? {})).toEqual(
      expect.arrayContaining(['round', 'series', 'standings']),
    );
    expect(last?.set.series).toEqual({ rounds: 3, played: 1, nextAt: 5_000 });
    // The presence build was under way: the end is the build after it, one more push.
    expect(sent.room.map((p) => p.n)).toEqual([1, 2]);
  });

  it('says nothing was built when nothing changed, and does not wait for a quiet match', async () => {
    const { sent, publisher } = setup(world());
    await publisher.built(ID);
    expect(sent.room).toHaveLength(0);
  });
});

describe('a build that fails', () => {
  it('counts nothing for a build that fails, and the next change carries what it missed', async () => {
    const w = world();
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { sent, publisher, pushes } = setup(w);
    const record = pushes.of(ID);
    const room = vi.spyOn(record, 'nextRoom').mockImplementationOnce(() => {
      throw new Error('database gone');
    });
    w.connected.push('acc-b');
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    expect(log).toHaveBeenCalled();
    expect(sent.room).toHaveLength(0);
    expect(record.counters(null).room).toBe(0);
    room.mockRestore();
    publisher.changed(ID, { why: 'presence' });
    await settle(publisher);
    expect(sent.room).toHaveLength(1);
    expect(sent.room[0]?.set.connected).toEqual(['p1', 'p2']);
    log.mockRestore();
  });
});
