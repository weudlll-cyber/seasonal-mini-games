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

// What the page offers the recorder, with the frame's box the live page gave the screen.
export async function reading(page: Page, screen: string): Promise<unknown> {
  await page.waitForTimeout(1500);
  return page.evaluate(
    (name) => (window as never as { __game: { read: (s: string) => unknown } }).__game.read(name),
    screen,
  );
}

// The bench's page for a recording, and its frame once the page has settled.
export async function benchFrame(page: Page, name: string, frame: string): Promise<Locator> {
  await page.goto(`./#/bench/${name}`);
  const box = page.locator(frame);
  await expect(box).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
  return box;
}
