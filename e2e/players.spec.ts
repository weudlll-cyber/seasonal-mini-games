/**
 * @file   e2e/players.spec.ts
 * @module e2e
 * @brief  Journeys 5, 6 and 7: season teams, a reconnect mid-round, and a guest spectator.
 *
 * Responsibility: journey 5 — four players pick teams in the waiting area, each team is fixed
 *                 for the match once the player's first round starts (O26), the team result
 *                 names the winner's team after the round, and the waiting area for the next
 *                 round follows it with the players' teams and no team buttons (O23). Journey 6
 *                 — a reload during a Frost round keeps the cooldown, shows the guess once and
 *                 the held answer arrives after the reload. Journey 7 — a guest watching a round
 *                 under `own` sees in the studio's "Just in" that players guessed and never a
 *                 number or an answer (O208).
 * Depends on:     @playwright/test, ./play
 * Spec:           docs/spec/09-testing-strategy.md §4 (journeys 5, 6, 7); docs/spec/02-game-guess-the-number.md §6.2, §11;
 *                 docs/spec/03-seasonal-specials.md §2.4, §5
 */
import { expect, test } from '@playwright/test';

import {
  abortMatch,
  ANSWER,
  attempt,
  call,
  closeAll,
  COMMENT,
  hostRound,
  openMatch,
  ownRows,
  person,
  search,
  visit,
} from './play.js';

test('journey 5: season teams are fixed for the match and the winner team scores', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const host = await person(browser, 'host');
  const players = [
    await person(browser, 'player-1'),
    await person(browser, 'player-2'),
    await person(browser, 'player-3'),
    await person(browser, 'admin'),
  ];
  const code = await openMatch(host, players, 'journey 5');
  const teams = ['Spring', 'Summer', 'Autumn', 'Winter'];
  try {
    for (const [i, p] of players.entries()) {
      const team = p.page
        .getByRole('group', { name: 'Season team' })
        .getByRole('button', { name: teams[i] ?? 'Spring' });
      await team.click();
      await expect(team).toHaveAttribute('aria-pressed', 'true');
    }
    await hostRound(host, {
      Cooldown: '3',
      'Countdown before opening': '5',
      'Highest number': '20',
      Secret: 'shared',
    });
    const one = players[0];
    if (one === undefined) throw new Error('players');
    // The round view has no team picker; the team is fixed for the match from the first
    // round on, so a change through the API is refused (O26).
    const locked = await attempt(one, 'POST', `/matches/${code}/team`, { team: 'winter' });
    expect(locked.body).toMatchObject({ code: 'TEAM_LOCKED' });
    await Promise.all(players.map((p) => search(p)));
    await expect(host.page.getByTestId('team-result')).toContainText(
      '1 team point — the winner’s team',
    );
    // After the result: the waiting area for the next round lists the players with their
    // teams and has no team buttons (O26).
    const waiting = one.page.getByTestId('waiting-area');
    await expect(waiting).toContainText('Next round');
    await expect(waiting.getByRole('group', { name: 'Season team' })).toHaveCount(0);
    await expect(
      waiting.getByTestId('match-players').getByRole('img', { name: 'Team Spring' }).first(),
    ).toBeVisible();
  } finally {
    await abortMatch(host, code);
    await closeAll([host, ...players]);
  }
});

test('journey 6: a reload mid-round keeps the cooldown and delivers the held answer', async ({
  browser,
}) => {
  const p = await person(browser, 'player-1');
  const started = await call<{ matchCode: string }>(p, 'POST', '/dev/quicktest', {
    seedText: 'acorn',
    bots: 1,
    season: 'winter',
    cooldownS: 10,
    rangeHigh: 1_000_000,
  });
  try {
    await visit(p, started.matchCode);
    await expect(p.page.getByTestId('guess-button')).toBeEnabled({ timeout: 10_000 });
    await p.page.getByTestId('guess-input').fill('333333');
    await p.page.getByTestId('guess-button').click();
    await expect(ownRows(p.page)).toContainText('answer arriving…');
    await p.page.reload();
    await expect(p.page.getByTestId('cooldown')).toHaveAttribute('data-ready', 'false');
    await expect(ownRows(p.page)).toHaveCount(1);
    await expect(ownRows(p.page).locator(ANSWER)).toBeVisible({ timeout: 10_000 });
    await expect(ownRows(p.page)).toHaveCount(1);
  } finally {
    await abortMatch(p, started.matchCode);
    await closeAll([p]);
  }
});

test('journey 7: a guest sees guesses happen but no number under own', async ({ browser }) => {
  const p = await person(browser, 'player-1');
  const guest = await person(browser, 'guest');
  const started = await call<{ matchCode: string }>(p, 'POST', '/dev/quicktest', {
    seedText: 'acorn',
    bots: 3,
    visibility: 'own',
    cooldownS: 3,
    rangeHigh: 1_000_000,
  });
  try {
    await visit(guest, started.matchCode);
    // The studio (O208): "Just in" names who guessed, never the number.
    const scene = guest.page.getByTestId('scene');
    await expect(scene).toBeVisible({ timeout: 10_000 });
    const list = guest.page.getByTestId('just-in');
    await expect(list).toContainText('bot-01a guess', { timeout: 15_000 });
    await expect(guest.page.getByTestId('led-number')).toHaveText('?');
    expect((await scene.textContent()) ?? '').not.toMatch(/higher|lower|correct/);
    for (const value of await list.locator('.gtn-value').allTextContents()) {
      expect(value).toBe('a guess');
    }
    // No answer, so no closeness comment and no best guess in the ranking either (O21).
    await expect(scene.locator(`${ANSWER}, ${COMMENT}, .gtn-rank-best, .gtn-heat`)).toHaveCount(0);
  } finally {
    await abortMatch(p, started.matchCode);
    await closeAll([p, guest]);
  }
});
