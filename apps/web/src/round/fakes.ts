/**
 * @file   apps/web/src/round/fakes.ts
 * @module web/round
 * @brief  A finished round's view for the round components' tests; two open ones; the window's size.
 *
 * Responsibility: one shared round won by Walter with Anna 0.4 s behind, both teams, the
 *                 placings, the proof's seed and the names; tests derive open and individual
 *                 rounds from it: `openBoard`, a board-layout game's (Safecracker's view, played by
 *                 `boardFixture`, Safecracker's screens in the board layout), and `openGtn`,
 *                 a scene game's (Guess The Number, O208), each with one guess of Anna's.
 *                 `rosterRow` is one roster row of a player with no team and no solve.
 *                 `viewport` sets the window's size for the round's layout.
 * Depends on:     @smg/contracts (RoundStateView), @smg-game/registry/web (GameWeb, a type)
 * Used by:        the round components' tests
 * Spec:           docs/spec/09-testing-strategy.md §2
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';

export const ended: RoundStateView = {
  roundId: 'r1',
  status: 'ended',
  season: 'autumn',
  secretMode: 'shared',
  teamsOn: true,
  specialOn: true,
  halving: false,
  frostDelayMs: null,
  commitment: 'ab'.repeat(32),
  opensAt: 0,
  endsAt: 600_000,
  endedAt: 9_000,
  cooldownMs: 3_000,
  inactivityLimitMs: 60_000,
  inactivityWarnMs: 30_000,
  endReason: 'solved',
  abortReason: null,
  winner: 'w',
  margin: { playerId: 'a', ms: 400 },
  roster: [
    {
      playerKey: 'w',
      team: 'autumn',
      guesses: 9,
      cooldownEndsAt: 0,
      place: 1,
      solved: true,
      timedOut: false,
    },
    {
      playerKey: 'a',
      team: 'winter',
      guesses: 4,
      cooldownEndsAt: 20_000,
      place: null,
      solved: false,
      timedOut: false,
    },
  ],
  seq: 30,
  role: 'result',
  game: null,
  results: [
    {
      playerId: 'w',
      place: 1,
      solved: true,
      solveAt: 9_000,
      guesses: 9,
      team: 'autumn',
      points: 10,
      timedOut: false,
    },
    {
      playerId: 'a',
      place: null,
      solved: false,
      solveAt: null,
      guesses: 4,
      team: 'winter',
      points: 0,
      timedOut: false,
    },
  ],
  teams: [
    { team: 'autumn', members: 1, points: 1, won: true },
    { team: 'winter', members: 1, points: 0, won: false },
  ],
  seed: 'cd'.repeat(32),
  names: { w: 'Walter', a: 'Anna' },
  ownInactivity: null,
  frames: { e: 'e1', room: 0, own: null, host: 0 },
};

// A roster row of a player with no team, no place and no solve, `guesses` guesses in.
export const rosterRow = (
  playerKey: string,
  guesses: number,
): RoundStateView['roster'][number] => ({
  playerKey,
  team: null,
  guesses,
  cooldownEndsAt: 0,
  place: null,
  solved: false,
  timedOut: false,
});

// One guess of Anna's, answered, as a guess engine's view carries it.
const annasGuess = { receiveSeq: 1, receivedAt: 1_000, tier: 'warm', comment: 'Close.' };

// An open round of a board-layout game (Seasonal Safecracker's view: its guesses in the column)
// for Anna, with one guess of hers.
export const openBoard: RoundStateView = {
  ...ended,
  status: 'open',
  role: 'player',
  game: {
    length: 4,
    digits: 10,
    fallen: [],
    hint: null,
    ranking: { rows: [], own: null },
    guesses: [{ ...annasGuess, value: '1234', feedback: { exact: 1, near: 1, solved: false } }],
    log: [],
  },
};

// An open Guess The Number round (its studio scene, O208) for Anna, with one guess of hers and
// the server's ranking: Anna first, Walter without a guess.
const annasRow = {
  playerId: 'a',
  place: 1,
  tries: 1,
  solvedPlace: null,
  best: { receiveSeq: 1, value: 40, feedback: 'lower', tier: 'warm' },
};
export const openGtn: RoundStateView = {
  ...ended,
  status: 'open',
  role: 'player',
  you: 'a',
  game: {
    range: { low: 1, high: 100 },
    removed: [],
    newest: [],
    hint: null,
    guesses: [{ ...annasGuess, value: 40, feedback: 'lower' }],
    log: [],
    ranking: {
      rows: [annasRow, { playerId: 'w', place: 2, tries: 0, solvedPlace: null, best: null }],
      own: annasRow,
    },
  },
};

// A game in the board layout for the round's column and info line: every guessing game is a
// scene now (O208), so Safecracker's screens in that layout stand in for one (the tests' registry
// mock adds it as 'board-fixture'); it plays `openBoard`.
export function boardFixture(registry: {
  readonly GAME_SCREENS: Readonly<Record<string, GameWeb>>;
}): GameWeb {
  return { ...(registry.GAME_SCREENS['safecracker'] as GameWeb), layout: 'board' };
}

// The window's size for the round's layout (the kit's useDockView): jsdom starts at 1024 × 768, a
// desktop; a test that sets a phone puts the desktop back afterwards.
export function viewport(width: number, height: number): void {
  Object.assign(window, { innerWidth: width, innerHeight: height });
  window.dispatchEvent(new Event('resize'));
}
