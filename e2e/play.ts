/**
 * @file   e2e/play.ts
 * @module e2e
 * @brief  People, matches and rounds for the journeys: one browser context per person.
 *
 * Responsibility: a person is a browser context signed in with the development sign-in (or a
 *                 guest session) and its page; `call` reaches the API as that person with the
 *                 CSRF header (`attempt` for an answer that may be a refusal); a host opens a
 *                 match the players join and watch (the host plays too, O16; `playerRow` is a
 *                 player's row in the waiting area); the host menu's
 *                 form creates a round, and `endRound` presses its End round; `fitsScreen`
 *                 checks the round view has no page scrollbar; `ownRows` are the viewer's own
 *                 rows of the round's guess list (O20) or of Guess The Number's "Just in" (O208), `ownRankRow` the viewer's row in a
 *                 scene's ranking at its place (O209), `ANSWER` and `COMMENT` a
 *                 row's parts in either; `search` plays a player's round from the screen only — the middle of what the
 *                 range and the player's own answers (in a scene game the Log panel's list,
 *                 opened for it) leave, until
 *                 the round ends or the player
 *                 solved — exactly as a person reading the screen would.
 *                 Matches are aborted at the end, never deleted (CLAUDE.md).
 * Depends on:     @playwright/test, ./play/stage (openHostConsole), ./testStack, @seasonal/kit/testing
 * Used by:        the journey specs (./rounds.spec, ./specials.spec, ./players.spec, ...), the
 *                 helpers ./guessGames, ./mindGames and ./focusPanels, ./sweepScreens
 * Spec:           docs/spec/09-testing-strategy.md §4; docs/spec/02-game-guess-the-number.md §12
 */
