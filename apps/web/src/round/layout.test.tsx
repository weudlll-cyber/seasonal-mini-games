// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/layout.test.tsx
 * @module web/round
 * @brief  The round's two layouts (T141), a scene game's round (O208), and what a round view
 *         leaves out (O54).
 *
 * Responsibility: the layout follows the viewport (a landscape screen of 900 px or more is a
 *                 desktop, anything else a phone) and changes with it; a list game's desktop
 *                 (Safecracker's screens without their scene, ./fakes listFixture) has the stage with the round's guesses and the dock, and the info
 *                 column with the special line, the game's panel and "Your guesses" (shared mode
 *                 only), in individual mode the Others panel with each other player's guesses and
 *                 "solved" (T260); its phone has the game's info line, whose tap opens the game's
 *                 panel as a sheet, the list and the dock. A scene game (Guess The Number) has
 *                 neither column nor list: the head with the special (a desktop's) and "Log (N)",
 *                 the scene in the stage with the match standings and the ranking, and the dock;
 *                 on a phone no info line, the Log as a sheet. No round view shows team points,
 *                 team tiles or an earlier round, which stay in the Players panel and the result
 *                 (O54); the match standings only as a scene's first rows (O208).
 * Depends on:     vitest, @testing-library/react, @smg/contracts, @smg-game/registry/web, ./fakes,
 *                 ./RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §12, §12.1; docs/spec/09-testing-strategy.md §2
 */
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { openGtn, openList, viewport } from './fakes.js';
import { RoundScreen } from './RoundScreen.js';

// Every guessing game is a scene now (O208): the list layout, still the platform's default, is
// shown with Safecracker's screens without their layout (./fakes listFixture).
vi.mock('@smg-game/registry/web', async (importOriginal) => {
  const real = await importOriginal<typeof import('@smg-game/registry/web')>();
  const { listFixture } = await import('./fakes.js');
  return { ...real, GAME_SCREENS: { ...real.GAME_SCREENS, 'list-fixture': listFixture(real) } };
});

afterEach(() => {
  cleanup();
  viewport(1024, 768);
});

const standings = [{ playerKey: 'w', name: 'Walter', rank: 1, points: 30, wins: 3 }];

function show(state: RoundStateView = openList, gameId = 'list-fixture'): void {
  render(
    <RoundScreen
      live={{ state, feed: [], reload: () => Promise.resolve() }}
      gameId={gameId}
      viewerKey="a"
      host={null}
      teamPoints={[{ team: 'autumn', points: 3 }]}
      standings={standings}
      chat={null}
    />,
  );
}

const view = () => screen.getByTestId('round-view').dataset['view'];

describe('the layout choice', () => {
  it('is a desktop for a landscape viewport of 900 px and more, else a phone', () => {
    // The kit's choice (useDockView); a tablet held upright is a phone.
    const sizes = [
      [1280, 720, 'desktop'],
      [1920, 1080, 'desktop'],
      [900, 700, 'desktop'],
      [899, 600, 'phone'],
      [390, 844, 'phone'],
      [1024, 1366, 'phone'],
    ] as const;
    for (const [width, height, layout] of sizes) {
      viewport(width, height);
      show();
      expect(view(), `${String(width)} × ${String(height)}`).toBe(layout);
      cleanup();
    }
  });

  it('follows the window as it is resized', () => {
    show();
    expect(view()).toBe('desktop');
    act(() => {
      viewport(390, 844);
    });
    expect(view()).toBe('phone');
  });
});

describe('a list game on a desktop', () => {
  it('has the guesses and the dock on the stage, the panel and "Your guesses" beside it', () => {
    show();
    expect(screen.getByTestId('guess-list')).toBeTruthy();
    expect(screen.getByTestId('own-list').textContent).toContain('1234');
    expect(screen.getByTestId('special-line')).toBeTruthy();
    expect(screen.getByTestId('vault-door')).toBeTruthy();
    expect(screen.getByTestId('guess-button')).toBeTruthy();
    expect(screen.queryByTestId('info-line')).toBeNull();
  });

  it('leaves "Your guesses" out in individual mode: the stage holds the same rows', () => {
    show({ ...openList, secretMode: 'individual' });
    expect(screen.queryByTestId('own-list')).toBeNull();
  });

  it('lists the other players in individual mode under the panel, the phone in one line', () => {
    show({ ...openList, secretMode: 'individual' });
    const rows = [...screen.getByTestId('others-panel').querySelectorAll('li')];
    // Walter only (the viewer is Anna), with the server's count and its solved flag.
    expect(rows.map((r) => r.textContent)).toEqual(['Walter9 guessessolved']);
    expect(screen.queryByTestId('others-line')).toBeNull();
    act(() => {
      viewport(390, 844);
    });
    expect(screen.queryByTestId('others-panel')).toBeNull();
    expect(screen.getByTestId('others-line').textContent).toBe('Others: Walter: 9 guesses');
  });

  it('has no Others panel in shared mode', () => {
    show();
    expect(screen.queryByTestId('others-panel')).toBeNull();
  });
});

describe('a list game on a phone', () => {
  it('has the game’s info line, whose tap opens the game’s panel as a sheet', () => {
    viewport(390, 844);
    show();
    const line = screen.getByTestId('info-line');
    expect(line.querySelector('[data-testid="sc-line"]')).not.toBeNull();
    expect(screen.queryByTestId('vault-door')).toBeNull();
    fireEvent.click(line);
    expect(
      screen.getByTestId('game-sheet').querySelector('[data-testid="vault-door"]'),
    ).not.toBeNull();
    expect(screen.getByTestId('guess-button')).toBeTruthy();
    expect(screen.queryByTestId('own-list')).toBeNull();
  });
});

describe('a scene game (O208)', () => {
  it('on a desktop: the head, the scene with standings and ranking, the dock; no column, no list', () => {
    show(openGtn, 'guess-the-number');
    expect(screen.getByTestId('special-line')).toBeTruthy();
    expect(screen.getByTestId('list-all').textContent).toBe('Log (1)');
    expect(screen.getByTestId('scene-standings').textContent).toContain('Walter');
    expect(screen.getByTestId('range')).toBeTruthy();
    // Anna leads, so her row is the list's first and has no pinned copy (O209).
    const own = screen.getByTestId('ranking-rows').querySelector('li[data-own="true"]');
    expect(own?.textContent).toContain('Anna (you)');
    expect(screen.queryByTestId('ranking-own')).toBeNull();
    expect(screen.getByTestId('guess-input')).toBeTruthy();
    for (const gone of ['guess-list', 'own-list', 'info-line', 'others-panel']) {
      expect(screen.queryByTestId(gone), gone).toBeNull();
    }
  });

  it('on a phone: no info line, no special line, the Log as a sheet', () => {
    viewport(390, 844);
    show({ ...openGtn, secretMode: 'individual' }, 'guess-the-number');
    for (const gone of ['info-line', 'special-line', 'others-line', 'guess-list']) {
      expect(screen.queryByTestId(gone), gone).toBeNull();
    }
    expect(screen.getByTestId('range')).toBeTruthy();
    expect(screen.getByTestId('guess-input')).toBeTruthy();
    fireEvent.click(screen.getByTestId('list-all'));
    expect(screen.getByTestId('all-list').textContent).toContain('40');
  });
});

describe('what the round view leaves out (O54)', () => {
  it('shows no team points, team tiles or earlier rounds outside Players', () => {
    for (const [width, height] of [
      [1280, 720],
      [390, 844],
    ]) {
      viewport(width ?? 0, height ?? 0);
      show();
      const round = screen.getByTestId('round-view');
      expect(round.querySelector('[data-testid="team-tiles"]')).toBeNull();
      // The scene's first rows, the match standings, are allowed (O208): all else is checked.
      const rest = round.cloneNode(true) as HTMLElement;
      for (const part of rest.querySelectorAll('.smg-scene-standings')) part.remove();
      expect(rest.textContent).not.toMatch(/Team Autumn|standings|points|Round \d/i);
      // The Players panel keeps the teams and their points.
      fireEvent.click(screen.getByTestId('focus-players'));
      expect(screen.getByTestId('team-tiles').textContent).toContain('Team Autumn3');
      cleanup();
    }
  });
});

describe('the registry', () => {
  it('gives every game a phone info line', () => {
    for (const game of Object.values(GAME_SCREENS)) expect(typeof game.Line).toBe('function');
  });
});
