/**
 * @file   e2e/mindGames.spec.ts
 * @module e2e
 * @brief  Journey 38: one round of Seasonal Mind Games with the owner playing along.
 *
 * Responsibility: 09 §4 journey 38: a Quick Test through the lobby with seed `acorn`, 7 bots,
 *                 total 60 s, delay 10 s, join 30 s, switches `perPlayer`; the intro names the
 *                 rule and the timing; for the first 10 s the feed counts down to the first
 *                 choices and no count is on the page; the player chooses Winter by a click, sees
 *                 it pressed at once, and sees "You chose Winter" and the bots' named first
 *                 choices only once they are 10 s old, each with its age; with the box ticked a
 *                 switch changes only the counts, unticked it adds a line with from → to, and its
 *                 icon flies only once it is in the feed; with reduced motion nothing flies; after
 *                 30 s a second browser that joins the match finds the buttons off with "Joining
 *                 this round has closed …" and a choice it sends anyway is refused with
 *                 `JOIN_CLOSED`; from 40 s the feed says every change is now a switch; at 50 s the
 *                 buttons are off and the feed says choices are closed while the reveal runs; the
 *                 result names the least chosen option under a headline ("Winter wins!") and
 *                 its line, lights it up, has no winners' table on a desktop (hidden,
 *                 O247 amended; the winners stay in the headline and the standings) and no
 *                 names in the cards, the winners' points equal to the standings' "This round"
 *                 and the totals (T340, O99); the round view fits 1280 × 720 with the chat docked
 *                 under it and no Chat button in the bar (O97), the flight band over no button,
 *                 line or chat, and 390 × 844 with the chat's bar; no season on
 *                 the intro or in the bar (O93), the strip's current phase and its delay line
 *                 (O92); every input
 *                 has a tooltip; axe passes.
 * Depends on:     @playwright/test, @axe-core/playwright, ./mindGames, ./play, @seasonal/kit/testing
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 38); docs/spec/02e-game-mind-games.md
 */
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { axeFinder, PHONE } from '@seasonal/kit/testing';

import { WIDE } from './guessGames.js';
import {
  feedHead,
  guessHttp,
  mindQuickTest,
  resultPoints,
  roundIdOf,
  startRound,
} from './mindGames.js';
import { noSideways } from './pageScroll.js';
import {
  abortMatch,
  call,
  closeAll,
  fitsScreen,
  person,
  roundOpen,
  visit,
  type Person,
} from './play.js';

const DRAFT = 'half a sentence';
const list = (page: Page) => page.locator('.round-main');
const choice = (page: Page, name: string) => page.getByRole('radio', { name: new RegExp(name) });

// The flight band's box overlaps no button, no line of the list and no chat. Boxes that meet edge to
// edge count as clear: Firefox's rects are float32 sums of the grid tracks, so a button's bottom can
// stand 0.00002 px under the band's top (measured: 291.78334 and 291.78333 at 390 x 844).
async function bandClear(page: Page): Promise<void> {
  const covered = await page.evaluate(() => {
    const band = document.querySelector('[data-testid="flight-band"]')?.getBoundingClientRect();
    if (band === undefined) return ['no band'];
    const touch = 0.01;
    const parts = document.querySelectorAll(
      '.mg-choice, .round-main li, [data-testid="chat-dock"]',
    );
    return [...parts]
      .filter((e) => {
        const o = e.getBoundingClientRect();
        return !(
          o.right <= band.left + touch ||
          o.left >= band.right - touch ||
          o.bottom <= band.top + touch ||
          o.top >= band.bottom - touch
        );
      })
      .map((e) => e.className);
  });
  expect(covered, 'the flight band covers nothing').toEqual([]);
}

// Counts every flight the page ever draws, however short.
async function countFlights(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { flights: number };
    w.flights = 0;
    new MutationObserver((records) => {
      for (const r of records)
        for (const n of r.addedNodes)
          if (n instanceof Element && n.matches('.mg-flight')) w.flights += 1;
    }).observe(document.body, { subtree: true, childList: true });
  });
}

const flightsSeen = (page: Page) =>
  page.evaluate(() => (window as unknown as { flights: number }).flights);

// Records whether a winning option ever lights up: the light lasts about 2 s from the result's
// first frame, which may come before the journey looks.
async function watchLight(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { lit: boolean };
    w.lit = false;
    new MutationObserver(() => {
      if (document.querySelector('.mg-option.sk-anim-win') !== null) w.lit = true;
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  });
}

// The kit's finder looks again once a fade has ended (kit v0.67.4, K239).
const findViolations = axeFinder(AxeBuilder);

