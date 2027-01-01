/**
 * @file   e2e/sweepScreens.ts
 * @module e2e
 * @brief  The screens of the layout sweep (K67) and how each one opens itself.
 *
 * Responsibility: the player's pages (the lobby, seen signed out, as a player and as a host,
 *                 with the floor of one match whole under its welcome box, O183), each game's waiting area, start card, running round (with
 *                 its Players panel and the chat where the size folds them away), result and
 *                 verify page (the admin areas are ./sweepAdmin's). A page is loaded anew for each window
 *                 size (the sweep resizes before `open`), its fonts and themes sharing that
 *                 load; a game's matches are ./sweepMatches'. What a screen leaves out of the
 *                 findings, or declares as an intended overlap or motion, is named with the
 *                 owner's decision; the floors too (a scene's, ./sweepLooks; the result's
 *                 placings, K138).
 * Depends on:     @playwright/test, @seasonal/kit/testing, ./ownerWindows, ./play, ./sweepLooks, ./sweepMatches
 * Used by:        ./sweep.spec, ./sweepAdmin, ./compare.spec, ./fit.spec
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 47)
 */
import { expect, type Page } from '@playwright/test';
import type { IntendedMotion, SweepScreen, VisibleFloor } from '@seasonal/kit/testing';

import { OWNER_SIZES } from './ownerWindows.js';
import { devSignIn, hostMenu, roundOpen, type Person } from './play.js';
import { floorsOf, objectFloors, ROWS, SHEET, stageOverlapsOf } from './sweepLooks.js';
import { matchesOf, type Matches } from './sweepMatches.js';

// What each page last loaded: its address and the window it loaded in.
const loaded = new WeakMap<Page, string>();

// A page of an app, loaded anew for each address and window size (the fonts and themes of one
// size share a load: the sweep sets both on the page). True when it did load.
export async function load(page: Page, url: string): Promise<boolean> {
  const size = page.viewportSize();
  const key = `${url} ${String(size?.width)}x${String(size?.height)}`;
  if (loaded.get(page) === key) return false;
  await page.goto(url);
  await page.reload();
  loaded.set(page, key);
  return true;
}

// The same, then waits for the part that says the page is there.
async function show(page: Page, url: string, ready: string | RegExp): Promise<boolean> {
  const anew = await load(page, url);
  await expect(page.getByTestId(ready).first()).toBeVisible({ timeout: 20_000 });
  return anew;
}

const pageScreen = (
  name: string,
  hash: string,
  ready: string | RegExp,
  floors: readonly VisibleFloor[] = [],
): SweepScreen => ({
  name,
  ...(floors.length === 0 ? {} : { floors }),
  open: async (page) => {
    await show(page, `./#/${hash}`, ready);
  },
});

// The lobby shows the first open match whole under its welcome box, for every viewer (O183).
const LOBBY_FLOOR: VisibleFloor = {
  selector: '[data-testid="matches"] li',
  least: 1,
  first: true,
  decision: 'O183',
};

// A new session for the same person, before a screen's looks at a window size: the server
// allows a session 120 requests a minute (03 §13), which a fast runner would pass otherwise.
export async function freshSession(p: Person): Promise<void> {
  await p.ctx.clearCookies();
  await devSignIn(p.ctx, p.who);
}

export const SIGNED_OUT: readonly SweepScreen[] = [
  pageScreen('lobby signed out', '', 'lobby', [LOBBY_FLOOR]),
  pageScreen('sign-in', 'sign-in', 'sign-in-form'),
  pageScreen('leaderboard signed out', 'leaderboard', 'leaderboard'),
];

// The lobby as a host sees it: with the form that opens a match and the Quick Test's link.
export const HOST_PAGES: readonly SweepScreen[] = [
  pageScreen('lobby as host', '', 'lobby', [LOBBY_FLOOR]),
];

export const PLAYER_PAGES: readonly SweepScreen[] = [
  pageScreen('lobby', '', 'lobby', [LOBBY_FLOOR]),
  pageScreen('quick test', 'quick-test', 'quick-test'),
  pageScreen('leaderboard', 'leaderboard', 'leaderboard'),
  pageScreen('profile', 'players/dev-player-1', /^profile-(facts|missing)$/),
  pageScreen('account', 'account', /^(account-no-password|password-form)$/),
];

