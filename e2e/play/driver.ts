/**
 * @file   e2e/play/driver.ts
 * @module e2e/play
 * @brief  The demo match's moves, made beside the watched pages.
 *
 * Responsibility: the host's moves come from a page of its own, so that no watched page has the
 *                 host menu over it: it presses the demo match's button on the Quick Test, starts
 *                 the round, starts the next one and closes the match (Mind Games closes its own). The player (1002) guesses
 *                 every 20 s, or picks its card in Mind Games, so that it is not timed out; the
 *                 player who is timed out never guesses. A nightly run plays the day's case (O277).
 * Depends on:     @playwright/test, ./stage, ./pageTrace
 * Used by:        ./script, ../review.spec (`GUESSES`, `hostClicks`)
 * Spec:           docs/spec/09-testing-strategy.md §7; kit HANDBOOK "The played match"
 */
import type { Page } from '@playwright/test';

import { tracePage, type PageTrace } from './pageTrace.js';
import { call, gameUrl, openHostConsole } from './stage.js';

const WIRES = ['red', 'blue', 'yellow', 'green', 'white', 'black', 'orange', 'purple'];
const turned = <T>(all: readonly T[], n: number): T[] => [...all.slice(n), ...all.slice(0, n)];

// The player's n-th guess: unlikely to win, and never one already made. A Bomb Defusal guess cuts as many wires as the
// round asks for (`cuts` of the player's view, the round state's `game`; without it the demo match's 6); a Safecracker
// guess is as long as the code (`length` of that view, else 6).
export const GUESSES: Readonly<Record<string, (n: number, view?: unknown) => unknown>> = {
  'guess-the-number': (n) => 3 + n,
  safecracker: (n, view) =>
    turned(['0', '1', '2', '3', '4', '5'], n % 6)
      .slice(0, (view as { length?: number } | undefined)?.length ?? 6)
      .join(''),
  'bomb-defusal': (n, view) =>
    turned(WIRES, n % 8).slice(0, (view as { cuts?: number } | undefined)?.cuts ?? 6),
  'seasonal-target': (n) => ({ x: 1 + n, y: 1 }),
  'mind-games': () => ({ choice: 'spring', hide: false }),
};
const GUESS_EVERY_MS = 20_000;
const RESULT_MS = 20_000;

interface MatchState {
  readonly round: { readonly id: string; readonly status: string } | null;
  readonly series?: { readonly rounds: number; readonly played: number } | null;
}

interface RoundTimes {
  readonly status: string;
  readonly endsAt: number | null;
}

// The day's case of a nightly run (O277): the hardest data stays, only the seed is the day's.
// `SMG_PLAY_SEED` replays one. Null elsewhere: the demo match's own fixed seed.
function caseSeed(): string | null {
  const given = process.env['SMG_PLAY_SEED'];
  if (given !== undefined && given !== '') return given;
  if (process.env['SK_PLAY_SET'] !== 'night') return null;
  return `night-${new Date().toISOString().slice(0, 10)}`;
}

// The demo match of a game, started by its button (with a case's seed, by the button's call); its
// match code.
export async function startDemo(host: Page, game: string): Promise<string> {
  const seedText = caseSeed();
  await host.goto(gameUrl('quick-test'));
  if (seedText === null) {
    await host.getByTestId('quick-game').selectOption(game);
    await host.getByTestId('start-demo').click();
  } else {
    console.log(game, 'seed', seedText);
    const body = { gameId: game, demo: true, seedText };
    const made = await call<{ matchCode: string }>(host, '/dev/quicktest', body);
    if (made === null) throw new Error(`${game}: no match for seed ${seedText}`);
    await host.goto(gameUrl(`match/${made.matchCode}`));
  }
  await host.getByTestId('waiting-area').waitFor();
  return /#\/match\/(\w+)/.exec(host.url())?.[1] ?? '';
}

// A control the host's console does not show (the round already over) fails the move in this
// time instead of waiting for good.
const CLICK_MS = 15_000;

export async function hostClicks(host: Page, control: string): Promise<void> {
  await (await openHostConsole(host)).getByTestId(control).click({ timeout: CLICK_MS });
}

// Guesses until `done` says the match is over; a refusal (no open round, a cooldown) is no fault.
async function guessing(player: Page, code: string, game: string, done: () => boolean) {
  let last = '';
  let at = 0;
  let made = 0;
  while (!done()) {
    const match = await call<MatchState>(player, `/matches/${code}`);
    const round = match?.round;
    const again = game !== 'mind-games' && Date.now() - at >= GUESS_EVERY_MS;
    if (round !== null && round !== undefined && (round.id !== last || again)) {
      const value = GUESSES[game]?.(made);
      const sent = await call(player, `/rounds/${round.id}/guesses`, { value });
      if (sent !== null) {
        last = round.id;
        at = Date.now();
        made += 1;
      }
    }
    await player.waitForTimeout(1_000);
  }
}

// Waits for the round's result as long as the round can last: its own end time (`endsAt` of the
// round state, from the match's settings) and the result's pause after it. A round without an end
// time is waited for until the played match's own limit.
async function untilResult(host: Page, code: string, trace: PageTrace): Promise<void> {
  const result = host.getByTestId('result').first();
  for (;;) {
    if (await result.isVisible()) return;
    const match = await call<MatchState>(host, `/matches/${code}`);
    const id = match?.round?.id;
    const state = id === undefined ? null : await call<RoundTimes>(host, `/rounds/${id}/state`);
    const endsAt = state?.endsAt ?? null;
    if (endsAt !== null && Date.now() > endsAt + RESULT_MS) {
      // What the driver's own page shows is the evidence: its picture, address and result boxes.
      await host.screenshot({ path: `logs/play-driver-${code}.png` });
      const boxes = await host.getByTestId('result').count();
      const shown = `${host.url()}, ${String(boxes)} result box(es), round ${state?.status ?? '?'}`;
      throw new Error(
        `${code}: no result within the round's time (ended at ${String(endsAt)}; ${shown}; ${trace.report()})`,
      );
    }
    await host.waitForTimeout(2_000);
  }
}

// A guess game: its one round to the end, the next round's start, then the match closed.
async function twoRounds(host: Page, code: string, trace: PageTrace): Promise<void> {
  await untilResult(host, code, trace);
  await host.waitForTimeout(RESULT_MS);
  await hostClicks(host, 'create-start');
  await host.waitForTimeout(RESULT_MS);
  await call(host, `/matches/${code}/close`, {});
}

// Mind Games: the series runs and closes its match by itself; this waits for its last round.
async function series(host: Page, code: string): Promise<void> {
  for (;;) {
    const match = await call<MatchState>(host, `/matches/${code}`);
    const s = match?.series;
    if (s !== null && s !== undefined && s.played >= s.rounds) break;
    await host.waitForTimeout(2_000);
  }
}

// Starts the match and plays it beside the watching loop; a move that fails is said in the log,
// and the loop then reports the phase that never came.
export async function drive(
  host: Page,
  player: Page,
  match: { readonly code: string; readonly game: string },
): Promise<void> {
  const { code, game } = match;
  const trace = tracePage(host);
  await host.goto(gameUrl(`match/${code}`));
  await hostClicks(host, 'start-round');
  await host.keyboard.press('Escape');
  let over = false;
  const moves = game === 'mind-games' ? series(host, code) : twoRounds(host, code, trace);
  void moves
    .catch((error: unknown) => {
      console.log(`${game}: ${String(error)}`);
    })
    .finally(() => {
      over = true;
    });
  void guessing(player, code, game, () => over).catch(() => undefined);
}
