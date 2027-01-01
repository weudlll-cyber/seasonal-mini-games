/**
 * @file   e2e/benchAdmin.spec.ts
 * @module e2e
 * @brief  The screen bench draws each area of the admin app as the live page does (kit K308, K319).
 *
 * Responsibility: for every area of the admin app (Live, Settings, Accounts, Seasons, Moderation, Abuse, Audit log,
 *                 Integration, Two-factor), at the owner's two windows (./benchKit): the live page's reading (the
 *                 answers the server gave it, `window.__admin.read`, apps/admin/src/bench/bench), the bench's drawing of
 *                 that reading (`?bench=<area>`, the same `App` answered from the recording) and the two pictures are
 *                 the same bytes. With `SMG_BENCH_RECORD=1` the 1280-wide run writes the reading to
 *                 apps/admin/src/bench/recordings/<area>.json instead (the dev accounts of the test stack, nobody's
 *                 data); check the file before it is committed (docs/HOW-TO-CHECK.md "The screen bench").
 * Depends on:     node:fs, node:path, @playwright/test, ./benchKit, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test, type Browser, type Page } from '@playwright/test';

import { context, keepBoth, WINDOWS, type BenchWindow } from './benchKit.js';
import { ADMIN_URL, REPO_ROOT } from './testStack.js';

const AREAS = [
  'live',
  'settings',
  'accounts',
  'seasons',
  'moderation',
  'abuse',
  'audit',
  'integration',
  'two-factor',
] as const;

const RECORD = process.env['SMG_BENCH_RECORD'] === '1';
const FRAME = '.admin-main';

interface Shot {
  readonly recording: { readonly state: { readonly now: number } };
  readonly box: unknown;
  readonly text: string;
  readonly picture: Buffer;
}

// A page is at rest when its requests are done and a moment has passed for what it draws on its own timers.
async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
}

// The page's reading, taken once two readings half a second apart are the same.
// A recording to keep is read with every stand-in; a reading drawn at once keeps the values as they are.
function reader(page: Page, area: string, keysOnly: boolean): () => Promise<string> {
  return (): Promise<string> =>
    page.evaluate(
      ([name, keys]) =>
        JSON.stringify(
          (
            window as never as { __admin: { read: (s: string, keysOnly: boolean) => unknown } }
          ).__admin.read(name, keys),
        ),
      [area, keysOnly] as const,
    );
}

// Two readings are the same when their props are (the clock in `state` moves on its own).
function sameProps(a: string, b: string): boolean {
  const props = (json: string): string =>
    JSON.stringify((JSON.parse(json) as { props: unknown }).props);
  return props(a) === props(b);
}

async function reading(page: Page, area: string, keysOnly: boolean): Promise<object> {
  const read = reader(page, area, keysOnly);
  await settle(page);
  let last = await read();
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(500);
    const next = await read();
    if (sameProps(next, last)) break;
    last = next;
  }
  return JSON.parse(last) as object;
}

async function liveArea(browser: Browser, w: BenchWindow, area: string): Promise<Shot> {
  const ctx = await context(browser, w, Date.now());
  try {
    const first = await ctx.newPage();
    await first.goto(`${ADMIN_URL}/`);
    await first.getByTestId('dev-admin').click();
    await expect(first.getByRole('navigation', { name: 'Areas' })).toBeVisible();
    await first.close();
    // A page of its own, so its answers are this area's and the session's alone.
    const page = await ctx.newPage();
    await page.goto(`${ADMIN_URL}/#/${area}`);
    await expect(page.locator(FRAME)).toBeVisible({ timeout: 20_000 });
    // The server's data moves while other tests run (rows come and go): the reading counts only when the page
    // still shows the same answers after the picture is taken, else the page is read and taken again.
    const read = reader(page, area, !RECORD);
    let shot: Shot | null = null;
    for (let i = 0; i < 6 && shot === null; i += 1) {
      const taken = await reading(page, area, !RECORD);
      const box = await page.locator(FRAME).boundingBox();
      const text = await page.locator(FRAME).innerText();
      const picture = await page.screenshot({ animations: 'disabled' });
      if (sameProps(await read(), JSON.stringify(taken)) || i === 5) {
        shot = {
          recording: { version: 1, screen: area, ...taken } as unknown as Shot['recording'],
          box,
          text,
          picture,
        };
      }
    }
    return shot as Shot;
  } finally {
    await ctx.close();
  }
}

async function benchArea(
  browser: Browser,
  w: BenchWindow,
  live: Shot,
  area: string,
): Promise<Shot> {
  const ctx = await context(browser, w, live.recording.state.now);
  try {
    const page = await ctx.newPage();
    await page.addInitScript(
      ([name, r]) => {
        (window as never as { __benchRecordings: unknown }).__benchRecordings = {
          [name]: r,
        };
      },
      [area, live.recording] as const,
    );
    await page.goto(`${ADMIN_URL}/?bench=${area}`);
    await expect(page.locator(FRAME)).toBeVisible({ timeout: 20_000 });
    await settle(page);
    await expect(page.locator('[data-sk-bench-error]')).toHaveCount(0);
    const used = await page.evaluate(
      () => (window as never as { __benchUsed?: string }).__benchUsed,
    );
    expect(used, `${area}: the recording the bench drew`).toBe("the test's recording");
    return {
      recording: live.recording,
      box: await page.locator(FRAME).boundingBox(),
      text: await page.locator(FRAME).innerText(),
      picture: await page.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

function keep(area: string, recording: Shot['recording']): void {
  const dir = join(REPO_ROOT, 'apps', 'admin', 'src', 'bench', 'recordings');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${area}.json`), `${JSON.stringify(recording, null, 2)}\n`);
}

test.describe.configure({ timeout: 120_000 });

for (const w of WINDOWS) {
  for (const area of AREAS) {
    test(`the bench draws the admin's ${area} at ${w.name} as the live page does`, async ({
      browser,
    }) => {
      const live = await liveArea(browser, w, area);
      if (RECORD) {
        if (w.width > 600) keep(area, live.recording);
        return;
      }
      const bench = await benchArea(browser, w, live, area);
      if (!bench.picture.equals(live.picture) || process.env['SMG_BENCH_KEEP'] === '1') {
        keepBoth(`admin-${area}`, w, live.picture, bench.picture);
      }
      expect(
        bench.text,
        `the bench's words of ${area} are the live page's; its reading: ${JSON.stringify(live.recording).slice(0, 2500)}`,
      ).toEqual(live.text);
      expect(bench.box, `the bench's frame of ${area} is the live frame's box`).toEqual(live.box);
      expect(
        bench.picture.equals(live.picture),
        `the bench picture of ${area} is the live one`,
      ).toBe(true);
    });
  }
}
