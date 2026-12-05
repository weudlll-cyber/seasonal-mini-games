/**
 * @file   apps/server/src/dev/bots.test.ts
 * @module server/dev
 * @brief  The development bots' draws: a seed gives the same moves (DECISIONS O187).
 *
 * Responsibility: two runs of the bot runner with the same seed make the same guesses at the same
 *                 moments; another seed makes others; a later round of the match has streams of
 *                 its own. The round is a stand-in that records each guess.
 * Depends on:     vitest, ./bots, ../round/liveRound (type)
 * Used by:        the server's unit tests
 * Spec:           docs/spec/09-testing-strategy.md §5
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DevBot } from '@smg/game-sdk';

import type { LiveRound } from '../round/liveRound.js';
import { runBots, seededDraws } from './bots.js';

interface Move {
  readonly key: string;
  readonly at: number;
  readonly action: unknown;
}

// A round that is always open, without a cooldown, and records every guess with the time it came.
function recordingRound(moves: Move[]): LiveRound {
  return {
    status: () => 'open',
    playerView: () => ({}),
    cooldownEndsAt: () => null,
    guess: (key: string, action: unknown) => {
      moves.push({ key, at: Date.now(), action });
      return Promise.resolve();
    },
  } as unknown as LiveRound;
}

// The bot picks a number out of 1 000 from the draws it is given.
const bot: DevBot<unknown> = (_view, pick) => pick(1_000);

// One run: three bots for ten seconds of the (fake) clock.
async function run(seed: Uint8Array, roundIndex: number): Promise<readonly Move[]> {
  const moves: Move[] = [];
  vi.setSystemTime(0);
  runBots(recordingRound(moves), ['bot-01', 'bot-02', 'bot-03'], bot, {
    draws: seededDraws(seed, roundIndex),
  });
  await vi.advanceTimersByTimeAsync(10_000);
  // The bots of this run stop with its timers, so they leave the next run's clock alone.
  vi.clearAllTimers();
  return moves;
}

const seedOf = (byte: number) => new Uint8Array(32).fill(byte);

describe('the bots with a seed (O187)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('make the same moves at the same moments in two runs of one seed', async () => {
    const first = await run(seedOf(7), 1);
    const second = await run(seedOf(7), 1);
    expect(first.length).toBeGreaterThan(10);
    expect(second).toEqual(first);
  });

  it('make other moves with another seed, and in another round of the match', async () => {
    const first = await run(seedOf(7), 1);
    expect(await run(seedOf(8), 1)).not.toEqual(first);
    expect(await run(seedOf(7), 2)).not.toEqual(first);
  });
});
