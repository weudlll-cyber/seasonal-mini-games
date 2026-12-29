/**
 * @file   apps/server/src/match/matchParts.test.ts
 * @module server/match
 * @brief  The match's parts are built with the queries that do not wait for each other started together.
 *
 * Responsibility: after the players are known, the cards, the latest round, the team standings,
 *                 the series and the match's end start at once and the standings follow the cards
 *                 and the round; a viewer's team lock and pre-picks start at once, and a game
 *                 without pre-picks asks for none. The parts come out as when one query ran after
 *                 the other. Fakes stand for the queries; each waits until the test lets it go.
 * Depends on:     vitest, ./matchParts (with ./matches, ./playerCards, ./summary, ./teams,
 *                 ../league/boards replaced)
 * Spec:           docs/notes/live-loads.md section 15
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ownParts, publicParts, type PartsDeps } from './matchParts.js';
import type { MatchRow } from './matches.js';

const started: string[] = [];
const release = new Map<string, () => void>();

// A query that notes its start and finishes when the test says so.
function query<T>(name: string, value: T): Promise<T> {
  started.push(name);
  return new Promise((resolve) => {
    release.set(name, () => {
      resolve(value);
    });
  });
}
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
async function finish(...names: string[]): Promise<void> {
  for (const name of names) release.get(name)?.();
  await settle();
}

vi.mock('./matches.js', () => ({
  activePlayers: () => Promise.resolve([{ playerKey: 'acc-a', team: null }]),
  currentRoundId: () => query('round id', 'r1'),
  teamStandings: () => query('team standings', []),
}));
vi.mock('./playerCards.js', () => ({
  playerCards: () => query('cards', { names: { 'acc-a': 'Ann' }, steps: {}, figures: {} }),
  withSteps: () => ({}),
  withFigure: () => ({}),
}));
vi.mock('../league/boards.js', () => ({ standingsOf: () => query('standings', []) }));
vi.mock('./summary.js', () => ({ matchEnd: () => query('end', null) }));
vi.mock('./teams.js', () => ({ teamLocked: () => query('locked', true) }));

const match = { id: 'm1', gameId: 'g', hostId: null, status: 'open', showOnWebsite: false };
let hasPrefs = true;
const deps = {
  pool: {},
  play: {
    rounds: {
      get: () => Promise.resolve({ id: 'r1', status: () => 'open' }),
      hasPrefs: () => hasPrefs,
    },
    presence: { connected: () => [] },
    prefs: { own: () => query('prefs', { a: 1 }) },
  },
  series: { state: () => query('series', null) },
} as unknown as PartsDeps;

beforeEach(() => {
  started.length = 0;
  release.clear();
  hasPrefs = true;
});

describe('publicParts', () => {
  it('starts the independent queries together and the standings after the cards and the round', async () => {
    const done = publicParts(deps, match as unknown as MatchRow);
    await settle();
    expect([...started].sort()).toEqual(
      ['cards', 'end', 'round id', 'series', 'team standings'].sort(),
    );
    await finish('cards');
    expect(started).not.toContain('standings');
    await finish('round id');
    expect(started).toContain('standings');
    await finish('standings', 'team standings', 'series', 'end');
    const parts = await done;
    expect(parts.round).toEqual({ id: 'r1', status: 'open' });
    expect(parts.players.map((p) => p.name)).toEqual(['Ann']);
  });
});

describe('ownParts', () => {
  const asks = (): Promise<unknown> =>
    ownParts(deps, match as unknown as MatchRow, 'acc-a', ['acc-a']);

  it('starts the team lock and the pre-picks together', async () => {
    const done = asks();
    await settle();
    expect([...started].sort()).toEqual(['locked', 'prefs']);
    await finish('locked', 'prefs');
    expect(await done).toEqual({ youPlayer: true, teamLocked: true, myPrefs: { a: 1 } });
  });

  it('asks a game without pre-picks for none', async () => {
    hasPrefs = false;
    const done = asks();
    await settle();
    expect(started).toEqual(['locked']);
    await finish('locked');
    expect(await done).toEqual({ youPlayer: true, teamLocked: true, myPrefs: null });
  });

  it('asks nothing of a viewer who does not play', async () => {
    const parts = await ownParts(deps, match as unknown as MatchRow, 'acc-z', ['acc-a']);
    expect(parts).toEqual({ youPlayer: false, teamLocked: false, myPrefs: null });
    expect(started).toEqual([]);
  });
});
