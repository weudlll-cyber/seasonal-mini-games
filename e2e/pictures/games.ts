/**
 * @file   e2e/pictures/games.ts
 * @module e2e/pictures
 * @brief  One match of each game played through as its host, against 29 bots.
 *
 * Responsibility: opens a Quick Test from the lobby (seed "look"), and takes the five moments of
 *                 the play-through: the lobby, the round after about 60 seconds of play, the reveal
 *                 (Mind Games), the result and the next round's start. The host never guesses, so
 *                 its own row is last and the lists pin it. Mind Games plays one round first, which
 *                 the host joins and loses, so that its standings have rows above the host.
 * Depends on:     @playwright/test, ./stage
 * Used by:        ./run
 * Spec:           docs/spec/09-testing-strategy.md §4; DECISIONS O230
 */
import type { Page } from '@playwright/test';

import { matchUrl, moment, post, type Screens } from './stage.js';

const PLAY_MS = 60_000;
// A guess game's bots wait this long after each guess (T154): the round outlives its minute.
const BOT_DELAY_S = 8;
// The other games end sooner (a few right guesses, a few shots each): their bots wait longer, so
// long in Bomb and Target that the minute holds their first try only.
const SLOW_BOT_DELAY_S: Record<string, number> = { safecracker: 30 };
const SLOWEST_BOT_DELAY_S = 90;

async function openLobby(s: Screens, game: string): Promise<void> {
  const mind = game === 'mind-games';
  const { matchCode } = await post<{ matchCode: string }>(s.desk, '/dev/quicktest', {
    gameId: game,
    bots: 29,
    seedText: 'look',
    lobby: true,
    // A wide range and slow bots, so that no guess game is over within the minute.
    ...(mind
      ? {}
      : {
          rangeHigh: 1_000_000,
          botDelayS:
            game === 'guess-the-number'
              ? BOT_DELAY_S
              : (SLOW_BOT_DELAY_S[game] ?? SLOWEST_BOT_DELAY_S),
          countdownS: 3,
        }),
    ...(mind ? { settings: { 'mind.rounds': 3, 'mind.pauseS': 90 } } : {}),
  });
  for (const page of [s.desk, s.phone]) await page.goto(matchUrl(matchCode));
  await s.desk.getByTestId('waiting-area').waitFor();
  await s.desk.waitForTimeout(5_000);
}

async function hostClicks(page: Page, control: string): Promise<void> {
  if (!(await page.getByTestId('host-console').isVisible())) {
    await page.getByTestId('host-menu').click();
  }
  await page.getByTestId('host-console').getByTestId(control).click();
}

// The host menu lies over the page: shut again before a picture.
async function shutMenu(page: Page): Promise<void> {
  if (await page.getByTestId('host-console').isVisible()) await page.keyboard.press('Escape');
}

async function open(s: Screens): Promise<void> {
  await s.desk
    .locator('[data-testid="round-view"][data-status="open"]')
    .waitFor({ timeout: 60_000 });
}

async function toResult(s: Screens, endIt: boolean, testId = 'result'): Promise<void> {
  const result = s.desk.getByTestId(testId).first();
  if (endIt && !(await result.isVisible())) {
    await hostClicks(s.desk, 'end-round');
  }
  await result.waitFor({ timeout: 180_000 });
  await shutMenu(s.desk);
  await s.desk.waitForTimeout(6_000);
}

export async function listGame(s: Screens, game: string): Promise<void> {
  await openLobby(s, game);
  await moment(s, game, '1-lobby');
  await hostClicks(s.desk, 'start-round');
  await shutMenu(s.desk);
  await open(s);
  await s.desk.waitForTimeout(PLAY_MS);
  if (await s.desk.getByTestId('result').first().isVisible()) {
    console.log(`${game}: the round was over before its minute`);
  }
  await moment(s, game, '2-round');
  await toResult(s, true);
  await moment(s, game, '4-result');
  await hostClicks(s.desk, 'create-start');
  await shutMenu(s.desk);
  await s.desk.getByTestId('game-bar').waitFor();
  await s.desk.waitForTimeout(8_000);
  await moment(s, game, '5-next-round');
}

// The host joins with the card most have chosen, which does not win: on 0 points its line in the
// next round's standings is below the ones in sight, and pinned.
async function joinLosing(s: Screens): Promise<void> {
  await s.desk.waitForTimeout(50_000);
  const counts = (await s.desk.locator('.mg-count-n').allTextContents()).map(Number);
  const most = counts.indexOf(Math.max(...counts));
  await s.desk.locator('.mg-choice').nth(Math.max(0, most)).click();
}

// The next round of a Mind Games series, started by its host at once.
async function nextMindRound(s: Screens): Promise<void> {
  // The series starts it by itself once its pause is over, so the button may be gone already.
  const start = s.desk.getByTestId('next-round').getByRole('button');
  if (await start.isVisible()) await start.click({ timeout: 5_000 }).catch(() => undefined);
  await open(s);
}

export async function mindGame(s: Screens): Promise<void> {
  const game = 'mind-games';
  await openLobby(s, game);
  await moment(s, game, '1-lobby');
  await hostClicks(s.desk, 'start-round');
  await shutMenu(s.desk);
  await open(s);
  await joinLosing(s);
  await toResult(s, false, 'mind-result');
  await nextMindRound(s);
  await s.desk.locator('.mg-choice[data-choice="spring"]').click();
  await s.desk.waitForTimeout(PLAY_MS);
  await moment(s, game, '2-round');
  await s.desk
    .getByTestId('next-change')
    .filter({ hasText: /^Reveal/ })
    .waitFor({ timeout: 90_000 });
  await s.desk.waitForTimeout(4_000);
  await moment(s, game, '3-reveal');
  await toResult(s, false, 'mind-result');
  await moment(s, game, '4-result');
  await nextMindRound(s);
  await s.desk.waitForTimeout(5_000);
  await moment(s, game, '5-next-round');
}
