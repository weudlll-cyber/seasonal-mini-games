// @vitest-environment jsdom
/**
 * @file   games/guess-the-number/web/studio.test.tsx
 * @module games/guess-the-number/web
 * @brief  The studio (O208): the LED panel, "Just in" and the ranking's rows.
 *
 * Responsibility: a player's LED shows their own newest guess, held by Frost with the seconds
 *                 left; a spectator's the round's newest with its player's name; an answer shows
 *                 its arrow and its word with the heat's tier word. "Just in" holds the newest four
 *                 guesses, newest first. The ranking keeps the server's order, pins the viewer's
 *                 row, and a row shows the name ("(you)"), the hottest number with its answer, the
 *                 comment (else the tier's word), the tries and a solve's place; a hidden best
 *                 guess shows the name and the tries only.
 * Depends on:     vitest, @testing-library/react, ./fixtures, ./PlayerPanel, ./SpectatorPanel,
 *                 ./RankLine
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1; docs/spec/09-testing-strategy.md §2
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { answered, view } from './fixtures.js';
import { PlayerPanel } from './PlayerPanel.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';
import { SpectatorPanel } from './SpectatorPanel.js';

afterEach(() => {
  cleanup();
});

const names = { p1: 'Anna', p2: 'Ben' };
const player = {
  view,
  names,
  colors: {},
  viewerKey: 'p1',
  act: vi.fn(),
  canAct: false,
  frostDelayMs: 3_000,
  now: () => 6_000,
  waitS: null,
  season: 'summer' as const,
  specialOn: false,
};

const items = (id: string): (string | null)[] =>
  within(screen.getByTestId(id))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('the studio of a player', () => {
  it('shows their own newest guess on the LED, held with the seconds left', () => {
    render(<PlayerPanel {...player} />);
    const led = screen.getByTestId('led');
    expect(led.textContent).toBe('Your last guess700 answer arriving… 2 s');
  });

  it('lists the newest guesses just in, newest first, own ones marked', () => {
    render(<PlayerPanel {...player} />);
    expect(items('just-in')).toEqual([
      'You700answer arriving… 2 s',
      'Ben40answer arriving… 0 s',
      'You300↑ higherMild.',
    ]);
    const own = within(screen.getByTestId('just-in'))
      .getAllByRole('listitem')
      .map((li) => li.dataset['own']);
    expect(own).toEqual(['true', 'false', 'true']);
  });

  it('ranks as the server did and pins the own row', () => {
    render(<PlayerPanel {...player} />);
    expect(items('ranking-rows')).toEqual(['1Ben1 try', '2Anna (you)300 ↑ higherMild.2 tries']);
    expect(screen.getByTestId('ranking-own').textContent).toBe(
      '2Anna (you)300 ↑ higherMild.2 tries',
    );
  });
});

describe('the studio of a spectator', () => {
  it('shows the round newest guess on the LED with its player', () => {
    // The spectator's view: no own guesses and no own row (the server's `own` is null).
    const spectator = {
      ...view,
      guesses: undefined,
      log: [{ ...view.log[0], ...answered, held: false }],
      ranking: { ...view.ranking, own: null },
    };
    render(
      <SpectatorPanel
        view={spectator}
        names={names}
        colors={{}}
        season="summer"
        specialOn={false}
      />,
    );
    expect(screen.getByTestId('led').textContent).toBe('Latest guessBen40 ↑ higher CoolMild.');
    expect(screen.queryByTestId('ranking-own')).toBeNull();
  });
});

describe('a ranking row', () => {
  const row: RankRow = {
    playerId: 'p2',
    place: 1,
    tries: 5,
    solvedPlace: 1,
    best: { receiveSeq: 9, value: 1_234, feedback: 'correct', tier: 'correct' },
  };

  it('shows the tier word without a comment, and a solve with its place', () => {
    render(
      <p data-testid="row">
        <RankLine row={row} name="Ben" you={false} comment={null} />
      </p>,
    );
    expect(screen.getByTestId('row').textContent).toBe(
      'Ben1,234 ✓ correctFound5 triessolved · place 1',
    );
  });

  it('marks only a comment longer than eight characters, which a narrow phone leaves out (O270)', () => {
    render(
      <p>
        <RankLine row={row} name="Ben" you={false} comment="Far too high" />
        <RankLine row={row} name="Ada" you={false} comment="Mild." />
      </p>,
    );
    expect(screen.getByText('Far too high').dataset['long']).toBe('true');
    expect(screen.getByText('Mild.').dataset['long']).toBeUndefined();
  });

  it('shows the name and the tries only where the best guess is hidden', () => {
    render(
      <p data-testid="row">
        <RankLine
          row={{ ...row, best: null, solvedPlace: null }}
          name="Ben"
          you={false}
          comment={null}
        />
      </p>,
    );
    expect(screen.getByTestId('row').textContent).toBe('Ben5 tries');
  });

  it('changes its signature when the tries, the best guess or the solve change', () => {
    const base = rankSignature(row);
    expect(rankSignature({ ...row, place: 3 })).toBe(base);
    expect(rankSignature({ ...row, tries: 6 })).not.toBe(base);
    expect(rankSignature({ ...row, solvedPlace: null })).not.toBe(base);
  });
});
