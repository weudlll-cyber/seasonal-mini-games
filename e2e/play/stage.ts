/**
 * @file   e2e/play/stage.ts
 * @module e2e/play
 * @brief  The played match's server, its members and the calls made as one of them.
 *
 * Responsibility: the local preview's addresses (`pnpm preview:website`), signing a page in as one
 *                 of the preview's members, a call of the games' API with that page's session,
 *                 and the host console opened (both the journeys' and the played match's host).
 *                 `SMG_PLAY_MODE=standalone` (../play.config) plays the game without the website:
 *                 the browser tests' own test server behind a player client on the game's fixed
 *                 port, each member signed in by the development sign-in as the account of the
 *                 same part; unset, the preview.
 * Depends on:     @playwright/test
 * Used by:        ./driver, ./script, ../play, ../play.spec, ../play.config
 * Spec:           docs/spec/09-testing-strategy.md §7; docs/HOW-TO-CHECK.md §8
 */
import type { Locator, Page } from '@playwright/test';

export const STANDALONE = process.env['SMG_PLAY_MODE'] === 'standalone';

// The game's fixed port (package.json "seasonalKit", which sk-play holds a run to): the preview's,
// or standalone the player client's; the review pictures' run names its own (SMG_PREVIEW_PORT,
// ../review.config).
export const PLAY_PORT = Number(process.env['SMG_PREVIEW_PORT'] ?? 4410);
export const SITE = `http://127.0.0.1:${String(PLAY_PORT)}`;
// Under the website the game lives at its path; on its own at the root.
const BASE = STANDALONE ? SITE : `${SITE}/games/mini-games`;
const API = `${BASE}/api/v1`;

export const gameUrl = (route: string): string => `${BASE}/#/${route}`;

// The preview's members by the number its stand-in signs in with; standalone, the development
// accounts in the same parts (host, player, the player who leaves, spectator).
const DEV_ACCOUNTS: Readonly<Record<number, string>> = {
  1001: 'host',
  1002: 'player-1',
  1003: 'player-2',
  1004: 'player-3',
};

export async function signIn(page: Page, member: number): Promise<void> {
  if (STANDALONE) {
    // A write names its source as a page does (the kit's writeCheck, ../play FROM_THE_PAGE).
    const r = await page.context().request.post(`${API}/dev/sign-in`, {
      data: { as: DEV_ACCOUNTS[member] },
      headers: { 'sec-fetch-site': 'same-origin' },
    });
    if (!r.ok())
      throw new Error(`member ${String(member)} was not signed in (${String(r.status())})`);
    return;
  }
  const next = encodeURIComponent('/games/mini-games/auth/website');
  await page.goto(`${SITE}/login?next=${next}&as=${String(member)}`);
  await page.waitForLoadState('networkidle');
}

// The host console of a page, opened by the host menu's button if it is not showing.
export async function openHostConsole(page: Page): Promise<Locator> {
  const panel = page.getByTestId('host-console');
  if (!(await panel.isVisible())) await page.getByTestId('host-menu').click();
  return panel;
}

// The header of a request the driver makes, so that the count of a page's own loads (./driver
// `measuring`) leaves it out.
export const DRIVER_HEADER = 'x-smg-driver';

// One call with the page's own session; a write carries its CSRF token. Null for a refusal or
// an empty answer.
export function call<T>(page: Page, path: string, body?: unknown): Promise<T | null> {
  return page.evaluate(
    async ([url, data, mark]) => {
      const api = url.slice(0, url.indexOf('/v1/') + 3);
      let init: RequestInit = { headers: { [mark]: '1' } };
      if (data !== null) {
        const s = (await (await fetch(`${api}/session`)).json()) as { csrfToken: string };
        const headers = {
          'content-type': 'application/json',
          'x-csrf-token': s.csrfToken,
          [mark]: '1',
        };
        init = { method: 'POST', headers, body: data };
      }
      const r = await fetch(url, init);
      if (!r.ok || r.status === 204) return null;
      return (await r.json()) as unknown;
    },
    [`${API}${path}`, body === undefined ? null : JSON.stringify(body), DRIVER_HEADER] as const,
  ) as Promise<T | null>;
}
