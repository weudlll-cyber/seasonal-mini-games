/**
 * @file   e2e/benchScreens.spec.ts
 * @module e2e
 * @brief  The screen bench draws the match page's screens as the live page does, pixel for pixel (kit K308, K319).
 *
 * Responsibility: for the waiting page, a result in a game's room and the match's summary of Guess The Number (and
 *                 the result and the pause of Seasonal Mind Games, ./benchScreensMind.spec), at the owner's two
 *                 windows (./benchKit): a viewer's page shows the screen with the clock held, the page's own reading
 *                 of it is taken (`window.__game.read`, what the played match's recorder writes), a second page draws
 *                 that reading with the bench (`#/bench/<name>`, apps/web/src/bench) and the picture of the whole
 *                 window and the box of the screen's frame are the same. The matches are aborted or closed.
 * Depends on:     @playwright/test, ./benchKit, ./guessGames, ./play, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { expect, test, type Browser, type Page } from '@playwright/test';

import { benchFrame, context, keepBoth, reading, WINDOWS, type BenchWindow } from './benchKit.js';
import { direct } from './guessGames.js';
import {
  abortMatch,
  call,
  closeAll,
  devSignIn,
  endRound,
  person,
  visit,
  type Person,
} from './play.js';

// A round, two pages and a bench page on a shared runner: more than the default 90 s.
test.describe.configure({ timeout: 240_000 });

interface Shot {
  readonly recording: { readonly state: { readonly now: number } };
  readonly box: unknown;
  readonly picture: Buffer;
}

// The chat and the host's console are the page's, not the screen's: the viewer is no host, and the page is told there
// is no chat, as the bench page has none.
async function noChat(page: Page): Promise<void> {
  await page.route('**/chat/config', (route) =>
    route.fulfill({ json: { provider: 'none', hostChatUrl: null } }),
  );
}

// The screen as a viewer's page shows it with the clock held: its reading, its frame's box and the window's picture.
// The screen to prove: the match it is in, its name in the page's reading and the selector of its frame.
interface Target {
  readonly code: string;
  readonly screen: string;
  readonly frame: string;
}

async function liveScreen(browser: Browser, w: BenchWindow, t: Target): Promise<Shot> {
  const { code, screen, frame } = t;
  const ctx = await context(browser, w, Date.now());
  try {
    await devSignIn(ctx, 'player-1');
    const page = await ctx.newPage();
    await noChat(page);
    await page.goto(`./#/match/${code}`);
    await expect(page.locator(frame)).toBeVisible({ timeout: 20_000 });
    const taken = await reading(page, screen);
    expect(taken, `the page reads its ${screen} screen`).toBeTruthy();
    return {
      recording: { version: 1, screen, ...(taken as object) } as unknown as Shot['recording'],
      box: await page.locator(frame).boundingBox(),
      picture: await page.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

// The bench's picture of a reading, on a page whose clock stands at the reading's time.
async function benchScreen(
  browser: Browser,
  w: BenchWindow,
  live: Shot,
  frame: string,
): Promise<Shot> {
  const ctx = await context(browser, w, live.recording.state.now);
  try {
    const page = await ctx.newPage();
    await page.addInitScript((r) => {
      (window as never as { __benchRecordings: unknown }).__benchRecordings = { live: r };
    }, live.recording);
    const box = await benchFrame(page, 'live', frame);
    return {
      recording: live.recording,
      box: await box.boundingBox(),
      picture: await page.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

async function prove(browser: Browser, w: BenchWindow, t: Target): Promise<void> {
  const { screen, frame } = t;
  const live = await liveScreen(browser, w, t);
  const bench = await benchScreen(browser, w, live, frame);
  if (!bench.picture.equals(live.picture) || process.env['SMG_BENCH_KEEP'] === '1') {
    keepBoth(screen, w, live.picture, bench.picture);
  }
  expect(bench.box, `the bench's frame of ${screen} is the live frame's box`).toEqual(live.box);
  expect(bench.picture.equals(live.picture), `the bench picture of ${screen} is the live one`).toBe(
    true,
  );
}

const MATCH = '[data-testid="match"]';
const SUMMARY = '[data-testid="match-summary"]';

for (const w of WINDOWS) {
  test(`the bench draws the waiting page at ${w.name} as the live page does`, async ({
    browser,
  }) => {
    const host = await person(browser, 'host');
    let code = '';
    try {
      code = (
        await call<{ code: string }>(host, 'POST', '/matches', {
          gameId: 'guess-the-number',
          title: 'Bench match',
          maxPlayers: 10,
        })
      ).code;
      await prove(browser, w, { code, screen: 'waiting', frame: MATCH });
    } finally {
      if (code !== '') await abortMatch(host, code);
      await closeAll([host]);
    }
  });

  test(`the bench draws the result and the summary of a room at ${w.name} as the live page does`, async ({
    browser,
  }) => {
    const host: Person = await person(browser, 'host');
    let code = '';
    try {
      // A round that ends by the host's hand, then the match closed.
      code = (
        await direct(host, {
          gameId: 'guess-the-number',
          bots: 3,
          fast: false,
          botDelayS: 120,
          settings: { 'round.inactivityLimitS': 0 },
        })
      ).matchCode;
      await endRound(host, host.page.getByTestId('result'));
      await expect(host.page.getByTestId('result')).toBeVisible({ timeout: 20_000 });
      await prove(browser, w, { code, screen: 'result-room', frame: MATCH });
      await call(host, 'POST', `/matches/${code}/close`, {});
      await visit(host, code);
      await prove(browser, w, { code, screen: 'match-over', frame: SUMMARY });
    } finally {
      if (code !== '') await abortMatch(host, code).catch(() => undefined);
      await closeAll([host]);
    }
  });
}
