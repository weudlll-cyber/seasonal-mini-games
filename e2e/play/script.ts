/**
 * @file   e2e/play/script.ts
 * @module e2e/play
 * @brief  sk-play's script of one game's demo match: its roles, its phases and its declarations.
 *
 * Responsibility: host, player, player who is timed out and spectator, each brought to the demo
 *                 match's lobby in every window; the phase is read from the host's watched page.
 *                 The probe's declarations are the sweep's.
 * Depends on:     @playwright/test, @seasonal/kit/testing (types), ../review/screens, ../sweepLooks,
 *                 ./driver, ./stage, ./trace
 * Used by:        ../play.spec
 * Spec:           docs/spec/09-testing-strategy.md §7; kit HANDBOOK "The played match"
 */
import type { Page } from '@playwright/test';
import type { PlayRole, PlayScript } from '@seasonal/kit/testing';

import { MEMBERS } from '../review/screens.js';
import { DECLARED, ROWS, SHEET, stageOverlapsOf } from '../sweepLooks.js';

import { drive, startDemo } from './driver.js';
import { gameUrl, signIn } from './stage.js';
import { trace } from './trace.js';

// The preview's members (../review/screens) and the player who never guesses.
const HOST = MEMBERS.host;
const PLAYER_OUT = 1003;

// What the host's page shows, as one of the script's phases; '' where it shows none.
function shown(page: Page): Promise<string> {
  return page.evaluate(() => {
    const has = (selector: string) => document.querySelector(selector) !== null;
    if (has('[data-testid="match-summary"]')) return 'final';
    if (has('[data-testid="mind-result"], [data-testid="result"]')) return 'result';
    if (has('[data-testid="start-card"]')) return 'countdown';
    if (has('[data-testid="round-view"][data-status="open"]')) {
      const next = document.querySelector('[data-testid="next-change"]')?.textContent ?? '';
      return next.startsWith('Reveal') ? 'reveal' : 'round';
    }
    return has('[data-testid="waiting-area"]') ? 'lobby' : '';
  });
}

const phasesOf = (game: string): readonly string[] =>
  game === 'mind-games'
    ? ['lobby', 'countdown', 'round', 'reveal', 'result', 'final']
    : ['lobby', 'countdown', 'round', 'result', 'next', 'final'];

// A role that signs in and opens the demo match's lobby, joining it where it plays.
function role(name: string, member: number, joins: boolean, code: () => Promise<string>): PlayRole {
  return {
    name,
    open: async (page) => {
      const match = await code();
      await signIn(page, member);
      await page.goto(gameUrl(`match/${match}`));
      await page.getByTestId('waiting-area').waitFor();
      const join = page.getByTestId('join');
      if (joins && (await join.isVisible())) {
        await join.click();
        await join.waitFor({ state: 'detached' });
      }
    },
  };
}

// `driver` is a page of the host's own, not watched (./driver).
export function demoScript(game: string, driver: Page): PlayScript {
  let started: Promise<string> | null = null;
  const code = (): Promise<string> =>
    (started ??= signIn(driver, HOST).then(() => startDemo(driver, game)));
  let phase = 'lobby';
  // A guess game's countdown and round after its result are the next round's start.
  let resultSeen = false;
  return {
    game,
    roles: [
      role('host', HOST, false, code),
      role('player', MEMBERS.player, true, code),
      role('player-out', PLAYER_OUT, true, code),
      role('spectator', MEMBERS.spectator, false, code),
    ],
    phases: phasesOf(game),
    start: async (pages) => {
      const player = pages['player'];
      if (player === undefined) throw new Error('the script has no player');
      const match = await code();
      const host = pages['host'];
      if (host !== undefined) trace(host, driver, match, game);
      await drive(driver, player, { code: match, game });
    },
    phase: async (pages) => {
      const host = pages['host'];
      if (host === undefined) return phase;
      const now = await shown(host);
      if (now === 'result') resultSeen = true;
      const after = game !== 'mind-games' && resultSeen && (now === 'countdown' || now === 'round');
      if (now !== '') phase = after ? 'next' : now;
      return phase;
    },
    declared: { ...DECLARED, overlaps: [...stageOverlapsOf(game, game in ROWS), ...SHEET] },
  };
}
