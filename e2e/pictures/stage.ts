/**
 * @file   e2e/pictures/stage.ts
 * @module e2e/pictures
 * @brief  The host's two screens on the running local preview, and one picture of a moment.
 *
 * Responsibility: signs the preview's host in on the owner's screen (1279 × 663 at 150 %) and on a
 *                 phone (390 × 844), reaches the API as that host, and takes one moment at both:
 *                 the picture, then the kit probe on the live state (cut text, parts outside,
 *                 overlaps, the "More below" signs). The pictures and `probe.txt` go to
 *                 `reports/pictures/` (git-ignored).
 * Depends on:     node:fs, @playwright/test, @seasonal/kit/testing, ../sweepLooks
 * Used by:        ./games, ./run
 * Spec:           docs/spec/09-testing-strategy.md §4; DECISIONS O230; docs/HOW-TO-CHECK.md §8
 */
import { appendFileSync, mkdirSync } from 'node:fs';

import { devices, type Browser, type Page } from '@playwright/test';
import { probe } from '@seasonal/kit/testing';

import { ROWS, stageOverlapsOf } from '../sweepLooks.js';

export const SITE = 'http://127.0.0.1:4410';
const API = `${SITE}/games/mini-games/api/v1`;
const SIGN_IN = `${SITE}/login?next=%2Fgames%2Fmini-games%2Fauth%2Fwebsite&as=1001`;
export const OUT = new URL('../../reports/pictures/', import.meta.url);

export interface Screens {
  // The host's window at the owner's screen; the host's actions are made here.
  readonly desk: Page;
  readonly phone: Page;
}

const DESK = { viewport: { width: 1279, height: 663 }, deviceScaleFactor: 1.5 };
const PHONE = { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } };

async function signedIn(browser: Browser, options: Parameters<Browser['newContext']>[0]) {
  const ctx = await browser.newContext({ ...options, colorScheme: 'light' });
  // tsx names the functions it compiles; a page has no such helper of its own.
  await ctx.addInitScript('globalThis.__name = (f) => f');
  const page = await ctx.newPage();
  await page.goto(SIGN_IN);
  await page.waitForLoadState('networkidle');
  return page;
}

export async function screens(browser: Browser): Promise<Screens> {
  mkdirSync(OUT, { recursive: true });
  return { desk: await signedIn(browser, DESK), phone: await signedIn(browser, PHONE) };
}

// One write to the games' API as the signed-in host.
export function post<T>(page: Page, path: string, body: unknown): Promise<T> {
  return page.evaluate(
    async ([api, route, data]) => {
      const s = (await (await fetch(`${api}/session`)).json()) as { csrfToken: string };
      const r = await fetch(`${api}${route}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': s.csrfToken },
        body: data,
      });
      if (!r.ok) throw new Error(`${route}: ${String(r.status)}`);
      return r.status === 204 ? null : ((await r.json()) as unknown);
    },
    [API, path, JSON.stringify(body)] as const,
  ) as Promise<T>;
}

export const matchUrl = (code: string): string => `${SITE}/games/mini-games/#/match/${code}`;

const FINDINGS = ['cut', 'outside', 'overlaps', 'signOverlaps', 'signJumps', 'signWords'] as const;

// One moment of the play-through at both screens: both pictures at once (a reveal lasts seconds),
// then the probe's findings on each.
export async function moment(s: Screens, game: string, name: string): Promise<void> {
  const both = [
    ['desk', s.desk],
    ['phone', s.phone],
  ] as const;
  await Promise.all(
    both.map(([size, page]) =>
      page.screenshot({
        path: new URL(`${game}-${name}-${size}.png`, OUT).pathname.replace(/^\/(\w:)/, '$1'),
      }),
    ),
  );
  for (const [size, page] of both) {
    const file = `${game}-${name}-${size}`;
    const seen = await probe(page, undefined, stageOverlapsOf(game, game in ROWS), {});
    const found = FINDINGS.filter((k) => seen[k].length > 0).map(
      (k) => `${k} ${String(seen[k].length)} ${JSON.stringify(seen[k].slice(0, 4))}`,
    );
    appendFileSync(new URL('probe.txt', OUT), `${file}: ${found.join('; ') || 'clean'}\n`);
    console.log(file, found.length === 0 ? 'clean' : found.join('; '));
  }
}
