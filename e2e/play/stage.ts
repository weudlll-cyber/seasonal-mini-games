/**
 * @file   e2e/play/stage.ts
 * @module e2e/play
 * @brief  The played match's server, its members and the calls made as one of them.
 *
 * Responsibility: the local preview's addresses (`pnpm preview:website`), signing a page in as one
 *                 of the preview's members, a call of the games' API with that page's session,
 *                 and the host console opened (both the journeys' and the played match's host).
 * Depends on:     @playwright/test
 * Used by:        ./driver, ./script, ../play
 * Spec:           docs/spec/09-testing-strategy.md §7; docs/HOW-TO-CHECK.md §8
 */
import type { Locator, Page } from '@playwright/test';

// The owner's preview port; the review pictures' run names its own (SMG_PREVIEW_PORT, ../review.config).
export const SITE = `http://127.0.0.1:${process.env['SMG_PREVIEW_PORT'] ?? '4410'}`;
const API = `${SITE}/games/mini-games/api/v1`;

export const gameUrl = (route: string): string => `${SITE}/games/mini-games/#/${route}`;

// The preview's members, by the number its stand-in signs in with (`&as=`).
export async function signIn(page: Page, member: number): Promise<void> {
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

// One call with the page's own session; a write carries its CSRF token. Null for a refusal or
// an empty answer.
export function call<T>(page: Page, path: string, body?: unknown): Promise<T | null> {
  return page.evaluate(
    async ([url, data]) => {
      const api = url.slice(0, url.indexOf('/v1/') + 3);
      let init: RequestInit = {};
      if (data !== null) {
        const s = (await (await fetch(`${api}/session`)).json()) as { csrfToken: string };
        const headers = { 'content-type': 'application/json', 'x-csrf-token': s.csrfToken };
        init = { method: 'POST', headers, body: data };
      }
      const r = await fetch(url, init);
      if (!r.ok || r.status === 204) return null;
      return (await r.json()) as unknown;
    },
    [`${API}${path}`, body === undefined ? null : JSON.stringify(body)] as const,
  ) as Promise<T | null>;
}