async function axeClean(page: Page): Promise<void> {
  expect(await findViolations(page)).toEqual([]);
}

// The first 10 s: the feed counts down and shows no count; the own choice is pressed at once;
// its line and the bots' named lines come only once they are 10 s old, each with its age.
async function delayedFirstChoices(p: Person, opened: number): Promise<void> {
  // `\s`: the number and its s are joined by a no-break space.
  await expect(p.page.getByTestId('feed-note')).toHaveText(/^The first choices show in \d+\ss\.$/);
  await expect(p.page.locator('.mg-count')).toHaveCount(0);
  await choice(p.page, 'Winter').click();
  await expect(choice(p.page, 'Winter')).toHaveAttribute('aria-checked', 'true');
  await expect(list(p.page)).not.toContainText('chose');
  // A row's name and its words are apart in the row: the list's text holds both.
  await expect(list(p.page)).toContainText(/You\s*chose Winter\s*· \d+ s ago/, { timeout: 15_000 });
  expect(Date.now() - opened, 'the own line only once it is 10 s old').toBeGreaterThan(9_000);
  await expect(list(p.page)).toContainText(/bot-0\d\s*chose/, { timeout: 40_000 });
  await expect(feedHead(p.page)).toHaveText(/^10 seconds ago · \d+ players?$/);
}

// A hidden switch changes only the counts; a named one gets its line and its flight.
async function switches(p: Person): Promise<void> {
  const page = p.page;
  await page.getByLabel('Hide my switches').check();
  await choice(page, 'Autumn').click();
  await expect(choice(page, 'Autumn')).toHaveAttribute('aria-checked', 'true');
  await page.getByLabel('Hide my switches').uncheck();
  await page.waitForTimeout(1_500);
  await choice(page, 'Spring').click();
  const flight = page.locator('.mg-flight[data-from="autumn"][data-to="spring"]');
  await expect(flight).toHaveCount(0);
  // The icon flies once the switch reaches the feed, 10 s later, with its line.
  await expect(flight).toHaveCount(1, { timeout: 15_000 });
  await expect(list(page)).toContainText(/You\s*switched Autumn → Spring/, { timeout: 15_000 });
  // The own hidden switch has no line (a bot's switch from Winter may have one).
  await expect(list(page)).not.toContainText(/You\s*switched Winter/);
}

// After the join time a second browser joins the match: it may not enter the round.
async function lateJoiner(late: Person, host: Person, code: string, opened: number) {
  await expect.poll(() => Date.now() - opened, { timeout: 80_000 }).toBeGreaterThan(31_000);
  await call(late, 'POST', `/matches/${code}/join`, {});
  await visit(late, code);
  await expect(late.page.locator('.sk-message--error')).toHaveText(
    'Joining this round has closed. You can play the next round.',
  );
  const radios = late.page.getByRole('radio');
  for (const r of await radios.all()) await expect(r).toBeDisabled();
  const refused = await guessHttp(late, await roundIdOf(host, code), 'summer');
  expect(refused.body).toMatchObject({ code: 'JOIN_CLOSED' });
}

// From 40 s the feed has passed the join time; at 50 s choices close and the reveal runs.
async function lastPhases(p: Person, opened: number): Promise<void> {
  const note = p.page.getByTestId('feed-note');
  await expect.poll(() => Date.now() - opened, { timeout: 100_000 }).toBeGreaterThan(41_000);
  await expect(note).toHaveText(/^All \d+ choices are in\. Every change now is a switch\.$/);
  await expect.poll(() => Date.now() - opened, { timeout: 120_000 }).toBeGreaterThan(51_000);
  await expect(note).toHaveText(/^Choices are closed\. Revealing the last 10\ss of play/);
  for (const r of await p.page.getByRole('radio').all()) await expect(r).toBeDisabled();
}

// The chat docked under the round, not a panel from the bar (O97); a draft typed into it, not
// sent, which the result must still show (the chat is mounted once).
async function dockedChat(page: Page): Promise<void> {
  await expect(page.getByTestId('focus-chat')).toHaveCount(0);
  await expect(page.getByTestId('chat-dock')).toHaveAttribute('data-sk-view', 'desktop');
  await page.getByTestId('chat-dock').getByRole('textbox').fill(DRAFT);
}

