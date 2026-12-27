// @vitest-environment jsdom
/**
 * @file   games/bomb-defusal/web/bunker.test.tsx
 * @module games/bomb-defusal/web
 * @brief  The bunker (O208): the drawn bomb's cuts (D4) and the ranking's rows.
 *
 * Responsibility: the drawn bomb shows one wire per colour of the round and cuts only the
 *                 viewer's own right start from their own best attempt (the server's
 *                 `ranking.own.best`), each split with its order badge 1, 2, … in cutting order;
 *                 another player's attempt cuts nothing, and a spectator sees no cut. The timer reads
 *                 the round's time left where the props carry its end, else "--:--". The ranking keeps the
 *                 server's order and pins the viewer's row. A row shows the name ("(you)"), the best
 *                 attempt as chips in order, ✓ on the right start and ✂ on the first wrong cut, each
 *                 chip named (accessible text and tooltip), "k of N" or "BOOM", the tries and a
 *                 solve's place; a hidden best attempt shows the name and the tries only.
 * Depends on:     vitest, @testing-library/react, ./panels, ./RankLine
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1; docs/spec/09-testing-strategy.md §2
 */
import type { Wire } from '@smg-game/bomb-defusal';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PlayerPanel, SpectatorPanel } from './panels.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';

afterEach(() => {
  cleanup();
});

const row = (playerId: string, place: number, value: Wire[] | null, correct = 0): RankRow => ({
  playerId,
  place,
  tries: 2,
  solvedPlace: null,
  best:
    value === null
      ? null
      : { receiveSeq: place, value, feedback: { correct, defused: correct === 4 }, tier: null },
});

// Ben's best has three right: it must never cut a wire of Anna's bomb.
const ben = row('p2', 1, ['white', 'green', 'blue', 'red'], 3);
const anna = row('p1', 2, ['yellow', 'red', 'blue', 'green'], 2);
const view = {
  wires: ['red', 'blue', 'yellow', 'green', 'white', 'black'],
  cuts: 4,
  penaltyS: 5,
  harmless: ['black'],
  hint: null,
  guesses: [],
  log: [],
  ranking: { rows: [ben, anna], own: anna },
};
const at = { names: { p1: 'Anna', p2: 'Ben' }, colors: {}, season: 'autumn' as const };
const player = {
  ...at,
  view,
  viewerKey: 'p1',
  act: () => Promise.resolve({ ok: true }),
  canAct: true,
  frostDelayMs: null,
  now: () => 0,
  waitS: null,
  specialOn: true,
};

// Each drawn cable: its colour, and its badge where it is cut.
const drawn = () => {
  const art = screen.getByTestId('bomb-art');
  return [...art.querySelectorAll<SVGGElement>('.bd-cable')].map((g) => [
    g.dataset['wire'],
    art.querySelector(`.bd-art-badge[data-wire="${g.dataset['wire'] ?? ''}"]`)?.textContent ?? null,
  ]);
};

