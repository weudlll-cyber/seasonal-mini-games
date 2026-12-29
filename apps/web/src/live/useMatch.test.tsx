// @vitest-environment jsdom
/**
 * @file   apps/web/src/live/useMatch.test.tsx
 * @module web/live
 * @brief  The match hook watches the room afresh once the viewer joins or leaves, and loads the
 *         match one load at a time.
 *
 * Responsibility: the server takes the viewer's place in the match at the watch, so a viewer
 *                 who joins on the page sends `match.unwatch` and `match.watch` again (and so
 *                 counts as connected, journey 36); the first load and a reload that changes
 *                 nothing send no second watch. Reloads asked for while a load is on its way
 *                 never stack up: one more load follows it. The pushes are in ./useMatchPush.test.
 * Depends on:     vitest, @testing-library/react, ./useMatch (with ../shell/http and ./socket
 *                 replaced)
 * Spec:           docs/spec/02-game-guess-the-number.md §4; docs/spec/06-data-model-api-realtime.md §4.2, §4.5
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useMatch } from './useMatch.js';

let youPlayer = false;
const sent: string[] = [];
const frames = { e: 'e1', room: 0, own: null };
const api = vi.fn((_path: string) => Promise.resolve({ code: 'ABC123', youPlayer, frames }));
vi.mock('../shell/http.js', () => ({
  api: (path: string) => api(path),
  ApiError: class extends Error {},
}));
vi.mock('./socket.js', () => ({
  gameSocket: () => ({ on: () => undefined, off: () => undefined }),
  intent: (t: string) => {
    sent.push(t);
    return Promise.resolve({ ok: true });
  },
}));

beforeEach(() => {
  youPlayer = false;
  sent.length = 0;
  api.mockClear();
});

describe('the match hook', () => {
  it('watches the room again after the viewer joined', async () => {
    const { result } = renderHook(() => useMatch('ABC123'));
    await waitFor(() => {
      expect(result.current.match?.youPlayer).toBe(false);
    });
    await act(() => result.current.reload());
    expect(sent).toEqual(['match.watch']);
    youPlayer = true;
    await act(() => result.current.reload());
    await waitFor(() => {
      expect(sent).toEqual(['match.watch', 'match.unwatch', 'match.watch']);
    });
  });

  it('never has two loads on their way: reloads meanwhile share one load after it', async () => {
    const { result } = renderHook(() => useMatch('ABC123'));
    await waitFor(() => {
      expect(result.current.match).not.toBeNull();
    });
    let answer: () => void = () => undefined;
    api.mockClear();
    api.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = () => {
            resolve({ code: 'ABC123', youPlayer, frames });
          };
        }),
    );
    let all: Promise<unknown> = Promise.resolve();
    act(() => {
      all = Promise.all([1, 2, 3, 4].map(() => result.current.reload()));
    });
    expect(api).toHaveBeenCalledTimes(1);
    await act(async () => {
      answer();
      await all;
    });
    expect(api).toHaveBeenCalledTimes(2);
  });
});
