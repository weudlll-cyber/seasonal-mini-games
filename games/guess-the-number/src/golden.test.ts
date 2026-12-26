/**
 * @file   games/guess-the-number/src/golden.test.ts
 * @module games/guess-the-number
 * @brief  The golden run: Guess The Number's draws and events for fixed Quick Test seeds.
 *
 * Responsibility: recorded on `master` before the game moved onto the guess engine
 *                 (DECISIONS T118) and compared after it: for the Quick Test seeds `acorn`,
 *                 `meadow` and `frost` (round seed `sha256("smg-quicktest:" + text)`), shared with
 *                 `full` and `own` visibility, individual with `full`, the secrets, the Spring
 *                 Herald hint, a fixed run of guesses with every event (answers and comment
 *                 lines; a refused guess would be recorded as `refused`, none is today), two Leaf
 *                 Fall drops, three halvings, and the player, spectator and result views. Only
 *                 the module's public surface is used, so the recording holds whatever the code
 *                 behind it looks like. In individual mode visibility has no effect: a second
 *                 test plays `own` and compares it with `full` in code, so the file holds one.
 *                 The file is JSON Lines, one line per record header and per event. It freezes
 *                 today's behaviour: after a change meant to alter it, regenerate with
 *                 `pnpm --dir games/guess-the-number exec vitest run src/golden.test.ts -u`
 *                 and read the diff; never update it blindly.
 *                 A comment line is drawn from the pool of the guess's movement (`closer` or
 *                 `farther`) a share of the time (`trendPercent`) and from its distance tier
 *                 otherwise, so a line may sit beside another tier's name (DECISIONS T72); the
 *                 record's `pool` says which pool the line came from.
 * Depends on:     node:crypto, vitest, @smg/game-sdk (crypto entry), ./fakes, ./module
 * Spec:           docs/spec/09-testing-strategy.md §2 (golden); docs/spec/04-software-architecture.md §4.7
 */
import { createHash } from 'node:crypto';

import type { GameCtx, SecretMode } from '@smg/game-sdk';
import { roundRng } from '@smg/game-sdk/crypto';
import { describe, expect, it } from 'vitest';

import { input } from './fakes.js';
import { guessTheNumber as gtn } from './module.js';
import type { Secrets } from './secrets.js';
import type { Visibility } from './settings.js';
import type { GtnEvent, GtnState } from './state.js';

const SEEDS = ['acorn', 'meadow', 'frost'] as const;
const PLAYERS = ['p1', 'p2', 'p3'];
// Spread over 1–1 000; 500 comes twice so a repeat is refused.
const GUESSES = [500, 250, 750, 120, 880, 370, 630, 60, 940, 440, 500, 310, 560, 990, 15];

const seedOf = (text: string) =>
  new Uint8Array(createHash('sha256').update(`smg-quicktest:${text}`).digest());

interface Run {
  state: GtnState;
  readonly record: unknown[];
}

function fold(run: Run, label: string, emitted: readonly { readonly event: GtnEvent }[]): void {
  run.record.push({ [label]: emitted });
  for (const e of emitted) run.state = gtn.evolve(run.state, e.event);
}

// One recorded round: hint, guesses, falls, halvings and the views, in that order.
function play(text: string, mode: SecretMode, visibility: Visibility): unknown[] {
  const rng = roundRng(seedOf(text));
  const roundInput = { ...input(mode, PLAYERS, { feedbackVisibility: visibility }) };
  const secrets = gtn.deriveSecrets(roundInput, rng);
  const run: Run = { state: gtn.createRound({ ...roundInput, season: 'autumn' }), record: [] };
  run.record.push({ secrets });
  const ctx = (now: number): GameCtx<Secrets> => ({ now, cooldownMs: 3_000, secrets, rng });
  const specials = gtn.specials ?? {};
  fold(run, 'hint', specials.springHerald?.(run.state, ctx(0)) ?? []);
  GUESSES.forEach((value, i) => {
    const playerId = PLAYERS[i % PLAYERS.length] ?? 'p1';
    const code = gtn.validate(run.state, playerId, { value });
    if (code !== null) {
      run.record.push({ refused: { playerId, value, code } });
      return;
    }
    const act = { playerId, receiveSeq: i + 1, receivedAt: (i + 1) * 1_000, action: { value } };
    const decision = gtn.decide(run.state, act, ctx(act.receivedAt));
    if (!decision.ok) throw new Error(decision.code);
    run.record.push({ signals: decision.signals });
    fold(run, `guess ${String(i + 1)}`, decision.events);
  });
  for (const index of [1, 2]) {
    const fall = { index, count: 10, releasedBefore: 9_000 };
    fold(run, `fall ${String(index)}`, specials.leafFall?.(run.state, ctx(20_000), fall) ?? []);
  }
  for (const index of [1, 2, 3]) {
    fold(run, `halving ${String(index)}`, specials.halving?.(run.state, ctx(30_000), index) ?? []);
  }
  const at = { releasedBefore: 9_000 };
  run.record.push({ player: gtn.views.player(run.state, 'p1', at) });
  run.record.push({ spectator: gtn.views.spectator(run.state, at) });
  run.record.push({ result: gtn.views.result(run.state, secrets) });
  return run.record;
}

// The recorded runs: individual mode only with `full` (visibility has no effect there).
const RUNS = SEEDS.flatMap(
  (seed) =>
    [
      { seed, mode: 'shared', visibility: 'full' },
      { seed, mode: 'shared', visibility: 'own' },
      { seed, mode: 'individual', visibility: 'full' },
    ] as const,
);

describe('the golden run (DECISIONS T118)', () => {
  it('gives the recorded secrets, answers, comments, falls, halvings and views', async () => {
    const lines = RUNS.flatMap((run) => [
      JSON.stringify(run),
      ...play(run.seed, run.mode, run.visibility).map((item) => JSON.stringify(item)),
    ]);
    await expect(`${lines.join('\n')}\n`).toMatchFileSnapshot('./golden.recorded.jsonl');
  });

  it('plays an individual round the same under `own` as under `full`', () => {
    for (const seed of SEEDS) {
      expect(play(seed, 'individual', 'own')).toEqual(play(seed, 'individual', 'full'));
    }
  });
});
