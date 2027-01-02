// @vitest-environment jsdom
/**
 * @file   apps/web/src/match/waiting.test.tsx
 * @module web/match
 * @brief  The waiting area (O23, O26): the team choice once per match, the player rows, the next step.
 *
 * Responsibility: before their first round a match player reads what teams are for (kept for
 *                 the whole match) and sees the four team buttons, their own pressed, checked
 *                 and with its icon in the text colour; a watcher sees no buttons; once the
 *                 player's team is fixed there are no buttons, and beside a result only the
 *                 status line and the players remain; the players stand as figures grouped by
 *                 team, then "No team yet", the viewer's crowned, each naming the team (or "no
 *                 team yet") and, apart from it, "online" or "away" with a dot, in the game's
 *                 room before the round (O213 M3); the line on top says whether the next round
 *                 is set up and who acts; a match without teams shows no team text, buttons or
 *                 icon, one group (O34).
 * Depends on:     vitest, @testing-library/react, @smg/contracts, ./WaitingArea
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/03-seasonal-specials.md §5
 */
import type { MatchDetailsView } from '@smg/contracts';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionProvider } from '../shell/session.js';
import { WaitingArea } from './WaitingArea.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const match: MatchDetailsView = {
  code: 'ABC123',
  gameId: 'guess-the-number',
  title: 'Quick Test',
  status: 'open',
  visibility: 'unlisted',
  maxPlayers: 4,
  countsForLeaderboard: false,
  teamMatch: true,
  createdAt: 0,
  showOnWebsite: false,
  quickTest: true,
  youHost: false,
  youPlayer: true,
  you: 'p2',
  teamLocked: false,
  host: 'h',
  players: [
    { playerKey: 'h', name: 'Hanna', team: null },
    { playerKey: 'a', name: 'Anna', team: 'summer' },
    { playerKey: 'bot-01', name: 'bot-01', team: 'winter' },
  ],
  connected: ['h', 'bot-01'],
  round: null,
  teamStandings: [],
  standings: [],
  nextRoundDefaults: null,
  ended: null,
  frames: { e: 'e1', room: 0, own: null },
};

// Beside a result the heading's row holds ./JoinLeave, which reads the session (nobody signed in: no button).
const show = (m: MatchDetailsView, viewerKey: string | null, after = false) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(JSON.stringify({ signedIn: false })))),
  );
  return render(
    <SessionProvider>
      <WaitingArea match={m} viewerKey={viewerKey} after={after} reload={() => undefined} />
    </SessionProvider>,
  );
};

const teamButtons = () => screen.queryAllByRole('button');

describe('the waiting area before the player’s first round', () => {
  it('says what teams are for and that the team is kept, and marks the viewer’s team', () => {
    show(match, 'a');
    const area = screen.getByTestId('waiting-area');
    expect(area.textContent).toContain('in shared rounds the winner’s team gets a point');
    // Two short lines (O213 M3).
    expect(area.querySelector('.match-team-why')?.textContent.replace(/\s+/g, ' ')).toBe(
      'Pick a season team: in shared rounds the winner’s team gets a point. You keep it all ' +
        'match; without a pick you join the smallest team.',
    );
    const pressed = teamButtons().filter((b) => b.ariaPressed === 'true');
    // The season alone, so the four fit one row (O213 M3); the group's name says "Season team".
    expect(pressed.map((b) => b.textContent)).toEqual([' Summer✓']);
    expect(teamButtons()).toHaveLength(4);
    // The pressed team's icon alone is drawn in the button's text colour (the kit's mono form).
    const icon = pressed[0]?.querySelector('[role="img"]');
    expect(icon?.getAttribute('aria-label')).toBe('Summer');
    expect(icon?.hasAttribute('data-sk-mono')).toBe(true);
    expect(teamButtons()[0]?.querySelector('[data-sk-season]:not([data-sk-mono])')).not.toBeNull();
  });

  it('offers a watcher no team buttons', () => {
    show({ ...match, youPlayer: false }, null);
    expect(teamButtons()).toHaveLength(0);
  });
});

describe('the waiting area once the team is fixed (O26)', () => {
  it('beside a result: only the status line and the players', () => {
    show({ ...match, teamLocked: true }, 'a', true);
    const area = screen.getByTestId('waiting-area');
    expect(teamButtons()).toHaveLength(0);
    expect(area.textContent).not.toContain('Pick a season team');
    expect([...area.querySelectorAll('p')].map((p) => p.dataset['testid'])).toEqual([
      'waiting-state',
    ]);
  });

  it('before the next round is started: still no team buttons', () => {
    show({ ...match, teamLocked: true, round: { id: 'r', status: 'created' } }, 'a');
    expect(teamButtons()).toHaveLength(0);
  });

  it('a newcomer beside a result still picks a team', () => {
    show(match, 'a', true);
    expect(teamButtons()).toHaveLength(4);
  });
});

