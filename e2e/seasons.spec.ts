/**
 * @file   e2e/seasons.spec.ts
 * @module e2e
 * @brief  Journeys 16 and 17: each season's intro and special in view, and a match without teams.
 *
 * Responsibility: journey 16, once per season with the range shown and the fast test
 *                 profile — the countdown is the intro screen with the season, its special
 *                 and its sentence, the secret line and the cooldown (O36), one screen at
 *                 1280 × 720 and at 390 × 844; once open, the top bar's pill names the special,
 *                 the desktop's special line says what it does and on a phone the pill's note
 *                 (T141); the special's banner appears in the scene's head in the season colour
 *                 (O35, T142, O208); Spring Herald's hint stays as a
 *                 highlighted line, Frost holds the player's answer with "answer arriving…";
 *                 the round view fits both sizes. Journey 17 — a Quick Test without teams
 *                 (O34): the waiting area has no team text, buttons or column, the round no
 *                 team tiles, the result no team result. Every match is aborted at the end.
 * Depends on:     @playwright/test, ./play, @seasonal/kit/testing
 * Spec:           docs/spec/09-testing-strategy.md §4 (journeys 16, 17); docs/spec/03-seasonal-specials.md §2, §5, §6
 */
import { expect, test, type Page } from '@playwright/test';
import { PHONE } from '@seasonal/kit/testing';

import { WIDE } from './guessGames.js';
import {
  abortMatch,
  call,
  closeAll,
  fitsScreen,
  hostMenu,
  ownRows,
  person,
  playerRow,
  roundOpen,
  type Person,
} from './play.js';

interface Season {
  readonly season: 'spring' | 'summer' | 'autumn' | 'winter';
  readonly name: string;
  readonly special: string;
  readonly rule: string;
  // The banner's text once the special fires.
  readonly banner: RegExp;
}

const SEASONS: readonly Season[] = [
  {
    season: 'spring',
    name: 'Spring',
    special: 'Spring Herald',
    rule: 'Everyone gets one free hint when the round opens.',
    banner: /^Spring Herald: everyone got a free hint\.$/,
  },
  {
    season: 'summer',
    name: 'Summer',
    special: 'Heatwave',
    rule: 'The waiting time between guesses gets shorter as the round goes on.',
    banner: /^Heatwave: waiting time is now \d+(\.\d)? s and keeps getting shorter\.$/,
  },
  {
    season: 'autumn',
    name: 'Autumn',
    special: 'Leaf Fall',
    rule: 'Every so often, some wrong numbers fall out of the game.',
    banner: /^Leaf Fall: \d+ numbers? fell\.$/,
  },
  {
    season: 'winter',
    name: 'Winter',
    special: 'Frost',
    rule: 'Answers arrive a few seconds late.',
    // At the opening only: a held answer is shown by its own row, not again by the banner.
    banner: /^Frost: answers arrive \d s late\.$/,
  },
];

// The card whole: nothing of it cut at its top or its foot (O110: above the docked chat).
async function cardWhole(page: Page): Promise<void> {
  const cut = await page.getByTestId('start-card').evaluate((card) => {
    const box = card.getBoundingClientRect();
    const parts = [...card.querySelectorAll('*')].map((e) => e.getBoundingClientRect());
    return {
      over: card.scrollHeight - card.clientHeight,
      top: Math.min(...parts.map((r) => r.top)) - box.top,
      foot: box.bottom - Math.max(...parts.map((r) => r.bottom)),
    };
  });
  expect(cut.over, 'the card holds its parts').toBeLessThanOrEqual(1);
  expect(cut.top, 'nothing cut at the top').toBeGreaterThanOrEqual(0);
  expect(cut.foot, 'nothing cut at the foot').toBeGreaterThanOrEqual(0);
}

// The intro fits the screen at both sizes; it ends back at the wide size.
async function introFits(page: Page, s: Season): Promise<void> {
  const intro = page.getByTestId('start-card');
  await expect(intro).toBeVisible();
  await expect(intro.getByRole('heading', { level: 1 })).toHaveText(s.name);
  await expect(intro.locator('.sk-start-special')).toHaveText(`${s.special}${s.rule}`);
  await expect(intro.getByTestId('intro-secret')).toHaveText(
    'Shared number between 1 and 1,000,000',
  );
  await expect(intro).toContainText('Cooldown 8.0 s between guesses');
  await fitsScreen(page);
  await cardWhole(page);
  await page.setViewportSize(PHONE);
  await expect(intro).toBeVisible();
  await fitsScreen(page);
  await cardWhole(page);
  await page.setViewportSize(WIDE);
}

