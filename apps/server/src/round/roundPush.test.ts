/**
 * @file   apps/server/src/round/roundPush.test.ts
 * @module server/round
 * @brief  Frame counters and view pushes: a held view follows its pushes and equals a state answer.
 *
 * Responsibility: the invariant of live-loads note section 11: after every push, the view a page
 *                 holds (a state answer, then the pushes applied in order) equals a fresh view
 *                 of the same viewer, for a spectator (the room's push) and for a roster player
 *                 (their own push, which differs where their view differs); the counters count
 *                 per channel and a page tells next, stale and missed frames apart; a finished
 *                 round is pushed whole once, as the room's, and the own frame then has no view;
 *                 players are named by number; a player nobody listens for has every part sent
 *                 again; the contract's `applyView` handles a game view that appears or goes.
 * Depends on:     vitest, @smg/contracts, ./roundPush
 * Spec:           docs/notes/live-loads.md section 11; docs/spec/06-data-model-api-realtime.md §4.4
 */
import { applyView, frameStep, splitView, type ViewPush } from '@smg/contracts';
import { describe, expect, it } from 'vitest';

import { toPublic } from '../match/publicIds.js';
import { RoundPush } from './roundPush.js';

interface World {
  seq: number;
  status: 'open' | 'ended';
  roster: { playerKey: string; guesses: number }[];
  guesses: { by: string; value: number }[];
  hint: string | null;
}

// A small round: everyone sees the roster and the guesses of others (the log), a player also
// their own guesses, which are left out of their log, and the result has none of these parts.
function viewOf(w: World, viewer: string | null): Record<string, unknown> {
  const base = { seq: w.seq, status: w.status, roster: w.roster, ownInactivity: null };
  if (w.status === 'ended') {
    return { ...base, role: 'result', game: { secret: 7, guesses: w.guesses } };
  }
  const game = { log: w.guesses.filter((g) => g.by !== viewer), hint: w.hint };
  if (viewer === null) return { ...base, role: 'spectator', game };
  const own = w.guesses.filter((g) => g.by === viewer);
  return { ...base, role: 'player', game: { ...game, guesses: own } };
}

function world(): World {
  return {
    seq: 1,
    status: 'open',
    roster: [
      { playerKey: 'acc-a', guesses: 0 },
      { playerKey: 'acc-b', guesses: 0 },
    ],
    guesses: [],
    hint: null,
  };
}

function guess(w: World, by: string, value: number): void {
  w.seq += 1;
  w.guesses.push({ by, value });
  const row = w.roster.find((r) => r.playerKey === by);
  if (row !== undefined) row.guesses += 1;
}

const numbers = new Map([
  ['acc-a', 'p1'],
  ['acc-b', 'p2'],
]);

// A state answer names players by number (T104).
const asNumbers = (v: unknown): unknown =>
  toPublic(JSON.parse(JSON.stringify(v)) as unknown, numbers);

// A page's held view: the state answer's, then each push in order.
function held(w: World, viewer: string | null) {
  return { view: asNumbers(viewOf(w, viewer)) as Record<string, unknown>, n: 0 };
}
function take(
  h: { view: Record<string, unknown>; n: number },
  push: ViewPush | undefined,
  n: number,
) {
  expect(frameStep({ e: 'x', n: h.n }, { e: 'x', n })).toBe('apply');
  h.view = push === undefined ? h.view : applyView(h.view, push);
  h.n = n;
}

describe('RoundPush', () => {
  it('keeps a spectator and a player equal to a state answer after every push', () => {
    const w = world();
    const push = new RoundPush();
    const spectator = held(w, null);
    const player = held(w, 'acc-a');
    const steps: [string, number][] = [
      ['acc-a', 5],
      ['acc-b', 9],
      ['acc-b', 3],
      ['acc-a', 6],
    ];
    for (const [by, value] of steps) {
      guess(w, by, value);
      const room = push.nextRoom(viewOf(w, null), numbers);
      take(spectator, room.view, room.n);
      const own = push.nextOwn('acc-a', viewOf(w, 'acc-a'), false, numbers);
      expect(own).not.toBeNull();
      take(player, own?.view, own?.n ?? 0);
      expect(spectator.view).toEqual(asNumbers(viewOf(w, null)));
      expect(player.view).toEqual(asNumbers(viewOf(w, 'acc-a')));
    }
  });

  it('sends only the parts that changed and says nothing when nothing did', () => {
    const w = world();
    const push = new RoundPush();
    push.nextRoom(viewOf(w, null), numbers);
    guess(w, 'acc-b', 4);
    const room = push.nextRoom(viewOf(w, null), numbers);
    expect(Object.keys(room.view.set).sort()).toEqual(['game.log', 'roster']);
    expect(room.view.seq).toBe(2);
    // The room's frame always goes (events, seq); an own frame without news is not sent.
    expect(push.nextOwn('acc-a', viewOf(w, 'acc-a'), false, numbers)).not.toBeNull();
    expect(push.nextOwn('acc-a', viewOf(w, 'acc-a'), false, numbers)).toBeNull();
    // With events it goes even when no part changed, and counts.
    expect(push.nextOwn('acc-a', viewOf(w, 'acc-a'), true, numbers)?.n).toBe(2);
  });
});

