// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/seasonless.test.tsx
 * @module web/round
 * @brief  A game whose rounds show no season (O93) beside one that shows it, as every guess game.
 *
 * Responsibility: through the game list's `seasons`: the round bar keeps its season pill for a
 *                 game that shows its season and has none for one that does not; the intro
 *                 names the season and its special, or the game's name with no season and no
 *                 special; the host form's season controls and the season's own fields (its
 *                 `formSeason`) are there only for a game that shows its season. Through
 *                 `secretModes`: the bar's "Shared" only for a game with a secret (T347). The
 *                 intro's very first frame has no season colour or icon (O197).
 * Depends on:     vitest, @testing-library/react, @smg/contracts, ./fakes, ./RoundScreen,
 *                 ../match/roundFields
 * Spec:           docs/spec/02e-game-mind-games.md §12; docs/spec/04-software-architecture.md §4
 */
import type { RoundStateView } from '@smg/contracts';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { useGameList } from '../lobby/games.js';
import { formSeason, SeasonControls } from '../match/roundFields.js';
import { ended } from './fakes.js';
import { RoundScreen } from './RoundScreen.js';

// The game list: one game that shows its season, one that does not (O93).
const GAMES = [
  {
    id: 'seasonal',
    name: 'Seasonal',
    secretModes: ['shared'],
    teams: true,
    timing: 'cooldown',
    seasons: true,
  },
  {
    id: 'plain',
    name: 'Plain Game',
    secretModes: [],
    teams: false,
    timing: 'phased',
    seasons: false,
  },
];
vi.mock('../shell/http.js', () => ({
  api: () => Promise.resolve({ games: GAMES }),
  ApiError: class extends Error {},
  BASE_PATH: '/',
}));

afterEach(() => {
  cleanup();
});

// The page has loaded the game list before a round starts (the waiting page asked for it): the
// round screens below mount with it already known, as in the browser (O197).
function Listed(): ReactElement {
  return <p>{useGameList().settled ? 'listed' : 'loading'}</p>;
}

beforeAll(async () => {
  render(<Listed />);
  await screen.findByText('listed');
  cleanup();
});

const state = (status: RoundStateView['status']): RoundStateView => ({
  ...ended,
  status,
  role: 'player',
  opensAt: 10_000,
  game: {},
});

const screenOf = (gameId: string, status: RoundStateView['status']) =>
  render(
    <RoundScreen
      live={{ state: state(status), feed: [], reload: () => Promise.resolve() }}
      gameId={gameId}
      viewerKey="w"
      host={null}
      teamPoints={[]}
      standings={[]}
      chat={null}
    />,
  );

describe('a round of a game that shows no season (O93)', () => {
  it('keeps the season pill for a game that shows its season, and has none otherwise', async () => {
    screenOf('seasonal', 'open');
    expect(screen.queryByTestId('round-season')).not.toBeNull();
    cleanup();
    screenOf('plain', 'open');
    expect(screen.getByTestId('game-bar')).toBeTruthy();
    // The game list arrives after the first frame.
    await waitFor(() => {
      expect(screen.queryByTestId('round-season')).toBeNull();
    });
  });

  it('names the secret mode in the bar only for a game with a secret (T347)', async () => {
    screenOf('seasonal', 'open');
    const bar = () => screen.getByTestId('game-bar');
    await waitFor(() => {
      expect(bar().textContent).toContain('Shared');
    });
    cleanup();
    screenOf('plain', 'open');
    await waitFor(() => {
      expect(bar().textContent).not.toMatch(/Shared|Individual/);
    });
  });

  it('names the season on the intro, or the game with no season and no special', async () => {
    screenOf('seasonal', 'countdown');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Autumn');
    expect(screen.getByTestId('start-card').querySelector('.sk-start-special')).not.toBeNull();
    cleanup();
    screenOf('plain', 'countdown');
    expect(await screen.findByRole('heading', { level: 1, name: 'Plain Game' })).toBeTruthy();
    expect(screen.getByTestId('start-card').querySelector('.sk-start-special')).toBeNull();
    expect(screen.getByTestId('start-card').dataset['skSeason']).toBeUndefined();
    expect(screen.queryByText(/No special/)).toBeNull();
  });

  it('leaves the season out of the host form for such a game', () => {
    const choice = {
      now: null,
      season: 'summer' as const,
      setSeason: () => undefined,
      halving: false,
      setHalving: () => undefined,
    };
    render(<SeasonControls {...choice} shows />);
    expect(screen.getByLabelText('Season')).toBeTruthy();
    expect(formSeason({ ...choice, shows: true })).toBe('summer');
    cleanup();
    render(<SeasonControls {...choice} shows={false} />);
    expect(screen.queryByLabelText('Season')).toBeNull();
    // No season, so no season's own fields (Heatwave's) either.
    expect(formSeason({ ...choice, shows: false })).toBeNull();
  });
});

describe('the first frame of a seasonless round (O197)', () => {
  it('shows no season colour or icon on the intro, before the list is read again', () => {
    // Synchronously after the render: the effect that reads the list has not run yet.
    screenOf('plain', 'countdown');
    const card = screen.getByTestId('start-card');
    expect(card.dataset['skSeason']).toBeUndefined();
    expect(card.querySelector('.sk-start-special')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Plain Game');
  });
});