// What sets the special off where the round alone does not: Frost needs a guess of the player.
async function provoke(page: Page, s: Season): Promise<void> {
  if (s.season !== 'winter') return;
  await expect(page.getByTestId('guess-button')).toBeEnabled({ timeout: 10_000 });
  await page.getByTestId('guess-input').fill('500000');
  await page.getByTestId('guess-button').click();
  await expect(ownRows(page).first()).toContainText('answer arriving…');
}

for (const s of SEASONS) {
  test(`journey 16 (${s.season}): the intro and ${s.special} in view, one screen`, async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const p = await person(browser, 'player-1', WIDE);
    let code = '';
    try {
      const started = await call<{ matchCode: string }>(p, 'POST', '/dev/quicktest', {
        seedText: 'acorn',
        season: s.season,
        bots: 1,
        rangeHigh: 1_000_000,
        rangeVisible: true,
        cooldownS: 8,
        countdownS: 10,
        fast: true,
      });
      code = started.matchCode;
      await p.page.goto(`./#/match/${code}`);
      await introFits(p.page, s);
      await roundOpen(p.page);
      // The banner in the list's head, in the season colour (fast profile: within seconds;
      // Spring Herald's at the opening). A desktop shows no Frost banner: its special line
      // says the same (T148); a phone's opening banner is the unit tests' (banner.test).
      const banner = p.page.getByTestId('special-banner');
      if (s.season === 'winter') await expect(banner).toBeEmpty();
      await provoke(p.page, s);
      // Spring Herald's banner stands only for the 5 s after the opening, which a slow runner
      // can miss (CI, night 7): its lasting line in the All list instead; the banner's own
      // timing is banner.test's.
      if (s.season === 'spring') {
        await p.page.getByTestId('list-all').click();
        await expect(p.page.getByTestId('all-list').getByText(s.banner)).toHaveCount(1);
        await p.page.keyboard.press('Escape');
      } else if (s.season !== 'winter') {
        await expect(banner).toHaveText(s.banner, { timeout: 15_000 });
      }
      await expect(p.page.getByTestId('round-special')).toHaveText(s.special);
      // A desktop's info column says the special's sentence on its line (T141).
      await expect(p.page.getByTestId('special-line')).toHaveText(`${s.special}: ${s.rule}`);
      if (s.season === 'spring') {
        await expect(p.page.getByTestId('hint')).toHaveText(/^Free hint: the number ends in \d\.$/);
      }
      await fitsScreen(p.page);
      await p.page.setViewportSize(PHONE);
      // A phone's pill names the season; the special is behind its note.
      await expect(p.page.getByTestId('round-season')).toBeVisible();
      await expect(p.page.getByTestId('round-season')).toHaveText(s.name);
      await p.page.getByTestId('special-info').click();
      // The round's mode, then the special's name and sentence (the mode for the phone).
      await expect(p.page.getByRole('note')).toContainText(/^(Shared|Individual) round\. /);
      await expect(p.page.getByRole('note')).toContainText(`${s.special}: ${s.rule}`);
      await p.page.keyboard.press('Escape');
      await fitsScreen(p.page);
    } finally {
      if (code !== '') await abortMatch(p, code);
      await closeAll([p]);
    }
  });
}

test('journey 17: a match without teams shows no team anywhere', async ({ browser }) => {
  test.setTimeout(120_000);
  const p: Person = await person(browser, 'player-1', WIDE);
  let code = '';
  try {
    const started = await call<{ matchCode: string }>(p, 'POST', '/dev/quicktest', {
      seedText: 'acorn',
      season: 'spring',
      bots: 2,
      rangeHigh: 1_000_000,
      lobby: true,
      teamMatch: false,
    });
    code = started.matchCode;
    await p.page.goto(`./#/match/${code}`);
    const area = p.page.getByTestId('waiting-area');
    await expect(playerRow(p, 'bot-02')).toContainText('online', { timeout: 10_000 });
    await expect(area).not.toContainText(/team/i);
    await expect(p.page.getByRole('group', { name: 'Season team' })).toHaveCount(0);
    await expect(playerRow(p, 'dev-player-1')).toHaveText(/^dev-player-1\s+(online|away)$/);
    await hostMenu(p);
    await p.page
      .getByTestId('host-console')
      .getByRole('button', { name: 'Start round', exact: true })
      .click();
    await roundOpen(p.page);
    await expect(p.page.getByTestId('team-tiles')).toHaveCount(0);
    // The host ends the round; its result has no team result.
    await hostMenu(p);
    await p.page
      .getByTestId('host-console')
      .getByRole('button', { name: 'End round', exact: true })
      .click();
    await expect(p.page.getByTestId('result')).toBeVisible({ timeout: 15_000 });
    await expect(p.page.getByTestId('team-result')).toHaveCount(0);
  } finally {
    if (code !== '') await abortMatch(p, code);
    await closeAll([p]);
  }
});
