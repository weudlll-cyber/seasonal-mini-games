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
 *                 It also says in the log, per watched page, the full loads of the match and the
 *                 delay from a round's end to its result (the live loads' report, no check).
 * Depends on:     @playwright/test, ./stage
 * Used by:        ./script, ../review.spec (`GUESSES`, `hostClicks`)
 * Spec:           docs/spec/09-testing-strategy.md §7; kit HANDBOOK "The played match"
 */
import type { Page } from '@playwright/test';

import { DRIVER_HEADER, call, gameUrl, openHostConsole } from './stage.js';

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

// A control of the console by its test id, or a kit button by its name (the kit's ActionButton
// carries no test id).
type HostControl = { readonly testId: string } | { readonly button: string };

export async function hostClicks(host: Page, control: HostControl): Promise<void> {
  const box = await openHostConsole(host);
  const target =
    'testId' in control
      ? box.getByTestId(control.testId)
      : box.getByRole('button', { name: control.button, exact: true });
  await target.click({ timeout: CLICK_MS });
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

// Waits for the round's result on the driver's page. The round ends at its own `endsAt` (the
// match's settings); the page shows the result when its load of the end answers, which a busy
// round end (a dozen watched pages on one dev server) can take long (the page gets the result by
// push, apps/web live/useRound). So it waits for the page, and says so in
// the log when the result came later than the result's pause after the round's end; the played
// match's own limit ends the wait for a page that never shows it.
async function untilResult(host: Page, code: string): Promise<void> {
  const result = host.getByTestId('result').first();
  let endsAt: number | null = null;
  for (;;) {
    if (await result.isVisible()) break;
    const match = await call<MatchState>(host, `/matches/${code}`);
    const id = match?.round?.id;
    const state = id === undefined ? null : await call<RoundTimes>(host, `/rounds/${id}/state`);
    endsAt = state?.endsAt ?? endsAt;
    await host.waitForTimeout(2_000);
  }
  const late = endsAt === null ? 0 : Date.now() - endsAt;
  if (late > RESULT_MS)
    console.log(
      `${code}: the driver's page showed the result ${String(Math.round(late / 1000))} s after the round's end`,
    );
}

// A guess game: its one round to the end, the next round's start, then the match closed.
async function twoRounds(host: Page, code: string): Promise<void> {
  await untilResult(host, code);
  await host.waitForTimeout(RESULT_MS);
  await hostClicks(host, { testId: 'create-start' });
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

// The spectator's pushed frames (round, channel, count) in the list of its loads, to see what a
// load follows.
function watchFrames(page: Page, marks: string[], start: number): void {
  page.on('websocket', (ws) => {
    ws.on('framereceived', ({ payload }) => {
      const text = typeof payload === 'string' ? payload : '';
      const at = String(Math.round((Date.now() - start) / 1000));
      const f = /"roundId":"(\w{4})[^"]*".*?"ch":"(\w+)","e":"\w+","n":(\d+)/.exec(text);
      if (f !== null) marks.push(`${at}s:f-${f[1] ?? ''}-${f[2] ?? ''}${f[3] ?? ''}`);
    });
  });
}

// Says in the log each time the page's result comes up, as seconds after the round's end; the
// returned function stops it.
function watchResult(page: Page, who: string, endsAt: () => number): () => void {
  let shown = false;
  const timer = setInterval(() => {
    void page
      .locator('[data-testid="result"], [data-testid="mind-result"]')
      .first()
      .isVisible()
      .then(
        (now) => {
          const ends = endsAt();
          if (now && !shown && ends > 0) {
            const late = Math.round((Date.now() - ends) / 100) / 10;
            console.log(`${who}: the result was shown ${String(late)} s after the round's end`);
          }
          shown = now;
        },
        () => undefined,
      );
  }, 250);
  return () => {
    clearInterval(timer);
  };
}

// For the report of the live loads only (no check): each watched page's own full loads during the
// match (the match's answer and the round state's, not the driver's calls) and, for every result
// it shows, the seconds after the round's end (the `endsAt` of the page's own state answers).
function measuring(pages: Readonly<Record<string, Page>>, code: string) {
  const loads = new Map<string, { match: number; state: number; marks: string[] }>();
  const start = Date.now();
  let endsAt = 0;
  const stops: (() => void)[] = [];
  for (const [name, page] of Object.entries(pages)) {
    const count = { match: 0, state: 0, marks: [] as string[] };
    loads.set(name, count);
    page.on('response', (r) => {
      const q = r.request();
      if (q.method() !== 'GET' || q.headers()[DRIVER_HEADER] !== undefined) return;
      const path = new URL(r.url()).pathname;
      if (path.endsWith(`/api/v1/matches/${code}`)) count.match += 1;
      else if (/\/api\/v1\/rounds\/[^/]+\/state$/.test(path)) {
        count.state += 1;
        count.marks.push(
          `${String(Math.round((Date.now() - start) / 1000))}s:${String(r.status())}`,
        );
        void r.json().then(
          (s: RoundTimes) => {
            endsAt = Math.max(endsAt, s.endsAt ?? 0);
          },
          () => undefined,
        );
      }
    });
    if (name === 'spectator') watchFrames(page, count.marks, start);
    stops.push(watchResult(page, `${code} ${name}`, () => endsAt));
  }
  return () => {
    stops.forEach((stop) => {
      stop();
    });
    for (const [name, c] of loads)
      console.log(
        `${code} ${name}: full loads ${String(c.match)} of the match, ${String(c.state)} of the round state (${c.marks.join(' ')})`,
      );
  };
}

// Starts the match and plays it beside the watching loop; a move that fails is said in the log,
// and the loop then reports the phase that never came.
export async function drive(
  host: Page,
  player: Page,
  match: { readonly code: string; readonly game: string },
  pages: Readonly<Record<string, Page>> = {},
): Promise<void> {
  const { code, game } = match;
  const report = measuring(pages, code);
  await host.goto(gameUrl(`match/${code}`));
  await hostClicks(host, { button: 'Start round' });
  await host.keyboard.press('Escape');
  let over = false;
  const moves = game === 'mind-games' ? series(host, code) : twoRounds(host, code);
  void moves
    .catch((error: unknown) => {
      console.log(`${game}: ${String(error)}`);
    })
    .finally(() => {
      over = true;
      setTimeout(report, 5_000);
    });
  void guessing(player, code, game, () => over).catch(() => undefined);
}
