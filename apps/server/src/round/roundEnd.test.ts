/**
 * @file   apps/server/src/round/roundEnd.test.ts
 * @module server/round
 * @brief  The order at a round's end: the steps first, then what the round sends, in its order.
 *
 * Responsibility: frames of a round with no end under way go out at once; with an end under way
 *                 they wait for the steps (run one after the other) and keep their order; a step
 *                 that fails is logged and the next runs; steps that never finish hold the frames
 *                 only for the bounded wait; another round is not held.
 * Depends on:     vitest, ./roundEnd
 * Spec:           docs/notes/live-loads.md section 14
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LiveRound } from './liveRound.js';
import { RoundEnd } from './roundEnd.js';

const round = (id: string): LiveRound => ({ id }) as unknown as LiveRound;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the round end order', () => {
  it('sends at once when no end is under way', () => {
    const end = new RoundEnd();
    const log: string[] = [];
    end.after('r1', () => log.push('frame'));
    expect(log).toEqual(['frame']);
  });

  it('runs the steps in order, then the frames in the order they came', async () => {
    const end = new RoundEnd();
    const log: string[] = [];
    end.onEnding(async () => {
      await Promise.resolve();
      log.push('series');
    });
    end.onEnding(async () => {
      await new Promise((r) => setTimeout(r, 50));
      log.push('match');
    });
    end.begin(round('r1'));
    end.after('r1', () => log.push('room'));
    end.after('r1', () => log.push('own'));
    expect(log).toEqual([]);
    await vi.advanceTimersByTimeAsync(60);
    expect(log).toEqual(['series', 'match', 'room', 'own']);
    // Done: the next frame goes out at once again.
    end.after('r1', () => log.push('late'));
    expect(log.at(-1)).toBe('late');
  });
});

describe('the round end order, other rounds and failures', () => {
  it('does not hold another round, and begins a round once', async () => {
    const end = new RoundEnd();
    const steps = vi.fn(() => new Promise<void>((r) => setTimeout(r, 50)));
    end.onEnding(steps);
    end.begin(round('r1'));
    end.begin(round('r1'));
    const log: string[] = [];
    end.after('r2', () => log.push('other'));
    expect(log).toEqual(['other']);
    await vi.advanceTimersByTimeAsync(60);
    expect(steps).toHaveBeenCalledTimes(1);
  });

  it('logs a step that fails and goes on with the next', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const end = new RoundEnd();
    const seen: string[] = [];
    end.onEnding(() => Promise.reject(new Error('database gone')));
    end.onEnding(() => {
      seen.push('match');
      return Promise.resolve();
    });
    end.begin(round('r1'));
    end.after('r1', () => seen.push('room'));
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual(['match', 'room']);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('holds the frames no longer than the wait when a step never finishes', async () => {
    const end = new RoundEnd(1_000);
    end.onEnding(() => new Promise<void>(() => undefined));
    end.begin(round('r1'));
    const log: string[] = [];
    end.after('r1', () => log.push('room'));
    await vi.advanceTimersByTimeAsync(900);
    expect(log).toEqual([]);
    await vi.advanceTimersByTimeAsync(200);
    expect(log).toEqual(['room']);
  });
});
