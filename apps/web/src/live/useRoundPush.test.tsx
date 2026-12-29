// @vitest-environment jsdom
/**
 * @file   apps/web/src/live/useRoundPush.test.tsx
 * @module web/live
 * @brief  The round hook applies what the server pushes and loads only when it must.
 *
 * Responsibility: frames in order change the state with no request; a counter that jumps makes
 *                 one load; a frame already held is ignored; frames before the first answer wait
 *                 for it; a reconnect forgets the counters and loads; Frost's late frame and the
 *                 round's end (the room's whole view) apply as any frame with no load; a frame of
 *                 the next round before the held round's end is one load, after it none; an
 *                 explicit load works.
 * Depends on:     vitest, @testing-library/react, ./useRound (with ../shell/http and ./socket
 *                 replaced)
 * Spec:           docs/notes/live-loads.md sections 11, 12; docs/spec/09-testing-strategy.md §2
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useRound } from './useRound.js';

// Each request waits until the test answers it; the socket's handlers are kept to call.
const waiting: ((v: unknown) => void)[] = [];
let requests = 0;
const handlers = new Map<string, (arg?: unknown) => void>();
vi.mock('../shell/http.js', () => ({
  api: () => {
    requests += 1;
    return new Promise((resolve) => {
      waiting.push(resolve);
    });
  },
}));
vi.mock('./socket.js', () => ({
  gameSocket: () => ({
    on: (name: string, f: (arg?: unknown) => void) => handlers.set(name, f),
    off: () => undefined,
  }),
}));

const counters = (o: Record<string, unknown> = {}) => ({
  e: 'e1',
  room: 0,
  own: null,
  host: 0,
  ...o,
});
const answerOf = (seq: number, o: Record<string, unknown> = {}) => ({
  roundId: 'r1',
  status: 'open',
  role: 'spectator',
  frostDelayMs: null,
  roster: [],
  game: { log: [], ranking: [] },
  seq,
  frames: counters(),
  ...o,
});
const frame = (ch: string, n: number, view?: unknown, more: Record<string, unknown> = {}) => ({
  roundId: 'r1',
  ch,
  e: 'e1',
  n,
  ...(ch === 'room' ? { s: 1 } : {}),
  events: [],
  ...(view === undefined ? {} : { view }),
  ...more,
});
const push = (seq: number, set: Record<string, unknown>) => ({ seq, set });
const send = (f: unknown): void => {
  act(() => {
    handlers.get('events')?.(f);
  });
};
async function answerNext(a: unknown): Promise<void> {
  await act(async () => {
    waiting.shift()?.(a);
    await Promise.resolve();
  });
}
async function mounted(a: unknown = answerOf(1)) {
  const hook = renderHook(() => useRound('r1'));
  await answerNext(a);
  return hook;
}

afterEach(() => {
  waiting.length = 0;
  requests = 0;
  handlers.clear();
});

describe('a pushed frame', () => {
  it('in order changes the state and asks for nothing', async () => {
    const { result } = await mounted();
    expect(requests).toBe(1);
    send(frame('room', 1, push(2, { 'game.log': ['a'] })));
    send(frame('room', 2, push(3, { status: 'ended', 'game.ranking': ['x'] })));
    expect(result.current.state).toMatchObject({ seq: 3, status: 'ended' });
    expect(result.current.state?.game).toEqual({ log: ['a'], ranking: ['x'] });
    expect(requests).toBe(1);
  });

  it('already held is ignored', async () => {
    const { result } = await mounted(answerOf(4, { frames: counters({ room: 3 }) }));
    send(frame('room', 3, push(9, { status: 'ended' })));
    send(frame('room', 2, push(9, { status: 'ended' })));
    expect(result.current.state).toMatchObject({ seq: 4, status: 'open' });
    expect(requests).toBe(1);
  });

  it('that jumps makes one load, and the frames after it wait for the answer', async () => {
    const { result } = await mounted();
    send(frame('room', 3, push(5, { status: 'ended' })));
    send(frame('room', 4, push(6, { status: 'ended' })));
    send(frame('room', 5, push(7, { status: 'ended' })));
    expect(requests).toBe(2);
    expect(result.current.state?.status).toBe('open');
    await answerNext(answerOf(6, { frames: counters({ room: 4 }), status: 'aborted' }));
    // Frame 4 is held by the answer, frame 5 follows it.
    expect(result.current.state).toMatchObject({ seq: 7, status: 'ended' });
    expect(requests).toBe(2);
  });

  it('of another epoch is a gap', async () => {
    await mounted();
    send(frame('room', 1, push(2, {}), { e: 'e2' }));
    expect(requests).toBe(2);
  });

  it('that arrives before the first answer waits for it', async () => {
    const { result } = renderHook(() => useRound('r1'));
    send(frame('room', 1, push(2, { 'game.log': ['old'] })));
    send(frame('room', 2, push(3, { 'game.log': ['new'] })));
    expect(result.current.state).toBeNull();
    await answerNext(answerOf(2, { frames: counters({ room: 1 }) }));
    // Frame 1 is in the answer, frame 2 applies on it.
    expect(result.current.state).toMatchObject({ seq: 3, game: { log: ['new'], ranking: [] } });
    expect(requests).toBe(1);
  });

  it('is Frost late frame like any other', async () => {
    const { result } = await mounted(answerOf(2, { frostDelayMs: 4_000 }));
    send(frame('room', 1, push(2, { 'game.log': ['held'] }), { late: true }));
    expect(result.current.state?.game).toEqual({ log: ['held'], ranking: [] });
    expect(requests).toBe(1);
  });
});

describe('the layers of the view', () => {
  it('a roster player takes the view from own frames only, the events from both', async () => {
    const own = answerOf(1, { role: 'player', frames: counters({ own: 0 }) });
    const { result } = await mounted(own);
    const event = { s: 2, at: 5, event: { type: 'GuessAccepted' } };
    send(frame('room', 1, push(2, { 'game.log': ['room'] }), { events: [event] }));
    expect(result.current.state?.game).toEqual({ log: [], ranking: [] });
    expect(result.current.feed).toEqual([]);
    send(frame('own', 1, push(2, { 'game.log': ['mine'] })));
    expect(result.current.state?.game).toEqual({ log: ['mine'], ranking: [] });
    expect(result.current.feed.map((i) => i.s)).toEqual([2]);
    expect(requests).toBe(1);
  });

  it('the end: the room replaces the view and the own layer is dropped', async () => {
    const own = answerOf(1, { role: 'player', frames: counters({ own: 0 }) });
    const { result } = await mounted(own);
    const whole = {
      seq: 9,
      full: true,
      set: { status: 'ended', role: 'result', roster: [], results: [] },
    };
    send(frame('room', 1, whole));
    expect(result.current.state).toMatchObject({ role: 'result', status: 'ended', seq: 9 });
    expect(result.current.state?.game).toBeUndefined();
    send(frame('own', 1, push(10, { 'game.log': ['late own'] })));
    expect(result.current.state?.game).toBeUndefined();
    expect(requests).toBe(1);
  });

  it('an own frame a spectator holds no counter for is a gap', async () => {
    await mounted();
    send(frame('own', 1, push(2, {})));
    expect(requests).toBe(2);
  });
});

describe('the round’s end and the next round', () => {
  it('needs no load: the result frame ends the state', async () => {
    const { result } = await mounted();
    const set = { status: 'ended', role: 'result', roster: [] };
    send(frame('room', 1, { seq: 9, full: true, set }));
    expect(result.current.state).toMatchObject({ status: 'ended', role: 'result' });
    expect(requests).toBe(1);
  });

  it('a frame of the next round before the result of this one is a gap: one load', async () => {
    const { result } = await mounted();
    const next = { ...frame('room', 1, push(2, { status: 'countdown' })), roundId: 'r2' };
    send(next);
    send({ ...next, n: 2 });
    expect(requests).toBe(2);
    expect(result.current.state?.status).toBe('open');
    await answerNext(
      answerOf(8, { status: 'ended', role: 'result', frames: counters({ room: 3 }) }),
    );
    expect(result.current.state).toMatchObject({ status: 'ended', seq: 8 });
    expect(requests).toBe(2);
  });

  it('a frame of the next round after the result of this one asks for nothing', async () => {
    await mounted(answerOf(1, { status: 'ended', role: 'result' }));
    send({ ...frame('room', 1, push(2, { status: 'countdown' })), roundId: 'r2' });
    expect(requests).toBe(1);
  });
});

describe('the loads that stay', () => {
  it('a reconnect forgets the counters and loads, frames waiting for the answer', async () => {
    const { result } = await mounted();
    act(() => {
      handlers.get('connect')?.();
    });
    expect(requests).toBe(2);
    send(frame('room', 1, push(5, { status: 'ended' })));
    expect(result.current.state?.status).toBe('open');
    await answerNext(answerOf(4, { frames: counters({ room: 0 }) }));
    expect(result.current.state).toMatchObject({ status: 'ended', seq: 5 });
  });

  it('an explicit load takes the newer state and its counters', async () => {
    const { result } = await mounted();
    void result.current.reload();
    expect(requests).toBe(2);
    await answerNext(answerOf(7, { frames: counters({ room: 6 }) }));
    send(frame('room', 7, push(8, { status: 'ended' })));
    expect(result.current.state).toMatchObject({ seq: 8, status: 'ended' });
    expect(requests).toBe(2);
  });

  it('a roster that arrives after the answer (created, then frozen) loads once for the names', async () => {
    const created = answerOf(1, { status: 'created', names: {} });
    const { result } = await mounted(created);
    const roster = [{ playerKey: 'p2' }, { playerKey: 'p3' }];
    send(frame('room', 1, push(2, { status: 'open', roster })));
    expect(requests).toBe(2);
    // A frame meanwhile waits for the answer, which holds the names; the log line shows one.
    send(frame('room', 2, push(3, { 'game.log': [{ playerKey: 'p3' }] })));
    const names = { p2: 'dev-player-2', p3: 'dev-player-3' };
    await answerNext(answerOf(2, { roster, names, frames: counters({ room: 1 }) }));
    expect(result.current.state).toMatchObject({ seq: 3, names });
    // Later frames with a roster nobody new joined ask for nothing.
    send(frame('room', 3, push(4, { roster })));
    expect(requests).toBe(2);
  });
});
