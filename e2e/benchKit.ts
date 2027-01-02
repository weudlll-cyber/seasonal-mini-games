/**
 * @file   e2e/benchKit.ts
 * @module e2e
 * @brief  What the screen bench's proofs share: the two windows, a context with the clock held, the bench's page.
 *
 * Responsibility: the owner's two windows (1280 x 630 at 1.5, a phone 412 x 915 at 2.625), a browser context whose
 *                 clock stands still (the countdown reads the same at the reading and in the picture), the page's own
 *                 reading of a screen (`window.__game.read`, what the played match's recorder writes), the bench's
 *                 page for a recording (`#/bench/<name>`) once it has settled, and the place the two pictures of a
 *                 screen are kept for a look (reports/ is git-ignored, CLAUDE.md).
 * Depends on:     node:fs, node:path, @playwright/test, ./testStack
 * Used by:        ./bench.spec, ./benchScreens.spec
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  expect,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';

import { devSignIn, type Who } from './play.js';
import { CLIENT_URL, REPO_ROOT } from './testStack.js';

export interface BenchWindow {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
}

export const WINDOWS: readonly BenchWindow[] = [
  { name: '1280x630@1.5', width: 1280, height: 630, scale: 1.5 },
  { name: '412x915@2.625', width: 412, height: 915, scale: 2.625 },
];

// Where the two pictures are kept for a look: always with SMG_BENCH_KEEP=1, else when they differ.
export function keepBoth(name: string, w: BenchWindow, live: Buffer, bench: Buffer): void {
  const dir = join(REPO_ROOT, 'reports', 'bench');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}-${w.name}-live.png`), live);
  writeFileSync(join(dir, `${name}-${w.name}-bench.png`), bench);
}

export async function context(
  browser: Browser,
  w: BenchWindow,
  time?: number,
): Promise<BrowserContext> {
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

// A page is at rest when its requests are done, the kit's fit has no call pending (its own mark, read only) and a
// moment has passed for what the page draws on its own timers.
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => document.querySelector('[data-sk-fit-pending]') === null, null, {
    timeout: 10_000,
  });
  await page.waitForTimeout(1500);
}

// What the page offers the recorder, with the frame's box the live page gave the screen.
// It is taken once two readings half a second apart are the same: a page that still loads (the lobby's list of
// matches) is not read half-way.
export async function reading(page: Page, screen: string): Promise<unknown> {
  const read = (): Promise<string> =>
    page.evaluate(
      (name) =>
        JSON.stringify(
          (window as never as { __game: { read: (s: string) => unknown } }).__game.read(name),
        ),
      screen,
    );
  await settle(page);
  let last = await read();
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(500);
    const next = await read();
    if (next === last) break;
    last = next;
  }
  return JSON.parse(last) as unknown;
}

// The bench's page for a recording, and its frame once the page has settled.
export async function benchFrame(page: Page, name: string, frame: string): Promise<Locator> {
  await page.goto(`./#/bench/${name}`);
  const box = page.locator(frame);
  await expect(box).toBeVisible();
  await settle(page);
  return box;
}

interface Shot {
  readonly recording: { readonly state: { readonly now: number } };
  readonly box: unknown;
  readonly picture: Buffer;
  readonly facts: unknown;
}

// What decides the kit's fit, read from a page as it stands (read only): the root's font size and every element
// that carries the kit's fit marks, with the marks. Kept beside the two pictures when they differ.
async function fitFacts(page: Page): Promise<unknown> {
  return page.evaluate(() => ({
    rootFontSize: getComputedStyle(document.documentElement).fontSize,
    fitted: Array.from(document.querySelectorAll('[data-sk-fit], [data-sk-fit-scale]')).map(
      (el) => ({
        tag: el.tagName.toLowerCase(),
        testid: el.getAttribute('data-testid'),
        className: el.getAttribute('class'),
        fit: el.getAttribute('data-sk-fit'),
        scale: el.getAttribute('data-sk-fit-scale'),
        fontSize: getComputedStyle(el).fontSize,
        box: [el.clientWidth, el.clientHeight, el.scrollWidth, el.scrollHeight].join('x'),
        // The chain above it: what gives it its room.
        above: ((): string[] => {
          const chain: string[] = [];
          for (let p = el.parentElement; p !== null; p = p.parentElement) {
            chain.push(
              [
                p.tagName.toLowerCase(),
                p.getAttribute('class') ?? '',
                p.clientWidth,
                p.clientHeight,
              ].join(' ') +
                ' ' +
                getComputedStyle(p).display +
                '/' +
                getComputedStyle(p).overflowY,
            );
          }
          return chain;
        })(),
      }),
    ),
    html: Array.from(document.documentElement.attributes).map((a) => `${a.name}=${a.value}`),
  }));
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
export interface Target {
  // The page, and who looks at it.
  readonly url: string;
  readonly who?: Who;
  readonly screen: string;
  readonly frame: string;
  // Something the live page shows only once its own timers have run (Mind Games' reveal); the reading waits for it.
  readonly ready?: string;
}

async function liveScreen(browser: Browser, w: BenchWindow, t: Target): Promise<Shot> {
  const { screen, frame } = t;
  const ctx = await context(browser, w, Date.now());
  try {
    await devSignIn(ctx, t.who ?? 'player-1');
    const page = await ctx.newPage();
    await noChat(page);
    await page.goto(t.url);
    await expect(page.locator(frame)).toBeVisible({ timeout: 20_000 });
    if (t.ready !== undefined) {
      await expect(page.locator(t.ready)).toBeVisible({ timeout: 30_000 });
    }
    const taken = await reading(page, screen);
    expect(taken, `the page reads its ${screen} screen`).toBeTruthy();
    return {
      recording: { version: 1, screen, ...(taken as object) } as unknown as Shot['recording'],
      box: await page.locator(frame).boundingBox(),
      picture: await page.screenshot({ animations: 'disabled' }),
      facts: await fitFacts(page),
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
      facts: await fitFacts(page),
    };
  } finally {
    await ctx.close();
  }
}

export async function prove(browser: Browser, w: BenchWindow, t: Target): Promise<void> {
  const { screen, frame } = t;
  const live = await liveScreen(browser, w, t);
  const bench = await benchScreen(browser, w, live, frame);
  if (!bench.picture.equals(live.picture) || process.env['SMG_BENCH_KEEP'] === '1') {
    keepBoth(screen, w, live.picture, bench.picture);
    const facts = JSON.stringify({ live: live.facts, bench: bench.facts }, null, 2);
    writeFileSync(join(REPO_ROOT, 'reports', 'bench', `${screen}-${w.name}-facts.json`), facts);
  }
  expect(bench.box, `the bench's frame of ${screen} is the live frame's box`).toEqual(live.box);
  expect(bench.picture.equals(live.picture), `the bench picture of ${screen} is the live one`).toBe(
    true,
  );
}