describe('the players as figures in their teams (O213 M3)', () => {
  it('group them by team, then "No team yet", each with the team icon and the connection', () => {
    show(match, 'a');
    const list = screen.getByTestId('match-players');
    // The four teams in their order, then the players without one; a group shows its count.
    const groups = [...list.querySelectorAll<HTMLElement>('[data-group-key]')];
    expect(groups.map((g) => g.dataset['groupKey'])).toEqual([
      'spring',
      'summer',
      'autumn',
      'winter',
      'none',
    ]);
    expect(groups.map((g) => g.querySelector('.smg-group-count')?.textContent)).toEqual([
      '0',
      '1',
      '0',
      '1',
      '1',
    ]);
    const rows = [...list.querySelectorAll('li')];
    expect(rows.map((li) => li.querySelector('.player-name')?.textContent)).toEqual([
      'Anna',
      'bot-01',
      'Hanna',
    ]);
    // Each a figure, the viewer's crowned; the name has no bust of its own under it.
    expect(rows.map((li) => li.querySelector('.smg-fig')?.getAttribute('data-own'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(list.querySelector('.player-named')).toBeNull();
    const teams = rows.map((li) => li.querySelector('.match-player-team'));
    // The icon alone: the team's name is its accessible name and tooltip, never text.
    expect(teams.map((t) => t?.getAttribute('aria-label'))).toEqual([
      'Team Summer',
      'Team Winter',
      'no team yet',
    ]);
    expect(teams.every((t) => t?.getAttribute('role') === 'img')).toBe(true);
    expect(teams.map((t) => t?.textContent.trim())).toEqual(['', '', '–']);
    const presence = rows.map((li) => li.querySelector('.match-presence'));
    expect(presence.map((p) => p?.getAttribute('data-online'))).toEqual(['false', 'true', 'true']);
    // The dot alone is seen; the word stays for a screen reader (step B, 2027-01-01).
    expect(
      presence.map(
        (p) => p?.querySelector('.match-dot[aria-hidden]')?.nextElementSibling?.textContent,
      ),
    ).toEqual(['away', 'online', 'online']);
  });

  it('stand in the game’s room before the round, beside a result frameless', () => {
    show(match, 'a');
    expect(screen.getByTestId('waiting-area').className).toContain('smg-room gtn-studio');
    cleanup();
    show(match, 'a', true);
    expect(screen.getByTestId('waiting-area').className).not.toContain('smg-room');
  });
});

describe('a room that is dark in both themes (K232)', () => {
  it('marks itself for the kit before the round, and no other area does', () => {
    show(match, 'a');
    expect(screen.getByTestId('waiting-area').getAttribute('data-sk-ground')).toBe('dark');
    cleanup();
    show(match, 'a', true);
    expect(screen.getByTestId('waiting-area').hasAttribute('data-sk-ground')).toBe(false);
    cleanup();
    show({ ...match, gameId: 'seasonal-target' }, 'a');
    expect(screen.getByTestId('waiting-area').hasAttribute('data-sk-ground')).toBe(false);
  });
});

describe('a match without teams (O34)', () => {
  it('shows no team text or buttons, and one group of figures with name and connection', () => {
    show({ ...match, teamMatch: false }, 'a');
    const area = screen.getByTestId('waiting-area');
    expect(teamButtons()).toHaveLength(0);
    expect(area.textContent).not.toMatch(/team/i);
    const list = screen.getByTestId('match-players');
    expect(list.querySelectorAll('[data-group-key]')).toHaveLength(1);
    const rows = [...list.querySelectorAll('li')];
    // The figure, then one line: the name, the connection.
    expect(rows.map((li) => li.children.length)).toEqual([2, 2, 2]);
    expect(rows.map((li) => li.querySelector('.smg-member-line')?.children.length)).toEqual([
      2, 2, 2,
    ]);
    expect(rows[1]?.querySelector('.player-name')?.textContent).toBe('Anna');
    expect(rows[1]?.querySelector('.sk-visually-hidden')?.textContent).toBe('away');
  });
});

describe('the status line', () => {
  it('says whether the next round is set up and who starts it', () => {
    show(match, 'a');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Before the round');
    expect(screen.getByTestId('waiting-state').textContent).toBe(
      'Waiting for the host to start the next round.',
    );
    cleanup();
    const ready = { ...match, youHost: true, round: { id: 'r', status: 'created' } };
    show(ready, 'h', true);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Next round');
    expect(screen.getByTestId('waiting-state').textContent).toBe(
      'The next round is set up. Start it from the Host menu.',
    );
  });
});