import {
  expect,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';
import { DESKTOP } from '@seasonal/kit/testing';

import { openHostConsole } from './play/stage.js';
import { CLIENT_URL } from './testStack.js';

export type Who = 'host' | 'admin' | 'player-1' | 'player-2' | 'player-3' | 'guest';

export interface Person {
  readonly who: Who;
  readonly ctx: BrowserContext;
  readonly page: Page;
}

// A browser's page names itself as the source of a write; Playwright's request context does
// not, and the server refuses a write that names nobody (the kit's writeCheck, T430).
export const FROM_THE_PAGE = { 'sec-fetch-site': 'same-origin' };

// The browser's pixel ratio: 1, or SK_SWEEP_DPR where a sweep looks at the owner's 150 % screen (O221).
export const DPR = Number(process.env['SK_SWEEP_DPR'] || 1);

// Signs a context in as that person (a guest session, or the development sign-in).
export async function devSignIn(ctx: BrowserContext, who: Who): Promise<void> {
  const [path, data] =
    who === 'guest' ? ['api/v1/auth/guest', {}] : ['api/v1/dev/sign-in', { as: who }];
  const r = await ctx.request.post(path, { data, headers: FROM_THE_PAGE });
  expect(r.ok(), `${who} signed in`).toBe(true);
}

export async function person(browser: Browser, who: Who, viewport = DESKTOP): Promise<Person> {
  const ctx = await browser.newContext({
    baseURL: `${CLIENT_URL}/`,
    viewport,
    deviceScaleFactor: DPR,
  });
  await devSignIn(ctx, who);
  const page = await ctx.newPage();
  await page.goto('./');
  return { who, ctx, page };
}

// One API request as that person, whatever its answer.
export async function attempt(
  p: Person,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  data?: unknown,
): Promise<{ readonly status: number; readonly body: unknown }> {
  const session = (await (await p.ctx.request.get('api/v1/session')).json()) as {
    csrfToken: string | null;
  };
  const r = await p.ctx.request.fetch(`api/v1${path}`, {
    method,
    headers: { ...FROM_THE_PAGE, 'x-csrf-token': session.csrfToken ?? '' },
    ...(data === undefined ? {} : { data }),
  });
  return { status: r.status(), body: r.status() === 204 ? undefined : await r.json() };
}

// An API request that must succeed.
export async function call<T>(
  p: Person,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  data?: unknown,
): Promise<T> {
  const answer = await attempt(p, method, path, data);
  expect(answer.status, `${method} ${path}`).toBeLessThan(400);
  return answer.body as T;
}

// A page of a person who was away loads the bundle, signs in and reads the match; on a runner
// that is shared with other jobs the 5 s default was not always enough (journey 40 on CI).
export async function visit(p: Person, code: string): Promise<void> {
  await p.page.goto(`./#/match/${code}`);
  await expect(p.page.getByTestId('match')).toBeVisible({ timeout: 20_000 });
}

// One player's row in the waiting area's list: name, team and connection (O26).
export function playerRow(p: Person, name: string): Locator {
  return p.page.getByTestId('match-players').locator('li', { hasText: name });
}

// A host's match with the players joined, every page on the match.
export async function openMatch(
  host: Person,
  players: readonly Person[],
  title = 'e2e',
): Promise<string> {
  const m = await call<{ code: string }>(host, 'POST', '/matches', {
    gameId: 'guess-the-number',
    title,
    maxPlayers: 10,
  });
  for (const p of players) await call(p, 'POST', `/matches/${m.code}/join`, {});
  for (const p of [host, ...players]) await visit(p, m.code);
  // Players count for the roster once their page watches the match (02 §4): wait for it.
  for (const p of players) {
    const name = p.who === 'admin' ? 'dev-admin' : `dev-${p.who}`;
    await expect(playerRow(host, name)).toContainText('online');
  }
  return m.code;
}

// The kit's fit is done (it marks a pending one, kit v0.68.0): measure only then.
export const fitDone = (page: Page) => expect(page.locator('[data-sk-fit-pending]')).toHaveCount(0);
// The round view is one screen: no page scrollbar (02 §12).
export async function fitsScreen(page: Page): Promise<void> {
  await fitDone(page);
  const [height, inner] = await page.evaluate(() => [
    document.scrollingElement?.scrollHeight ?? 0,
    window.innerHeight,
  ]);
  expect(height, 'the round view fits the screen').toBeLessThanOrEqual(inner);
}

// The host menu open: the round form or the running round's controls (O16).
export async function hostMenu(host: Person): Promise<void> {
  await expect(await openHostConsole(host.page)).toBeVisible();
}

// The host ends the running round from the menu. The secret's end may reach the host only now:
// then "End round" is gone and the click would wait for good (1 run in 20), so its failure
// counts only while `ended`, the result, is not yet in sight.
export async function endRound(host: Person, ended: Locator): Promise<void> {
  await hostMenu(host);
  const end = host.page.getByTestId('host-console').getByTestId('end-round');
  await end.click({ timeout: 10_000 }).catch(async (error: unknown) => {
    if (!(await ended.isVisible())) throw error;
  });
}

// The host fills the round form by the fields' labels, then creates and starts the round.
export async function hostRound(
  host: Person,
  fields: Readonly<Record<string, string>>,
): Promise<void> {
  await hostMenu(host);
  const form = host.page.getByTestId('round-form');
  for (const [label, value] of Object.entries(fields)) {
    // Not exact: a select's accessible name also holds its options' text. Only controls: the ±
    // button beside a number field is named after it ("Change the sign: Highest number").
    const field = form.getByLabel(label).and(form.locator('input, select'));
    if ((await field.evaluate((el) => el.tagName)) === 'SELECT') await field.selectOption(value);
    else await field.fill(value);
  }
  await form.getByTestId('create-start').click();
  // The round started: its view in focus mode, counting down (the intro, O36) or already open.
  await expect(host.page.getByTestId('game-bar')).toBeVisible();
}

// The round is open: the intro (10 s by default, OPEN (ab)) has given way to the round itself;
// the round bar stays from the countdown on (O46).
export async function roundOpen(page: Page): Promise<void> {
  await expect(page.locator('[data-testid="round-view"][data-status="open"]')).toBeVisible({
    timeout: 20_000,
  });
}

// The viewer's own rows of the round's one guess list, or of a scene game's "Just in" (Guess The
// Number's studio, O208: its newest four guesses), newest first (O20).
export function ownRows(page: Page): Locator {
  return page.locator(
    ':is([data-testid="guess-list"], [data-testid="just-in"]) li[data-own="true"]',
  );
}

// The viewer's own row of a scene's ranking at its place in the list: always there for a player,
// unlike its pinned copy, which is left out when the own row is the first (O209).
export function ownRankRow(page: Page): Locator {
  return page.getByTestId('ranking-rows').locator('li[data-own="true"]');
}

// A row's parts in either list: the platform's guess rows or the studio's "Just in" rows.
export const ANSWER = ':is(.round-answer, .gtn-answer)';
export const COMMENT = ':is(.round-comment, .gtn-comment)';

// The viewer's whole history in the platform's rows: the guess list, or in a scene game the open
// Log panel's list ("Guesses and events", ./logOpen).
const allOwn = (page: Page): Locator =>
  page.locator(':is([data-testid="guess-list"], [data-testid="all-list"]) li[data-own="true"]');

// A scene game shows only the newest four guesses (O208): the player opens the Log panel, as a
// person would, and leaves it open (beside the scene on a desktop, over the ranking on a phone,
// the input free either way). A list game's guess list holds every own row already.
async function logOpen(page: Page): Promise<void> {
  if ((await page.getByTestId('guess-list').count()) > 0) return;
  if ((await page.getByTestId('all-list').count()) > 0) return;
  await page
    .getByTestId('list-all')
    .click({ timeout: 3_000 })
    .catch(() => undefined);
}

// A number as the screen writes it, thousands separators included ("1,000,000", T114).
export const NUMBER = String.raw`-?\d{1,3}(?:,\d{3})+|-?\d+`;
export const shownNumber = (text: string): number => Number(text.replaceAll(',', ''));

// What the player knows, worked out as a person does (the server sends no narrowed range,
// O17): the range on screen, or the input's span while it is hidden, cut by their own answers.
async function stillPossible(page: Page): Promise<{ low: number; high: number }> {
  // The studio's range block ("between 1 and 1,000"), at every size (O208).
  const text =
    (await page
      .getByTestId('range')
      .textContent({ timeout: 3_000 })
      .catch(() => '')) ?? '';
  const shown = new RegExp(`(?:between )?(${NUMBER})(?: and |–)(${NUMBER})`).exec(text);
  let low = shown === null ? -1_000_000_000 : shownNumber(shown[1] ?? '');
  let high = shown === null ? 1_000_000_000 : shownNumber(shown[2] ?? '');
  const answers = await allOwn(page)
    .evaluateAll((items) =>
      items.map(
        (li) =>
          [
            Number(li.querySelector('.round-value')?.textContent.replaceAll(',', '')),
            li.querySelector<HTMLElement>('.round-answer')?.dataset['feedback'],
          ] as const,
      ),
    )
    .catch(() => []);
  for (const [value, feedback] of answers) {
    if (feedback === 'higher') low = Math.max(low, value + 1);
    if (feedback === 'lower') high = Math.min(high, value - 1);
  }
  return { low, high: Math.max(low, high) };
}

// Plays from the screen until the round ends or this player solved; returns the guesses made.
export async function search(p: Person, deadline = 120_000): Promise<number> {
  const page = p.page;
  const button = page.getByTestId('guess-button');
  const end = Date.now() + deadline;
  let guesses = 0;
  while (Date.now() < end) {
    if (await page.getByTestId('result').isVisible()) return guesses;
    await logOpen(page);
    // Every read is bounded: the round can end between two reads and take the list away.
    // The bounds leave room for a slow browser on a busy machine.
    const solved = await allOwn(page)
      .locator('[data-feedback="correct"]')
      .count()
      .catch(() => 0);
    if (solved > 0) return guesses;
    if (await button.isEnabled({ timeout: 3_000 }).catch(() => false)) {
      const b = await stillPossible(page);
      // The round may end between the check and the click: a short wait, then look again.
      const filled = await page
        .getByTestId('guess-input')
        .fill(String(Math.floor((b.low + b.high) / 2)), { timeout: 10_000 })
        .then(() => button.click({ timeout: 10_000 }))
        .then(() => true)
        .catch(() => false);
      if (filled) guesses += 1;
    }
    await page.waitForTimeout(250);
  }
  const seen = (await page.getByTestId('match').textContent())?.slice(0, 600) ?? '';
  throw new Error(`${p.who} did not finish in time; the page shows: ${seen}`);
}

export async function closeAll(people: readonly Person[]): Promise<void> {
  for (const p of people) await p.ctx.close();
}

// Teardown: the host aborts the match (never deleted: the event log is append-only).
export async function abortMatch(host: Person, code: string): Promise<void> {
  await call(host, 'POST', `/matches/${code}/abort`, { reason: 'e2e done' });
}
