/**
 * @file   e2e/review.spec.ts
 * @module e2e
 * @brief  The review pictures: named screens of the fixed hardest states, one PNG per screen and window.
 *
 * Responsibility: for each game that has a screen asked for (SMG_REVIEW_SCREENS, names from ./review/screens),
 *                 one Quick Test match with 29 bots (SMG_REVIEW_NAMES: the demo button's long names, or `bot-01`...)
 *                 on seed "look" (Bomb Defusal its own, `SEEDS`; the sweep's quiet bots,
 *                 ./sweepMatches `quickBody`): its waiting area, then, in one match, the round started by the
 *                 host, the player's first guess sent from an open page, the round's pictures only while it is
 *                 still open, its result ended by the host and the match closed, each moment looked at by one
 *                 page per role and window (SMG_REVIEW_WINDOWS) in website mode with the docked chat strip.
 *                 The `round-idle` screens (Seasonal Target, Safecracker) wait in a match of their own until the
 *                 player's "N s left for your next guess" shows.
 *                 Writes `<screen>-<window>.png` into SMG_REVIEW_OUT, and `measures.json` beside them: each
 *                 shot's fit scale and docked strip (./review/measure). No match is played: every state
 *                 is reached by the host's own buttons in seconds. A state that does not appear stops the run.
 *                 Before anything else it reads the page's `<meta name="sk-build">` on its port with the kit's
 *                 `checkServerBuild`: another game or commit than this clone's HEAD stops the run, naming both.
 * Depends on:     node:fs, node:path, @playwright/test, @seasonal/kit/testing, ./play/driver,
 *                 ./play/stage, ./review/screens, ./review/measure, ./sweepMatches, ./testStack
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { checkServerBuild, headCommit } from '@seasonal/kit/testing';

import { GUESSES, hostClicks } from './play/driver.js';
import { OWNER_SIZES, OWNER_WINDOWS } from './ownerWindows.js';
import { SITE, call, gameUrl, signIn } from './play/stage.js';
import {
  GAMES,
  MEMBERS,
  parseWindows,
  pick,
  type Moment,
  type Role,
  type Screen,
  type Win,
} from './review/screens.js';
import { measureOf, type Measure } from './review/measure.js';
import { quickBody } from './sweepMatches.js';
import { REPO_ROOT } from './testStack.js';

// ./play/stage falls back to the owner's preview (4410) without this variable, which the run's config sets
// to its own port: without it this run never starts, so it can never reach 4410 by that way.
if (process.env['SMG_PREVIEW_PORT'] === undefined) {
  throw new Error('SMG_PREVIEW_PORT is not set: run this through `pnpm review:pictures`');
}
const OUT = process.env['SMG_REVIEW_OUT'] ?? '';
const SCREENS = pick(process.env['SMG_REVIEW_SCREENS'] ?? 'all');
const WINDOWS = parseWindows(process.env['SMG_REVIEW_WINDOWS'] ?? OWNER_WINDOWS);
const LONG_NAMES = (process.env['SMG_REVIEW_NAMES'] ?? 'long') === 'long';
const IN_THE_MATCH = '[data-testid="waiting-area"], [data-testid="round-view"]';
const RESULT = '[data-testid="mind-result"], [data-testid="result"]';
const OPEN_ROUND = '[data-testid="round-view"][data-status="open"]';

interface View {
  readonly screen: Screen;
  readonly win: Win;
  readonly page: Page;
}

// A signed-in page of one member at one window, on the match; a player joins first.
async function openPage(browser: Browser, role: Role, win: Win, code: string): Promise<Page> {
  const context: BrowserContext = await browser.newContext({
    viewport: { width: win.width, height: win.height },
    deviceScaleFactor: win.dpr,
    colorScheme: 'light',
  });
  const page = await context.newPage();
  await signIn(page, MEMBERS[role]);
  await page.goto(gameUrl(`match/${code}`));
  await page.locator(IN_THE_MATCH).first().waitFor();
  const join = page.getByRole('button', { name: 'Join match', exact: true });
  if (role === 'player' && (await join.isVisible())) {
    await join.click();
    await join.waitFor({ state: 'detached' });
  }
  return page;
}

// The Quick Test's seed: "look", but for Bomb Defusal, whose round the first success ends: with "look" a bot's first
// cut is the code and the round is over before any page sees it open. With SEEDS' seed none of the 29 first cuts
// defuses, and the bots cut again only 120 s later (quickBody's `botDelayS`).
const SEEDS: Readonly<Record<string, string>> = { 'bomb-defusal': 'look-bomb' };

// A match of the Quick Test: its code, and the round it set up (the one the host starts).
interface Made {
  readonly code: string;
  readonly roundId: string;
}

async function makeMatch(driver: Page, game: string, body: Record<string, unknown>): Promise<Made> {
  const seedText = SEEDS[game] ?? 'look';
  const made = await call<{ matchCode: string; roundId: string }>(
    driver,
    '/dev/quicktest',
    // `demo` gives the bots the demo button's long names (the server's DEMO_NAMES); the rest of the body is ours.
    quickBody(game, { seedText, bots: 29, lobby: true, demo: LONG_NAMES, ...body }),
  );
  if (made === null) {
    // The refusal's status, from the browser's own record of its last request.
    const status = await driver.evaluate(
      () =>
        (performance.getEntriesByType('resource').at(-1) as PerformanceResourceTiming | undefined)
          ?.responseStatus,
    );
    throw new Error(`${game}: the Quick Test made no match (status ${String(status)})`);
  }
  return { code: made.matchCode, roundId: made.roundId };
}

async function viewsOf(
  browser: Browser,
  code: string,
  screens: readonly Screen[],
): Promise<readonly View[]> {
  const views: View[] = [];
  for (const screen of screens) {
    for (const win of WINDOWS) {
      views.push({ screen, win, page: await openPage(browser, screen.role, win, code) });
    }
  }
  return views;
}

// Each shot's numbers (the result's scale, the strip), read from the same page just before its picture.
const measures: Record<string, Measure> = {};

async function shoot(views: readonly View[], moment: Moment): Promise<void> {
  const shown = views.filter((v) => v.screen.moment === moment);
  await Promise.all(
    shown.map(async (v) => {
      const name = `${v.screen.name}-${v.win.label}`;
      measures[name] = await measureOf(v.page);
      await v.page.screenshot({ path: join(OUT, `${name}.png`) });
    }),
  );
}

const settle = (page: Page, ms: number): Promise<void> => page.waitForTimeout(ms);

// The waiting area, before any round.
async function waiting(browser: Browser, driver: Page, game: string, screens: readonly Screen[]) {
  const { code } = await makeMatch(driver, game, {});
  const views = await viewsOf(browser, code, screens);
  await settle(driver, 2_000);
  await shoot(views, 'waiting');
  await call(driver, `/matches/${code}/close`, {});
  await Promise.all(views.map((v) => v.page.context().close()));
}

// One player's first guess, so the match has its own row (the viewer's pinned row). It goes out at once from a
// player's page that is already open: a page opened for it signs in and loads beside every other page (25 s with
// six pages), and with a full run's pages that wait outlasted the bots' second guesses (120 s after their first),
// so a Seasonal Target round was over before its picture, which then showed the result.
async function firstGuess(browser: Browser, views: readonly View[], made: Made, game: string) {
  const open = views.find((v) => v.screen.role === 'player')?.page;
  const page = open ?? (await openPage(browser, 'player', WINDOWS[0] as Win, made.code));
  const round = `/rounds/${made.roundId}`;
  const state = await call<{ game: unknown }>(page, `${round}/state`);
  const sent = await call(page, `${round}/guesses`, { value: GUESSES[game]?.(0, state?.game) });
  if (sent === null) throw new Error(`${game}: the player's first guess was refused`);
  if (open === undefined) await page.context().close();
}

// The round's pictures show the running round: one that ended before them would show the result, so it stops the run.
async function stillOpen(views: readonly View[], game: string): Promise<void> {
  for (const v of views.filter((x) => x.screen.moment === 'round')) {
    if ((await v.page.locator(OPEN_ROUND).count()) === 0) {
      throw new Error(`${game}: the round ended before its picture at ${v.win.label}`);
    }
  }
}

// The host ends the round from its menu. A bot can find a Safecracker code while the round's pictures are taken: the
// round is then over, "End round" is gone and the host's page shows the result, which is no fault.
async function endRound(driver: Page): Promise<void> {
  await hostClicks(driver, { button: 'End round' }).catch(async (error: unknown) => {
    if ((await driver.locator(RESULT).count()) === 0) throw error;
  });
  await driver.keyboard.press('Escape');
}

// The round, its result and the closed match, in one match, by the host's own buttons. A round that a bot ended
// before it was seen open stops the run (SEEDS keeps the bots' first moves from ending one).
async function played(browser: Browser, driver: Page, game: string, screens: readonly Screen[]) {
  const made = await makeMatch(driver, game, { countdownS: 3 });
  const code = made.code;
  const views = await viewsOf(browser, code, screens);
  try {
    await driver.goto(gameUrl(`match/${code}`));
    await hostClicks(driver, { button: 'Start round' });
    await driver.keyboard.press('Escape');
    await driver.locator(`${OPEN_ROUND}, ${RESULT}`).first().waitFor({ timeout: 120_000 });
    if ((await driver.locator(OPEN_ROUND).count()) === 0) {
      throw new Error(`${game}: a bot ended the round before it was seen`);
    }
    await firstGuess(browser, views, made, game);
    await settle(driver, 2_000);
    await stillOpen(views, game);
    await shoot(views, 'round');
    await endRound(driver);
    await driver.locator(RESULT).first().waitFor({ timeout: 60_000 });
    // The host's page shows the result: only then are the players' pages waited for, each on its own result (a
    // page that came late took its picture while the round still showed), and a round on any of them is no result.
    for (const v of views.filter((x) => x.screen.moment === 'result')) {
      await v.page.locator(RESULT).first().waitFor({ timeout: 60_000 });
      await v.page.locator(OPEN_ROUND).waitFor({ state: 'detached', timeout: 60_000 });
    }
    await settle(driver, 5_000);
    await shoot(views, 'result');
    await call(driver, `/matches/${code}/close`, {});
    for (const v of views.filter((x) => x.screen.moment === 'match-over')) {
      await v.page.getByTestId('match-summary').waitFor({ timeout: 30_000 });
    }
    await settle(driver, 3_000);
    await shoot(views, 'match-over');
  } catch (error) {
    // A state that does not appear stops the run; the host's page then shows where it stands.
    await driver.screenshot({ path: join(OUT, `failed-${game}.png`) });
    throw error;
  } finally {
    await call(driver, `/matches/${code}/close`, {}).catch(() => null);
    await Promise.all(views.map((v) => v.page.context().close()));
  }
}

// A round whose player never guesses, looked at once "N s left for your next guess" shows. The wait is shortened by
// the Quick Test's own settings (the limit, and the point where the line shows, O71), not by another server path.
async function idle(browser: Browser, driver: Page, game: string, screens: readonly Screen[]) {
  const settings = { 'round.inactivityLimitS': 60, 'round.inactivityWarnS': 30 };
  const { code } = await makeMatch(driver, game, { countdownS: 3, settings });
  const views = await viewsOf(browser, code, screens);
  try {
    await driver.goto(gameUrl(`match/${code}`));
    await hostClicks(driver, { button: 'Start round' });
    await driver.keyboard.press('Escape');
    await driver.locator(OPEN_ROUND).first().waitFor({ timeout: 120_000 });
    for (const v of views)
      await v.page.getByTestId('inactivity-warning').waitFor({ timeout: 90_000 });
    await settle(driver, 1_500);
    await shoot(views, 'idle');
  } catch (error) {
    await driver.screenshot({ path: join(OUT, `failed-${game}-idle.png`) });
    throw error;
  } finally {
    await call(driver, `/matches/${code}/close`, {}).catch(() => null);
    await Promise.all(views.map((v) => v.page.context().close()));
  }
}

test('the review pictures', async ({ browser }) => {
  test.setTimeout(1_800_000);
  mkdirSync(OUT, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: OWNER_SIZES[0].width, height: OWNER_SIZES[0].height },
  });
  try {
    const driver = await context.newPage();
    // Whose server answers: before any sign-in or picture, the page on the run's port must be this game at this
    // clone's HEAD; the kit's message names what it found and what was expected, and the run stops.
    await driver.goto(`${SITE}/games/mini-games/`);
    await checkServerBuild(driver, { game: 'mini-games', commit: headCommit(REPO_ROOT) });
    await signIn(driver, MEMBERS.host);
    for (const game of GAMES) {
      const own = SCREENS.filter((s) => s.game === game);
      const first = own.filter((s) => s.moment === 'waiting');
      const rest = own.filter((s) => s.moment !== 'waiting' && s.moment !== 'idle');
      const quiet = own.filter((s) => s.moment === 'idle');
      if (first.length > 0) await waiting(browser, driver, game, first);
      if (rest.length > 0) await played(browser, driver, game, rest);
      if (quiet.length > 0) await idle(browser, driver, game, quiet);
    }
  } finally {
    writeFileSync(join(OUT, 'measures.json'), `${JSON.stringify(measures, null, 2)}\n`);
    await context.close();
  }
});