describe('the drawn bomb (D4)', () => {
  it('cuts only the viewer’s own right start, badges in cutting order', () => {
    render(<PlayerPanel {...player} />);
    expect(drawn()).toEqual([
      ['red', '2'],
      ['blue', null],
      ['yellow', '1'],
      ['green', null],
      ['white', null],
      ['black', null],
    ]);
    const el = screen.getByTestId('bomb-art');
    const art = within(el);
    // The badge and the split cable are for the eye; the name says the cut in words.
    const badge = el.querySelector('.bd-art-badge[data-wire="yellow"]');
    expect(badge?.closest('[aria-hidden="true"]')).toBeTruthy();
    const yellow = el.querySelector<HTMLElement>('li.bd-art-wire[data-wire="yellow"]');
    expect(yellow?.title).toBe('yellow, cut 1');
    expect(yellow?.querySelector('.bd-art-name')?.textContent).toBe('yellow, cut 1');
    expect(el.querySelector('li[data-wire="black"]')?.getAttribute('title')).toBe(
      'black, harmless',
    );
    // A cut cable is drawn in two parts round its gap; a whole one in one.
    const strands = (w: string) =>
      el.querySelectorAll(`.bd-cable[data-wire="${w}"] .bd-cable-core`);
    expect(strands('yellow')).toHaveLength(2);
    expect(strands('blue')).toHaveLength(1);
    // The cables swing out left and right in turn; the sway's direction follows that side.
    const sides = [...el.querySelectorAll<SVGGElement>('.bd-cable')].map((g) => g.dataset['side']);
    expect(sides).toEqual(['left', 'right', 'left', 'right', 'left', 'right']);
    // Without a round end from the platform the timer reads "--:--".
    expect(art.getByTestId('bomb-timer').textContent).toBe('--:--');
  });

  it('reads the round’s time left as m:ss where the props carry its end', () => {
    render(<PlayerPanel {...player} {...{ endsAt: 591_400 }} now={() => 0} />);
    expect(screen.getByTestId('bomb-timer').textContent).toBe('9:51');
  });

  it('cuts nothing without an own best attempt, nor for a spectator', () => {
    const fresh = {
      ...view,
      ranking: { rows: [ben, row('p1', 2, null)], own: row('p1', 2, null) },
    };
    render(<PlayerPanel {...player} view={fresh} />);
    expect(drawn().filter(([, badge]) => badge !== null)).toEqual([]);
    cleanup();
    const watched = { ...view, ranking: { rows: [ben, anna], own: null } };
    render(<SpectatorPanel view={watched} {...at} specialOn />);
    expect(drawn().filter(([, badge]) => badge !== null)).toEqual([]);
    expect(screen.queryByTestId('ranking-own')).toBeNull();
  });
});

describe('the ranking', () => {
  it('keeps the server’s order and marks the own row once, for the kit', () => {
    render(<PlayerPanel {...player} />);
    const rows = within(screen.getByTestId('ranking-rows'))
      .getAllByRole('listitem')
      .filter((li) => li.classList.contains('smg-scene-row'))
      .map((li) => li.querySelector('.bd-rank-name')?.textContent);
    expect(rows).toEqual(['Ben', 'Anna (you)']);
    expect(screen.queryByTestId('ranking-own')).toBeNull();
    expect(document.querySelector('[data-sk-own]')?.textContent).toContain('Anna (you)');
  });
});

describe('a ranking row', () => {
  const show = (r: RankRow) => {
    render(
      <div data-testid="row">
        <RankLine row={r} name="Ben" you={false} cuts={4} />
      </div>,
    );
    return screen.getByTestId('row');
  };
  const chips = (el: HTMLElement) =>
    [...el.querySelectorAll<HTMLElement>('.bd-rank-chip')].map((c) => [
      c.title,
      c.querySelector('.bd-rank-mark')?.textContent ?? null,
    ]);

  it('marks the right start ✓ and the first wrong cut ✂, each chip named', () => {
    const el = show(ben);
    expect(chips(el)).toEqual([
      ['white, right', '✓'],
      ['green, right', '✓'],
      ['blue, right', '✓'],
      ['red, first wrong cut', '✂'],
    ]);
    expect(el.textContent).toContain('3 of 4');
    expect(el.textContent).toContain('2 tries');
  });

  it('says BOOM for no right cut, and a defused bomb with its place', () => {
    const boom = show(row('p2', 3, ['blue', 'red', 'yellow', 'white'], 0));
    expect(chips(boom)[0]).toEqual(['blue, first wrong cut', '✂']);
    expect(chips(boom)[1]).toEqual(['red', null]);
    expect(boom.textContent).toContain('💥 BOOM');
    cleanup();
    const won = show({ ...row('p2', 1, ['red', 'blue', 'yellow', 'white'], 4), solvedPlace: 1 });
    expect(chips(won).map(([, mark]) => mark)).toEqual(['✓', '✓', '✓', '✓']);
    expect(won.textContent).toContain('4 of 4');
    expect(won.textContent).toContain('defused · place 1');
  });

  it('shows the name and the tries only where the best attempt is hidden', () => {
    expect(show(row('p2', 1, null)).textContent).toBe('Ben2 tries');
  });

  it('changes its signature when the tries, the best attempt or the solve change', () => {
    const base = rankSignature(ben);
    expect(rankSignature({ ...ben, place: 3 })).toBe(base);
    expect(rankSignature({ ...ben, tries: 6 })).not.toBe(base);
    expect(rankSignature({ ...ben, solvedPlace: 1 })).not.toBe(base);
  });
});
