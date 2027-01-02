/**
 * @file   e2e/bench.spec.ts
 * @module e2e
 * @brief  The screen bench draws a round screen as the live page does, pixel for pixel (kit K308, K319).
 *
 * Responsibility: for two games that dock no chat (Safecracker, Seasonal Target), at the owner's two
 *                 windows (1280 x 630 at 1.5, a phone 412 x 915 at 2.625): a round runs, the page's own
 *                 reading of its screen (`window.__game.read`, what the played match's recorder writes) is
 *                 taken with the clock held, and a second page draws that reading with the bench
 *                 (`#/bench/<name>`, apps/web/src/bench). The picture of the live round's frame and the
 *                 picture of the bench's frame are the same bytes. The recordings checked in under
 *                 apps/web/src/bench/recordings are drawn too, so one that cannot be drawn fails here.
 *                 The matches are aborted.
 * Depends on:     @playwright/test, ./guessGames, ./play, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { expect, test, type Browser } from '@playwright/test';

import { direct } from './guessGames.js';
import { abortMatch, closeAll, devSignIn, person, roundOpen } from './play.js';
import { benchFrame, context, keepBoth, reading, WINDOWS, type BenchWindow } from './benchKit.js';

const GAMES = ['safecracker', 'seasonal-target'] as const;
const FRAME = '[data-testid="match"]';
// The recordings checked in (apps/web/src/bench/recordings) with the frame each is drawn in: a round per game, then
// the match page's screens of a played match.
const RECORDED: readonly (readonly [string, string])[] = [
  ['bomb-defusal', FRAME],
  ['guess-the-number', FRAME],
  ['mind-games', FRAME],
  ['safecracker', FRAME],
  ['seasonal-target', FRAME],
  ['guess-the-number-waiting', FRAME],
  ['guess-the-number-result-room', FRAME],
  ['guess-the-number-match-over', '[data-testid="match-summary"]'],
  ['mind-games-pause', FRAME],
  // The pages around the match, from the demo script's page tour (e2e/play/screens).
  ['guess-the-number-lobby', '[data-testid="lobby"]'],
  ['guess-the-number-start', '[data-testid="lobby"]'],
  ['guess-the-number-account', 'main.shell-main'],
  // Written by hand from the page's answers (apps/web/src/bench/benchBoards).
  ['guess-the-number-boards', '[data-testid="leaderboard"]'],
  ['guess-the-number-profile', '[data-testid="profile"]'],
  ['guess-the-number-sign-in', '[data-testid="sign-in-form"]'],
  ['guess-the-number-register', '[data-testid="register-form"]'],
  ['guess-the-number-account-deleted', '[data-testid="account-deleted"]'],
  ['guess-the-number-verify', '[data-testid="verify"]'],
];

// A round that stays as it is while the pictures are taken: no bot plays, nobody times out.
const body = (gameId: string): Record<string, unknown> => ({
  gameId,
  seedText: 'acorn',
  bots: 3,
  fast: false,
  botDelayS: 120,
  settings: { 'round.inactivityLimitS': 0 },
});

// A round, two pages and a bench page on a shared runner: more than the default 90 s (one case took 80 s, one 150 s on a loaded machine).
test.describe.configure({ timeout: 240_000 });

interface Live {
  readonly recording: { readonly state: { readonly now: number } };
  readonly box: unknown;
  readonly picture: Buffer;
}

// The round as a viewer's page shows it with the clock held: its reading, its frame's box and its picture.
async function liveRound(browser: Browser, w: BenchWindow, code: string): Promise<Live> {
  const ctx = await context(browser, w, Date.now());
  try {
    await devSignIn(ctx, 'player-1');
    const page = await ctx.newPage();
    // The chat and the host's console are the page's, not the round screen's (../match/MatchPage gives
    // them to it): the viewer is no host, and the page is told there is no chat.
    await page.route('**/chat/config', (route) =>
      route.fulfill({ json: { provider: 'none', hostChatUrl: null } }),
    );
    await page.goto(`./#/match/${code}`);
    await roundOpen(page);
    const taken = await reading(page, 'round');
    expect(taken, 'the page reads its round screen').toBeTruthy();
    const frame = page.locator(FRAME);
    const recording = {
      version: 1,
      screen: 'round',
      ...(taken as object),
    } as unknown as Live['recording'];
    return {
      recording,
      box: await frame.boundingBox(),
      picture: await frame.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

// The bench's picture of a reading, on a page whose clock stands at the reading's time.
async function benchRound(browser: Browser, w: BenchWindow, live: Live): Promise<Live> {
  const ctx = await context(browser, w, live.recording.state.now);
  try {
    const page = await ctx.newPage();
    await page.addInitScript((r) => {
      (window as never as { __benchRecordings: unknown }).__benchRecordings = { live: r };
    }, live.recording);
    const frame = await benchFrame(page, 'live', FRAME);
    return {
      recording: live.recording,
      box: await frame.boundingBox(),
      picture: await frame.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

for (const game of GAMES) {
  for (const w of WINDOWS) {
    test(`the bench draws ${game}'s round at ${w.name} as the live page does`, async ({
      browser,
    }) => {
      // The host makes the round and waits for it to open.
      const host = await person(browser, 'host');
      let code = '';
      try {
        code = (await direct(host, body(game))).matchCode;
        const live = await liveRound(browser, w, code);
        const bench = await benchRound(browser, w, live);
        if (!bench.picture.equals(live.picture) || process.env['SMG_BENCH_KEEP'] === '1') {
          keepBoth(game, w, live.picture, bench.picture);
        }
        expect(bench.box, "the bench's frame is the live frame's box").toEqual(live.box);
        expect(bench.picture.equals(live.picture), 'the bench picture is the live picture').toBe(
          true,
        );
      } finally {
        if (code !== '') await abortMatch(host, code);
        await closeAll([host]);
      }
    });
  }
}

for (const [game, shown] of RECORDED) {
  test(`the bench draws the checked-in recording of ${game}`, async ({ browser }) => {
    const ctx = await context(browser, WINDOWS[0] as BenchWindow, Date.now());
    try {
      const page = await ctx.newPage();
      const frame = await benchFrame(page, game, shown);
      await expect(frame).toBeVisible();
      await expect(page.locator('[data-sk-bench-error]')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });
}
