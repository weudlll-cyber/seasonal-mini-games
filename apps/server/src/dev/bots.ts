/**
 * @file   apps/server/src/dev/bots.ts
 * @module server/dev
 * @brief  Development bots that play a running round like people: each guesses when its
 *         cooldown has ended, after a human-like pause.
 *
 * Responsibility: per bot one timer at a time (no global tick, like the players it stands
 *                 in for): wait until the round is open and the bot's cooldown is over, add a
 *                 pause of 200–1 500 ms (09 §5), ask the game's bot for its next action from
 *                 the bot's own player view, and send it through the round's queue like any
 *                 guess; `delayMs` more after each guess slows the bots below the round's
 *                 cooldown (a busy round for the screenshots, T154). A bot stops when it has
 *                 nothing to do or the round is over. In a phased game's Quick Test (09 §4.2)
 *                 the bots draw from their seeded `plan` and make their first move at a seeded
 *                 time after the opening. With `draws` from `seededDraws` (a Quick Test's seed,
 *                 development only) every pick and pause of a bot is a stream of the seed, so two
 *                 runs of the same seed make the same moves; without, chance decides, as in every
 *                 real round (DECISIONS O187).
 * Depends on:     node:crypto, @smg/game-sdk (DevBot, crypto), ../round/liveRound
 * Used by:        ./quickTest
 * Spec:           docs/spec/09-testing-strategy.md §5; docs/spec/11-roadmap.md (Quick Test)
 */
import { randomInt } from 'node:crypto';

import type { DevBot } from '@smg/game-sdk';
import { roundRng } from '@smg/game-sdk/crypto';

import type { LiveRound } from '../round/liveRound.js';

const PAUSE_MS = 200;
const PAUSE_SPREAD = 1_301;
// A round that is not open yet: the bot looks again after this long.
const RELOOK_MS = 250;

// A phased game's Quick Test (09 §4.2): each bot's seeded draws, and when it first moves.
export interface BotPlan {
  readonly pick: (key: string) => (n: number) => number;
  readonly firstAfterMs: (key: string) => number;
}

// The draws of a bot's turns: its picks and the pauses between its moves.
export interface BotDraws {
  readonly pick: (key: string) => (n: number) => number;
  readonly pause: (key: string) => () => number;
}

// Real chance, as for every real round and a Quick Test without a seed.
export const CHANCE: BotDraws = {
  pick: () => (n) => randomInt(n),
  pause: () => () => PAUSE_MS + randomInt(PAUSE_SPREAD),
};

// Draws that a seed decides (development only): a bot's picks and pauses are two streams of its
// own under the round's index, so the same seed gives the same guesses and choices in the same
// order whatever the other bots do (the compare capture and the owner's preview matches use one
// fixed seed). The streams go on from turn to turn, so a bot does not repeat its first draw.
export function seededDraws(seed: Uint8Array, roundIndex: number): BotDraws {
  const streams = new Map<string, { nextInt: (exclusiveMax: number) => number }>();
  const stream = (key: string, part: string) => {
    const id = `${key}/${part}`;
    const found = streams.get(id);
    if (found !== undefined) return found;
    const made = roundRng(seed).child('quicktest', 'bots', String(roundIndex), key, part);
    streams.set(id, made);
    return made;
  };
  return {
    pick: (key) => (n) => stream(key, 'pick').nextInt(n),
    pause: (key) => () => PAUSE_MS + stream(key, 'pause').nextInt(PAUSE_SPREAD),
  };
}

export function runBots(
  round: LiveRound,
  keys: readonly string[],
  bot: DevBot<unknown>,
  options: {
    readonly delayMs?: number;
    readonly plan?: BotPlan;
    readonly draws?: BotDraws;
  } = {},
): void {
  const { delayMs = 0, plan, draws = CHANCE } = options;
  const started = new Set<string>();
  // A bot never keeps the process alive; after shutdown its round refuses it anyway.
  const later = (key: string, ms: number): void => {
    setTimeout(() => {
      turn(key);
    }, ms).unref();
  };
  const turn = (key: string): void => {
    const status = round.status();
    if (status === 'ended' || status === 'aborted') return;
    const view = round.playerView(key);
    if (view === null) {
      // Not open yet: look again shortly.
      later(key, RELOOK_MS);
      return;
    }
    // A phased round: the bot's first move comes at its own time inside the entry window.
    if (plan !== undefined && !started.has(key)) {
      started.add(key);
      later(key, plan.firstAfterMs(key));
      return;
    }
    const wait = Math.max(0, (round.cooldownEndsAt(key) ?? 0) - Date.now());
    if (wait > 0) {
      later(key, wait + draws.pause(key)());
      return;
    }
    const action = bot(view, plan?.pick(key) ?? draws.pick(key));
    if (action === null) return;
    void round.guess(key, action).then(() => {
      later(key, delayMs + draws.pause(key)());
    });
  };
  for (const key of keys) later(key, draws.pause(key)());
}
