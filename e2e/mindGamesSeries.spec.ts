/**
 * @file   e2e/mindGamesSeries.spec.ts
 * @module e2e
 * @brief  Journey 39: a series of three Seasonal Mind Games rounds.
 *
 * Responsibility: 09 §4 journey 39, in a match made by hand without bots, so every choice is
 *                 known in advance (pre-picks and one click) and so are the standings: three rounds with pause 5 s and short timings; the result
 *                 shows "Round 2 in 0:05" (O97, MG-N8); the host's Start now starts
 *                 round 2 at once; a second player who joins in the pause plays round 2 by a
 *                 pre-pick; with All on in round 3 (saved as the next round's settings) the host's
 *                 All scores 2; the standings add up over the rounds (host 1 + 1 + 2, player 1
 *                 + 1 + 1, Summer and Winter tied in round 2); a third player who joins during
 *                 round 2's join time plays it with a click; after round 3 the match summary says
 *                 "All 3 rounds are played.", also after a reload.
 * Depends on:     @playwright/test, ./guessGames, ./mindGames, ./play
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 39); docs/spec/02e-game-mind-games.md §2
 */
import { expect, test } from '@playwright/test';

import { WIDE } from './guessGames.js';
import { abortMatch, call, closeAll, person, playerRow, visit, type Person } from './play.js';

const COUNTDOWN_S = 3;
const TOTAL_S = 30;
const PAUSE_S = 5;
// The hold before the result: the setting's default, 5 s (02e §4; the strip's tests rest on it).
const HOLD_S = 5;
// What a round's result needs after it opens, and how long "Round N in 0:0x" shows after that: the
// pause. A wait for that line covers both, and a slow runner's lateness on top (J39 was red once
// with a 40 s wait, 2 s after the line first showed: CI 47301417840).
const LATE_MS = 12_000;
const RESULT_LINE_MS = (COUNTDOWN_S + TOTAL_S + HOLD_S + PAUSE_S) * 1_000 + LATE_MS;

const settings = (all: boolean) => ({
  'mind.totalS': TOTAL_S,
  'mind.delayAuto': false,
  'mind.delayS': 5,
  'mind.rounds': 3,
  'mind.pauseS': PAUSE_S,
  'mind.allOption': all,
  'round.countdownS': COUNTDOWN_S,
  // In Season may be unavailable on the day the test runs: the host picks winter.
  'round.seasonSource': 'manual',
});

const prefs = (p: Person, code: string, picks: Readonly<Record<string, string>>) =>
  call(p, 'PUT', `/matches/${code}/prefs`, { prefs: { picks } });

// The match standings' row of a player: their points and wins.
const standing = (host: Person, name: string) =>
  // The natural rows only: the head holds a hidden copy of the viewer's row (O229).
  host.page
    .getByTestId('match-standings')
    .locator('tbody tr:not([data-sk-own-pin])', { hasText: name });

// Round 2: a third player joins in its join time and chooses Summer by a click.
async function joinsAndChooses(p: Person, code: string): Promise<void> {
  await call(p, 'POST', `/matches/${code}/join`, {});
  await visit(p, code);
  const summer = p.page.getByRole('radio', { name: /Summer/ });
  await summer.click();
  await expect(summer).toHaveAttribute('aria-checked', 'true');
}

// Start now has its own place in the countdown's head: its box ends over the bar's (O191).
async function startIsOverTheBar(p: Person): Promise<void> {
  const start = await p.page.getByRole('button', { name: 'Start now' }).boundingBox();
  const bar = await p.page.locator('.next-round-bar').boundingBox();
  expect((start?.y ?? 0) + (start?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
}

test('journey 39: a series of three Mind Games rounds, the standings add up', async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const host = await person(browser, 'host', WIDE);
  const one = await person(browser, 'player-1', WIDE);
  const two = await person(browser, 'player-2', WIDE);
  const three = await person(browser, 'player-3', WIDE);
  const m = await call<{ code: string }>(host, 'POST', '/matches', {
    gameId: 'mind-games',
    title: 'e2e series',
    maxPlayers: 10,
  });
  try {
    await call(one, 'POST', `/matches/${m.code}/join`, {});
    await prefs(host, m.code, { '1': 'spring', '2': 'summer', '3': 'all' });
    await prefs(one, m.code, { '1': 'winter', '2': 'winter', '3': 'winter' });
    for (const p of [host, one]) await visit(p, m.code);
    // A player counts for the first round's minimum once their page watches the match.
    await expect(playerRow(host, 'dev-player-1')).toContainText('online');
    await call(host, 'POST', `/matches/${m.code}/rounds`, {
      season: 'winter',
      settings: settings(false),
      startNow: true,
    });
    // Round 1: Spring and Winter once each, both least chosen.
    await expect(host.page.getByText(/Round 2 in 0:0\d/)).toBeVisible({
      timeout: RESULT_LINE_MS,
    });
    await startIsOverTheBar(host);
    await call(two, 'POST', `/matches/${m.code}/join`, {});
    await prefs(two, m.code, { '2': 'winter' });
    await host.page.getByRole('button', { name: 'Start now' }).click();
    await expect(host.page.getByTestId('start-card')).toBeVisible({ timeout: 4_000 });
    await call(host, 'PUT', `/matches/${m.code}/next-round`, {
      season: 'winter',
      settings: settings(true),
    });
    await joinsAndChooses(three, m.code);
    // The second player plays by their pre-pick; both are named in the feed one delay late.
    const feed = host.page.locator('.round-main');
    await expect(feed).toContainText(/dev-player-2\s*chose Winter/, { timeout: 20_000 });
    await expect(feed).toContainText(/dev-player-3\s*chose Summer/, { timeout: 20_000 });
    await expect(host.page.getByText(/Round 3 in 0:0\d/)).toBeVisible({
      timeout: RESULT_LINE_MS,
    });
    // Round 3 opens by itself after the pause; then the match closes after its pause.
    await expect(host.page.getByText('All 3 rounds are played.')).toBeVisible({ timeout: 70_000 });
    // Round 2: Summer twice, Winter twice: both least chosen, everyone wins.
    await expect(standing(host, 'dev-host')).toContainText(/4\s*3/);
    await expect(standing(host, 'dev-player-1')).toContainText(/3\s*3/);
    await expect(standing(host, 'dev-player-3')).toContainText(/1\s*1/);
    await host.page.reload();
    await expect(host.page.getByText('All 3 rounds are played.')).toBeVisible();
  } finally {
    await abortMatch(host, m.code);
    await closeAll([host, one, two, three]);
  }
});