// A part the size folds behind a button: opened where the button shows, else the screen as is.
async function unfold(page: Page, button: string): Promise<void> {
  const control = page.getByTestId(button);
  if (await control.isVisible()) await control.click();
}

// What the sweep leaves out: things the owner decided, which stay as they are.
// T150, at 100 % text: a desktop row's comment gives way first, with an ellipsis, its whole
// text in its tooltip; never the guess or the answer.
const COMMENT = 'cut text: [guess-list] span.round-comment';
// O279: Guess The Number's comment, in "Just in" and in the ranking, is shown whole or not at all; where
// it does not fit it wraps below its one-line box, which clips it, so it is left out and nothing shows cut.
const COMMENT_WHOLE = [
  'cut by [just-in] span.gtn-comment',
  'cut by [ranking-rows] span.gtn-rank-comment',
];
const ROUND = [COMMENT, ...COMMENT_WHOLE];
// O332 (2026-12-30): the season name on a Mind Games card is as large as fits the card, which at a large root font is
// no token size; this one element is left out of the text-size check, every other text keeps the rule.
const CARD_NAME = 'text size outside the tokens: [mind-table] span.mg-name';
const roundAllow = (game: string): readonly string[] =>
  game === 'mind-games' ? [...ROUND, CARD_NAME] : ROUND;
// O99 (the owner's reference): in a series' pause the bar under "Round 3 in 0:11" runs down to
// the next round, a step a second, so it is meant to keep moving.
const COUNTDOWN: IntendedMotion = { selector: '.next-round-fill', decision: 'O99' };
// The stage's intended overlaps (./sweepLooks): a scene game is one with a floor of ranking rows.
const stageOverlaps = (game: string) => stageOverlapsOf(game, game in ROWS);

// O179, K138 (as amended by kit v0.50.1): every result keeps its first three placings wholly in
// view at every size and font. The sizes below are the owner's windows and the narrow and low
// ones; where head, the reveal's 4 rem and three real rows do not fit, the sweep accepts the
// result's own scroll exactly there. Amended by the owner's
// rule of 2026-12-14 (O254, O255, O257): at the kit's floor (1024 x 600, where the fit is at 0.6) the
// lists give way to their first row, by the kit's `data-sk-fit-floor`
// so there the floor is one row; at every other size it stays three. A least of the sweep (the
// count of rows wholly in sight, the viewer's own row among them where it stands); the kit's rule of
// v0.68.0 reserves three rows besides the own one, which keeps these floors true and moves none.
const PLACINGS_FLOOR: VisibleFloor = {
  selector: '[data-testid="placings"] tbody tr',
  least: 3,
  first: true,
  decision: 'O179, K138',
};
const AT_THE_FIT_FLOOR = { width: 1024, height: 600 };
const PLACINGS_FLOORS: readonly VisibleFloor[] = [
  {
    ...PLACINGS_FLOOR,
    sizes: [
      { width: 1920, height: 950 },
      { width: 1280, height: 759 },
      { width: 1280, height: 720 },
      { width: 899, height: 700 },
      { width: 900, height: 901 },
      ...OWNER_SIZES.map(({ width, height }) => ({ width, height })),
      { width: 320, height: 568 },
    ],
  },
  {
    ...PLACINGS_FLOOR,
    least: 1,
    sizes: [AT_THE_FIT_FLOOR],
    decision: 'O179 as amended by O254, O255, O257',
  },
];

// The running round with its floor, opened once its rows are there.
function listRound(game: string, matches: Matches): SweepScreen {
  const floor = ROWS[game];
  return {
    name: 'round',
    allow: roundAllow(game),
    intendedOverlaps: stageOverlaps(game),
    // The newest rows, the list's first, or the ranking's best (K116).
    ...(floor === undefined ? {} : { floors: floorsOf(game, floor) }),
    open: async (page) => {
      await showRound(page, matches);
      if (floor === undefined) return;
      await expect
        .poll(() => page.locator(floor.selector).count())
        .toBeGreaterThanOrEqual(floor.least);
    },
  };
}

