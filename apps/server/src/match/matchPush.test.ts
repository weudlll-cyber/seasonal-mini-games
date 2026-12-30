/**
 * @file   apps/server/src/match/matchPush.test.ts
 * @module server/match
 * @brief  A match's counters: the room's revision, each player's own count, the epoch.
 *
 * Responsibility: the revision goes up by one with each push and only with a push; a part is
 *                 sent once until it changes; a player nobody listens for has every part sent
 *                 again; a forgotten match has a new epoch and counts from zero; an answer
 *                 continues from the counts as they are, with `own` only for a named player.
 * Depends on:     vitest, ./matchPush
 * Spec:           docs/notes/live-loads.md section 13
 */
import type { MatchOwnParts, MatchPublicParts } from '@smg/contracts';
import { describe, expect, it } from 'vitest';

import { MatchPush, MatchPushes } from './matchPush.js';

const numbers = new Map([['acc-a', 'p1']]);
const publicParts = (o: Record<string, unknown> = {}) =>
  ({ status: 'open', connected: ['acc-a'], ...o }) as unknown as MatchPublicParts;
const ownParts = (o: Record<string, unknown> = {}) =>
  ({ youPlayer: true, teamLocked: false, ...o }) as unknown as MatchOwnParts;

describe('MatchPush', () => {
  it('counts only the pushes it makes and sends each part once until it changes', () => {
    const push = new MatchPush();
    expect(push.counters(null)).toEqual({ e: push.epoch, room: 0, own: null });
    const first = push.nextRoom(publicParts(), numbers);
    expect(first).toMatchObject({ ch: 'room', n: 1, set: { status: 'open', connected: ['p1'] } });
    expect(push.nextRoom(publicParts(), numbers)).toBeNull();
    expect(push.counters(null).room).toBe(1);
    const second = push.nextRoom(publicParts({ status: 'closed' }), numbers);
    expect(second).toMatchObject({ n: 2, set: { status: 'closed' } });
    expect(Object.keys(second?.set ?? {})).toEqual(['status']);
  });

  it('counts each player apart, and an answer names the count of its own viewer only', () => {
    const push = new MatchPush();
    push.nextRoom(publicParts(), numbers);
    expect(push.nextOwn('acc-a', ownParts(), numbers)?.n).toBe(1);
    expect(push.nextOwn('acc-a', ownParts(), numbers)).toBeNull();
    expect(push.nextOwn('acc-a', ownParts({ teamLocked: true }), numbers)?.n).toBe(2);
    expect(push.counters('acc-a')).toEqual({ e: push.epoch, room: 1, own: 2 });
    expect(push.counters('acc-b').own).toBe(0);
    expect(push.counters(null).own).toBeNull();
  });

  it('sends every part again to a player nobody listened for', () => {
    const push = new MatchPush();
    push.nextOwn('acc-a', ownParts(), numbers);
    push.forgetOwn('acc-a');
    const again = push.nextOwn('acc-a', ownParts(), numbers);
    expect(Object.keys(again?.set ?? {}).sort()).toEqual(['teamLocked', 'youPlayer']);
    expect(again?.n).toBe(2);
  });

  it('starts a new epoch when the record of a match was forgotten', () => {
    const pushes = new MatchPushes();
    const before = pushes.of('m1');
    before.nextRoom(publicParts(), numbers);
    expect(pushes.of('m1')).toBe(before);
    pushes.forget('m1');
    const after = pushes.of('m1');
    expect(after.epoch).not.toBe(before.epoch);
    expect(after.counters(null).room).toBe(0);
  });
});