describe('RoundPush counters', () => {
  it('counts per channel and per player, and a state answer continues from the counts', () => {
    const w = world();
    const push = new RoundPush();
    expect(push.counters('acc-a')).toEqual({ e: push.epoch, room: 0, own: 0, host: 0 });
    expect(push.counters(null).own).toBeNull();
    push.nextRoom(viewOf(w, null), numbers);
    push.nextRoom(viewOf(w, null), numbers);
    push.nextOwn('acc-a', viewOf(w, 'acc-a'), true, numbers);
    push.nextHost();
    expect(push.counters('acc-a')).toMatchObject({ room: 2, own: 1, host: 1 });
    expect(push.counters('acc-b')).toMatchObject({ room: 2, own: 0, host: 1 });
    expect(push.nextHost()).toMatchObject({ ch: 'host', n: 2 });
  });

  it('tells the next frame, one held already and a gap apart', () => {
    const at = { e: 'a', n: 4 };
    expect(frameStep(at, { e: 'a', n: 5 })).toBe('apply');
    expect(frameStep(at, { e: 'a', n: 4 })).toBe('stale');
    expect(frameStep(at, { e: 'a', n: 2 })).toBe('stale');
    expect(frameStep(at, { e: 'a', n: 6 })).toBe('gap');
    // Another epoch (the round was recovered) and nothing held yet are gaps too.
    expect(frameStep(at, { e: 'b', n: 5 })).toBe('gap');
    expect(frameStep(null, { e: 'a', n: 1 })).toBe('gap');
  });
});

describe('RoundPush end and absence', () => {
  it('pushes a finished round whole once and gives the own frame no view', () => {
    const w = world();
    const push = new RoundPush();
    const spectator = held(w, null);
    const player = held(w, 'acc-a');
    guess(w, 'acc-a', 7);
    take(spectator, push.nextRoom(viewOf(w, null), numbers).view, 1);
    take(player, push.nextOwn('acc-a', viewOf(w, 'acc-a'), true, numbers)?.view, 1);
    w.status = 'ended';
    w.seq += 1;
    const end = push.nextRoom(viewOf(w, null), numbers);
    expect(end.view.full).toBe(true);
    // The player's own frame at the end has events and no view; the room's push is theirs too.
    const own = push.nextOwn('acc-a', viewOf(w, 'acc-a'), true, numbers);
    expect(own).not.toBeNull();
    expect(own?.view).toBeUndefined();
    const answer = { ...viewOf(w, 'acc-a'), names: { p1: 'Ann' }, you: 'p1' };
    const next = applyView({ ...player.view, names: { p1: 'Ann' }, you: 'p1' }, end.view);
    expect(next).toEqual(asNumbers(answer));
    // Once the room has the result, a further frame is not full again.
    expect(push.nextRoom(viewOf(w, null), numbers).view.full).toBeUndefined();
  });

  it('names players by their number and sends every part again to a player nobody listened for', () => {
    const w = world();
    const push = new RoundPush();
    guess(w, 'acc-b', 1);
    const first = push.nextOwn('acc-a', viewOf(w, 'acc-a'), false, numbers);
    expect(JSON.stringify(first?.view)).not.toContain('acc-');
    expect(Object.keys(first?.view?.set ?? {}).length).toBeGreaterThan(4);
    expect(push.nextOwn('acc-a', viewOf(w, 'acc-a'), false, numbers)).toBeNull();
    push.forgetOwn('acc-a');
    const again = push.nextOwn('acc-a', viewOf(w, 'acc-a'), false, numbers);
    expect(again?.n).toBe(2);
    expect(Object.keys(again?.view?.set ?? {})).toEqual(Object.keys(first?.view?.set ?? {}));
  });
});

describe('applyView', () => {
  it('splits a game view by its keys and keeps a game that is no object whole', () => {
    expect(splitView({ seq: 3, status: 'open', game: { a: 1, b: 2 } })).toEqual({
      status: 'open',
      'game.a': 1,
      'game.b': 2,
    });
    expect(splitView({ seq: 3, game: null })).toEqual({ game: null });
  });

  it('puts parts on a held view, drops gone parts and builds a game that appears', () => {
    const base = { seq: 1, status: 'created', game: null, names: { p1: 'Ann' } };
    const opened = applyView(base, {
      seq: 2,
      set: { status: 'open', 'game.log': [], 'game.hint': null },
    });
    expect(opened).toEqual({
      seq: 2,
      status: 'open',
      game: { log: [], hint: null },
      names: { p1: 'Ann' },
    });
    const dropped = applyView(opened, { seq: 3, set: {}, gone: ['game.hint'] });
    expect(dropped.game).toEqual({ log: [] });
    // The held view is not changed in place.
    expect(opened.game).toEqual({ log: [], hint: null });
    const whole = applyView(opened, {
      seq: 4,
      set: { status: 'ended', game: { secret: 1 } },
      full: true,
    });
    expect(whole).toEqual({ seq: 4, status: 'ended', game: { secret: 1 }, names: { p1: 'Ann' } });
  });
});