// The running round, open; true when this look loaded it. A bot can solve a round at any
// guess, also while the page opens: then another is taken, three at the most.
async function showRound(page: Page, matches: Matches): Promise<boolean> {
  const open = page.locator('[data-testid="round-view"][data-status="open"]');
  const result = page.getByTestId('result').first();
  const url = async () => `./#/match/${await matches.round()}`;
  let anew = await load(page, await url());
  for (let taken = 0; taken < 3; taken += 1) {
    await expect(open.or(result).first()).toBeVisible({ timeout: 20_000 });
    if (!(await result.isVisible())) return anew;
    await matches.dropRound();
    anew = await load(page, await url());
  }
  await expect(open).toBeVisible({ timeout: 20_000 });
  return anew;
}

// The running round with a folded part unfolded: a sheet (the Players panel) has its overlaps,
// and beside it a scene's object stays whole on a desktop too (O209).
function unfolded(
  game: string,
  matches: Matches,
  { name, button, sheet }: { readonly name: string; readonly button: string; sheet: boolean },
): SweepScreen {
  return {
    name: `round, ${name}`,
    allow: roundAllow(game),
    intendedOverlaps: [...stageOverlaps(game), ...(sheet ? SHEET : [])],
    ...(sheet && game in ROWS ? { floors: objectFloors(game) } : {}),
    open: async (page) => {
      if (await showRound(page, matches)) await unfold(page, button);
    },
  };
}

// The round's result: where the page shows the round running (the first time, or a series that
// went on to its next round) the host ends it.
function resultOf(p: Person, matches: Matches): (page: Page) => Promise<void> {
  return async (page) => {
    const anew = await load(page, `./#/match/${await matches.round()}`);
    const result = page.getByTestId('result').first();
    await expect(result.or(page.getByTestId('round-view')).first()).toBeVisible({
      timeout: 20_000,
    });
    if (!anew || (await result.isVisible())) return;
    await roundOpen(page);
    await hostMenu(p);
    await page.getByRole('button', { name: 'End round', exact: true }).click();
    await expect(result).toBeVisible({ timeout: 20_000 });
    matches.keepRound();
    // Loaded afresh next time, as the result's own page.
    loaded.delete(page);
    await load(page, page.url());
    await expect(result).toBeVisible({ timeout: 20_000 });
  };
}

// The verify page of that result, found once from its fairness proof.
function verifyOf(result: (page: Page) => Promise<void>): (page: Page) => Promise<void> {
  let verify = '';
  return async (page) => {
    if (verify === '') {
      await result(page);
      await page.getByTestId('proof').getByText('Fairness proof').click();
      await page.getByRole('link', { name: 'Verify this round' }).click();
      await expect(page.getByTestId('seed-check')).toBeVisible();
      verify = page.url();
    }
    await show(page, verify, 'seed-check');
  };
}

export function gameScreens(p: Person, game: string, codes: string[]): readonly SweepScreen[] {
  const matches = matchesOf(p, game, codes, ROWS[game]?.least ?? null);
  const result = resultOf(p, matches);
  const match = async (page: Page, code: Promise<string>, ready: string): Promise<void> => {
    await show(page, `./#/match/${await code}`, ready);
  };
  const screens: SweepScreen[] = [
    { name: 'waiting', open: (page) => match(page, matches.waiting(), 'waiting-area') },
    {
      name: 'start card',
      open: (page) => match(page, matches.card(), 'start-card'),
    },
    listRound(game, matches),
    unfolded(game, matches, { name: 'players', button: 'focus-players', sheet: true }),
    unfolded(game, matches, { name: 'chat', button: 'chat-bar', sheet: false }),
    {
      name: 'result',
      intendedMotion: game === 'mind-games' ? [COUNTDOWN] : [],
      // Mind Games' result has no placings table (its own panel, ../games/mind-games/web).
      floors: game === 'mind-games' ? [] : PLACINGS_FLOORS,
      open: result,
    },
    {
      name: 'match over',
      open: (page) => match(page, matches.over(), 'match-summary'),
    },
  ];
  // Mind Games shows no fairness proof, so it has no verify page.
  if (game !== 'mind-games') screens.push({ name: 'verify', open: verifyOf(result) });
  return screens;
}
