// @vitest-environment jsdom
/**
 * @file   apps/web/src/lobby/lobby.test.tsx
 * @module web/lobby
 * @brief  The lobby's greeting and its Quick Test link follow the right to open a match.
 *
 * Responsibility: the owner's finding of 2026-11-17: a signed-in player without
 *                 `match.create` is greeted "Welcome, … Join a match below." and sees no Quick
 *                 Test link in a development build; a host is offered to open a match and
 *                 the link. The host's form has "Show on the website" on by default and sends it
 *                 as chosen (O125). The session, the server's lists and the chat are stubbed.
 * Depends on:     vitest, @testing-library/react, ./Lobby
 * Spec:           docs/spec/02-game-guess-the-number.md §2
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Lobby } from './Lobby.js';

const permissions = vi.hoisted(() => ({ list: [] as string[] }));
const sent = vi.hoisted(() => [] as { path: string; body: unknown }[]);
const games = vi.hoisted(() => ({ list: [] as { id: string; name: string }[] }));

vi.mock('../shell/session.js', () => ({
  useSession: () => ({
    session: { account: { displayName: 'Robin' }, authMode: 'local' },
    can: (p: string) => permissions.list.includes(p),
  }),
  useSessionOrNull: () => null,
}));
vi.mock('../shell/http.js', () => ({
  api: (path: string, init?: { body?: unknown }) => {
    if (init?.body !== undefined) sent.push({ path, body: init.body });
    return Promise.resolve({ matches: [], games: [] });
  },
  ApiError: class extends Error {},
}));
vi.mock('../chat/ChatPanel.js', () => ({ ChatPanel: () => null }));
vi.mock('./games.js', () => ({ useGames: () => games.list, gameName: () => '' }));

afterEach(cleanup);

describe('The lobby for a player and for a host', () => {
  it('greets a player without offering to open a match, and shows no Quick Test', async () => {
    permissions.list = ['match.join', 'match.watch', 'chat.send'];
    render(<Lobby dev />);
    expect(await screen.findByText('Welcome, Robin. Join a match below.')).toBeTruthy();
    // The lazy link would have loaded by now for a host (below).
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByTestId('quick-test-link')).toBeNull();
  });

  it('offers a host to open a match, with the Quick Test link', async () => {
    permissions.list = ['match.join', 'match.watch', 'chat.send', 'match.create'];
    render(<Lobby dev />);
    expect(
      await screen.findByText('Welcome, Robin. Join a match below, or open one.'),
    ).toBeTruthy();
    expect((await screen.findByTestId('quick-test-link')).textContent).toBe(
      'Quick Test against bots',
    );
  });

  it('opens a match with "Show on the website" on by default, or off as chosen (O125)', async () => {
    permissions.list = ['match.create'];
    games.list = [{ id: 'safecracker', name: 'Seasonal Safecracker' }];
    render(<Lobby dev />);
    const show = await screen.findByTestId<HTMLInputElement>('show-on-website');
    expect(show.checked).toBe(true);
    fireEvent.change(screen.getByTestId('match-title'), { target: { value: 'Friday' } });
    fireEvent.submit(screen.getByTestId('open-match'));
    fireEvent.click(show);
    fireEvent.submit(screen.getByTestId('open-match'));
    expect(sent.map((r) => (r.body as { showOnWebsite: boolean }).showOnWebsite)).toEqual([
      true,
      false,
    ]);
    games.list = [];
  });
});

describe('the host form\'s "More settings" (O198)', () => {
  it('keeps the players at most and the website list behind a closed fold', async () => {
    permissions.list = ['match.create'];
    games.list = [{ id: 'safecracker', name: 'Seasonal Safecracker' }];
    render(<Lobby dev />);
    const more = await screen.findByRole('button', { name: 'More settings' });
    const show = screen.getByTestId('show-on-website');
    const panel = show.closest('.lobby-more-panel') as HTMLElement;
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    // The ordinary fields are in the form itself.
    expect(screen.getByTestId('match-game').closest('.lobby-more-panel')).toBeNull();
    expect(screen.getByTestId('team-match').closest('.lobby-more-panel')).toBeNull();
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    games.list = [];
  });

  it('opens the fold and focuses the field the browser finds invalid', async () => {
    permissions.list = ['match.create'];
    games.list = [{ id: 'safecracker', name: 'Seasonal Safecracker' }];
    render(<Lobby dev />);
    const players = await screen.findByLabelText<HTMLInputElement>('Players at most');
    const panel = players.closest('.lobby-more-panel') as HTMLElement;
    expect(panel.hidden).toBe(true);
    fireEvent.invalid(players);
    await waitFor(() => {
      expect(panel.hidden).toBe(false);
    });
    expect(document.activeElement).toBe(players);
    games.list = [];
  });
});
