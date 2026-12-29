// @vitest-environment jsdom
/**
 * @file   apps/web/src/live/useMatchPush.test.tsx
 * @module web/live
 * @brief  The match hook applies what the server pushes and loads only when it must.
 *
 * Responsibility: pushes in order change the match with no request; a count that jumps makes one
 *                 load; a push already held is ignored; a reconnect forgets the counters, watches
 *                 and loads; an explicit load works and its answer replaces the held match.
 * Depends on:     vitest, @testing-library/react, ./useMatch (with ../shell/http and ./socket
 *                 replaced)
 * Spec:           docs/notes/live-loads.md section 13; docs/spec/09-testing-strategy.md §2
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useMatch } from './useMatch.js';

const handlers = new Map<string, (arg?: unknown) => void>();
let room = 0;
let status = 'open';
const api = vi.fn((_path: string) =>
  Promise.resolve({
    code: 'ABC123',
    status,
    youPlayer: false,
    frames: { e: 'e1', room, own: null },
  }),
);
vi.mock('../shell/http.js', () => ({
  api: (path: string) => api(path),
  ApiError: class extends Error {},
}));
vi.mock('./socket.js', () => ({
  gameSocket: () => ({
    on: (name: string, f: (arg?: unknown) => void) => handlers.set(name, f),
    off: () => undefined,
  }),
  intent: () => Promise.resolve({ ok: true }),
}));

const push = (n: number, set: Record<string, unknown>) => ({
  code: 'ABC123',
  ch: 'room',
  e: 'e1',
  n,
  set,
});
const send = (p: unknown): void => {
  act(() => {
    handlers.get('match')?.(p);
  });
};

beforeEach(() => {
  handlers.clear();
  room = 0;
  status = 'open';
  api.mockClear();
});

async function mounted() {
  const hook = renderHook(() => useMatch('ABC123'));
  await waitFor(() => {
    expect(hook.result.current.match).not.toBeNull();
  });
  api.mockClear();
  return hook;
}

describe('the match hook and the pushes', () => {
  it('applies the pushes in order with no request, and ignores one it holds', async () => {
    const { result } = await mounted();
    send(push(1, { status: 'closed' }));
    send(push(2, { connected: ['p1'] }));
    send(push(2, { status: 'open' }));
    expect(result.current.match).toMatchObject({ status: 'closed', connected: ['p1'] });
    expect(api).not.toHaveBeenCalled();
  });

  it('loads once when a push shows a missed one, and goes on from that answer', async () => {
    const { result } = await mounted();
    // The answer is at 3: the push 4 that came meanwhile waited and is the next one.
    room = 3;
    status = 'closed';
    send(push(3, { status: 'lobby' }));
    send(push(4, { connected: ['p0'] }));
    await waitFor(() => {
      expect(result.current.match?.frames.room).toBe(4);
    });
    expect(api).toHaveBeenCalledTimes(1);
    send(push(5, { connected: ['p1'] }));
    expect(result.current.match).toMatchObject({ status: 'closed', connected: ['p1'] });
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('watches and loads again after a reconnect, and an explicit load replaces the match', async () => {
    const { result } = await mounted();
    send(push(1, { status: 'closed' }));
    act(() => {
      handlers.get('connect')?.();
    });
    await waitFor(() => {
      expect(api).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(result.current.match?.status).toBe('open');
    });
    status = 'lobby';
    await act(() => result.current.reload());
    expect(result.current.match?.status).toBe('lobby');
  });
});
