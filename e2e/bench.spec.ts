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
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';

import { direct } from './guessGames.js';
import { abortMatch, closeAll, devSignIn, person, roundOpen } from './play.js';
import { CLIENT_URL, REPO_ROOT } from './testStack.js';

const REPORTS = join(REPO_ROOT, 'reports');

interface Window {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
}

const WINDOWS: readonly Window[] = [
  { name: '1280x630@1.5', width: 1280, height: 630, scale: 1.5 },
  { name: '412x915@2.625', width: 412, height: 915, scale: 2.625 },
];
const GAMES = ['safecracker', 'seasonal-target'] as const;
// The recordings checked in (apps/web/src/bench/recordings): one per game.
const RECORDED = [
  'bomb-defusal',
  'guess-the-number',
  'mind-games',
  'safecracker',
  'seasonal-target',
];
const FRAME = '[data-testid="match"]';

// A round that stays as it is while the pictures are taken: no bot plays, nobody times out.
const body = (gameId: string): Record<string, unknown> => ({
  gameId,
  seedText: 'acorn',
  bots: 3,
  fast: false,
  botDelayS: 120,
  settings: { 'round.inactivityLimitS': 0 },
});

// Where the two pictures are kept for a look: always with SMG_BENCH_KEEP=1, else when they differ (reports/ is git-ignored, CLAUDE.md).
function keepBoth(game: string, w: Window, live: Buffer, bench: Buffer): void {
  const dir = join(REPORTS, 'bench');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${game}-${w.name}-live.png`), live);
  writeFileSync(join(dir, `${game}-${w.name}-bench.png`), bench);
}

async function context(browser: Browser, w: Window, time?: number): Promise<BrowserContext> {
  const ctx = await browser.newContext({
    baseURL: `${CLIENT_URL}/`,
    viewport: { width: w.width, height: w.height },
    deviceScaleFactor: w.scale,
    reducedMotion: 'reduce',
  });
  // The clock stands still for the page: the countdown reads the same at the reading and in the picture.
  if (time !== undefined) await ctx.clock.setFixedTime(time);
  return ctx;
}

// What the page offers the recorder, with the frame's box the live page gave the screen.
async function reading(page: Page): Promise<unknown> {
  await page.waitForTimeout(1500);
  return page.evaluate(() =>
    (window as never as { __game: { read: (s: string) => unknown } }).__game.read('round'),
  );
}

// The bench's page for a reading, and its frame once the page has settled.
async function benchFrame(page: Page, name: string): Promise<Locator> {
  await page.goto(`./#/bench/${name}`);
  const frame = page.locator(FRAME);
  await expect(frame).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
  return frame;
}

// A round, two pages and a bench page on a shared runner: more than the default 90 s (one case took 80 s, one 150 s on a loaded machine).
test.describe.configure({ timeout: 240_000 });

interface Live {
  readonly recording: { readonly state: { readonly now: number } };
  readonly box: unknown;
  readonly picture: Buffer;
}

// The round as a viewer's page shows it with the clock held: its reading, its frame's box and its picture.
async function liveRound(browser: Browser, w: Window, code: string): Promise<Live> {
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
    const taken = await reading(page);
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
async function benchRound(browser: Browser, w: Window, live: Live): Promise<Live> {
  const ctx = await context(browser, w, live.recording.state.now);
  try {
    const page = await ctx.newPage();
    await page.addInitScript((r) => {
      (window as never as { __benchRecordings: unknown }).__benchRecordings = { live: r };
    }, live.recording);
    const frame = await benchFrame(page, 'live');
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

for (const game of RECORDED) {
  test(`the bench draws the checked-in recording of ${game}`, async ({ browser }) => {
    const ctx = await context(browser, WINDOWS[0] as Window, Date.now());
    try {
      const page = await ctx.newPage();
      const frame = await benchFrame(page, game);
      await expect(frame).toBeVisible();
      await expect(page.locator('[data-sk-bench-error]')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });
}