// The result: the least chosen option named and lit, its winners with +1, the viewer's line.
async function result(p: Person): Promise<void> {
  await expect(p.page.getByTestId('result')).toBeVisible({ timeout: 20_000 });
  await expect(p.page.getByTestId('chat-dock').getByRole('textbox')).toHaveValue(DRAFT);
  // The result is a normal page (step B): it scrolls, and never sideways.
  await noSideways(p.page, 'the result');
  await expect(p.page.getByTestId('result-title')).toHaveText(/ wins?!$/);
  await expect(p.page.getByTestId('result-line')).toHaveText(
    /^Least chosen season · \d+ of \d+ chose · \d+ made no choice$/,
  );
  // The winners in their own panel, the cards without names, no placings table (O97, O99).
  await expect(p.page.getByTestId('placings')).toHaveCount(0);
  const options = p.page.getByTestId('mind-result');
  const lit = () => p.page.evaluate(() => (window as unknown as { lit: boolean }).lit);
  await expect.poll(lit, { message: 'a winning option lit up' }).toBe(true);
  await expect(options.getByText('✓ WINNER').first()).toBeVisible();
  // The winners' table stays hidden in the desktop view (O247 amended); what a player sees names
  // the winners: the headline, the cards (WINNER) above and the standings' "+N" here. After one
  // round the match totals are the round's points (T340).
  await expect(p.page.getByTestId('winners')).toBeHidden();
  await expect(p.page.getByTestId('match-standings')).toBeVisible();
  const got = await resultPoints(p.page);
  expect(
    Object.values(got.round).some((points) => points > 0),
    'someone won',
  ).toBe(true);
  expect(got.total, 'the match standings').toEqual(got.round);
}

// The hold is at its floor (T478; the total and the delay are what this journey asserts).
// Journey 38's round: the delay set by hand, its box turned off first (O96).
const BY_HAND = {
  'Total length': '60',
  'Hold before the result': '1',
  'Delay follows the total': 'off',
  Delay: '10',
  Switches: 'perPlayer',
};

// No season in the game (O93): the intro is the game's, with no season colour on the card (its
// first frame is the unit test's, O197), and the bar has no season pill.
async function expectSeasonlessIntro(page: Page): Promise<void> {
  const card = page.getByTestId('start-card');
  await expect(card.getByRole('heading', { level: 1 })).toHaveText('Seasonal Mind Games');
  await expect(page.getByTestId('round-season')).toHaveCount(0);
  await expect(card).not.toHaveAttribute('data-sk-season', /./);
}

test('journey 38: one round of Seasonal Mind Games, everything one delay late', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const p = await person(browser, 'host', WIDE);
  const calm = await person(browser, 'guest', WIDE);
  const late = await person(browser, 'player-2', WIDE);
  let code = '';
  try {
    code = await mindQuickTest(p, {
      fields: BY_HAND,
    });
    await startRound(p);
    await expect(p.page.getByTestId('start-card')).toContainText(
      'Pick a season. The least chosen wins. Join within 0:30 · choices close at 0:50 · everyone sees the round 10 s late',
    );
    await expectSeasonlessIntro(p.page);
    await roundOpen(p.page);
    const opened = Date.now();
    // The strip marks the phase the round is in (O92).
    await expect(p.page.locator('.sk-phase[aria-current="step"]')).toHaveAttribute(
      'data-sk-phase',
      'join',
    );
    await expect(p.page.getByTestId('delay-line')).toHaveText('You see the round 10 s late');
    await calm.page.emulateMedia({ reducedMotion: 'reduce' });
    await calm.page.goto(`./#/match/${code}`);
    await countFlights(calm.page);
    await countFlights(p.page);
    await delayedFirstChoices(p, opened);
    for (const box of await p.page.locator('.mg-choice').all()) {
      expect(await box.getAttribute('title')).toMatch(/^Choose \w+\. You can switch until 0:50\.$/);
    }
    expect(await p.page.locator('label.mg-hide').getAttribute('title')).toBeTruthy();
    await switches(p);
    // The same waves flew on the player's page, none on the reduced-motion one.
    expect(await flightsSeen(p.page)).toBeGreaterThan(0);
    expect(await flightsSeen(calm.page)).toBe(0);
    await dockedChat(p.page);
    await fitsScreen(p.page);
    await bandClear(p.page);
    await axeClean(p.page);
    await lateJoiner(late, p, code, opened);
    await watchLight(p.page);
    await lastPhases(p, opened);
    await p.page.setViewportSize(PHONE);
    await expect(p.page.getByTestId('chat-bar')).toBeVisible();
    await fitsScreen(p.page);
    await bandClear(p.page);
    await p.page.setViewportSize(WIDE);
    await result(p);
  } finally {
    if (code !== '') await abortMatch(p, code);
    await closeAll([p, calm, late]);
  }
});
