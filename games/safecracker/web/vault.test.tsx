// @vitest-environment jsdom
/**
 * @file   games/safecracker/web/vault.test.tsx
 * @module games/safecracker/web
 * @brief  The vault (O208): the dial, the code's wheels, the ranking and its rows.
 *
 * Responsibility: the dial's ring stands fixed with its numbers upright (placed by their angle, no
 *                 turn on the ring or a number), a fallen digit struck; only the inner disc turns,
 *                 to the last digit typed in the bar, else to the last digit of the viewer's newest
 *                 code, and rests for a spectator. One wheel per digit, "?" but the hint's. The
 *                 ranking keeps the server's order and pins the viewer's row; a row shows the name
 *                 ("(you)"), the best attempt's digits with its pegs (filled for in place, hollow for
 *                 elsewhere) and the counts as accessible text, the tries and a solve; a hidden
 *                 best attempt shows the name and the tries only.
 * Depends on:     vitest, @testing-library/react, ./Board, ./CodeInput, ./Dial, ./RankLine,
 *                 ./typedDigit
 * Spec:           docs/spec/02b-game-safecracker.md §10.1; docs/spec/09-testing-strategy.md §2
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PlayerPanel, SpectatorPanel } from './Board.js';
import { CodeInput } from './CodeInput.js';
import { ringSpot } from './Dial.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';
import { setTypedDigit } from './typedDigit.js';

afterEach(() => {
  cleanup();
  act(() => {
    setTypedDigit(null);
  });
});

const f = (exact: number, near: number, solved = false) => ({ exact, near, solved });
const best = { receiveSeq: 1, value: '1312', feedback: f(1, 2), tier: 'warm' as const };
const anna: RankRow = { playerId: 'p1', place: 2, tries: 2, solvedPlace: null, best };
const ben: RankRow = { playerId: 'p2', place: 1, tries: 1, solvedPlace: null, best: null };
const view = {
  length: 4,
  digits: 10,
  fallen: [7],
  hint: { position: 1, digit: 4 },
  guesses: [
    {
      receiveSeq: 1,
      receivedAt: 1_000,
      value: '1312',
      feedback: f(1, 2),
      tier: null,
      comment: null,
    },
    { receiveSeq: 3, receivedAt: 5_000, value: '0425', feedback: null, tier: null, comment: null },
  ],
  log: [],
  ranking: { rows: [ben, anna], own: anna },
};
const at = { names: { p1: 'Anna', p2: 'Ben' }, colors: {}, season: 'spring' as const };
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

const disc = (): HTMLElement => screen.getByTestId('dial-disc');

describe('the dial', () => {
  it('keeps its ring fixed and every number upright, a fallen one struck', () => {
    render(<PlayerPanel {...player} />);
    const ring = screen.getByTestId('dial-ring');
    expect(ring.style.transform).toBe('');
    const digits = ring.querySelectorAll('li');
    expect([...digits].map((li) => li.textContent).join('')).toBe('0123456789');
    // Placed by the angle only: 0 at the top, 5 at the bottom, none turned.
    expect(digits[0]?.style.left).toBe('50%');
    expect(digits[0]?.style.top).toBe('9%');
    expect(digits[5]?.style.top).toBe('91%');
    expect([...digits].every((li) => li.style.transform === '')).toBe(true);
    expect(ringSpot(3, 6)).toEqual({ left: '50.00%', top: '91.00%' });
    expect(digits[7]?.dataset.fallen).toBe('true');
    expect(digits[7]?.getAttribute('aria-label')).toBe('7, fallen');
  });

  it('turns its disc to the newest code’s last digit, then to a digit typed', () => {
    render(
      <>
        <PlayerPanel {...player} />
        <CodeInput {...player} />
      </>,
    );
    expect(disc().dataset.digit).toBe('5');
    expect(disc().style.getPropertyValue('--sc-turn')).toBe('180deg');
    expect(disc().getAttribute('aria-label')).toBe('Dial at 5');
    fireEvent.change(screen.getByTestId('code-box-0'), { target: { value: '3' } });
    expect(disc().dataset.digit).toBe('3');
    expect(disc().style.getPropertyValue('--sc-turn')).toBe('108deg');
  });

  it('rests for a spectator, who types and tries nothing', () => {
    render(<SpectatorPanel {...at} view={{ ...view, guesses: undefined }} specialOn />);
    expect(disc().dataset.digit).toBeUndefined();
    expect(disc().style.getPropertyValue('--sc-turn')).toBe('0deg');
    expect(disc().getAttribute('aria-label')).toBe('Dial at rest');
  });
});

describe('the door', () => {
  it('has one wheel per digit, "?" but the hint’s', () => {
    render(<PlayerPanel {...player} />);
    const wheels = within(screen.getByTestId('wheels')).getAllByRole('listitem');
    expect(wheels.map((w) => w.textContent)).toEqual(['?', '4', '?', '?']);
    expect(wheels[1]?.getAttribute('aria-label')).toBe('Digit 2: hint, 4');
    expect(wheels[0]?.getAttribute('aria-label')).toBe('Digit 1: unknown');
  });
});

describe('the ranking', () => {
  it('keeps the server’s order and marks the own row once, for the kit', () => {
    render(<PlayerPanel {...player} />);
    const rows = within(screen.getByTestId('ranking-rows')).getAllByRole('listitem');
    expect(rows.map((li) => li.textContent)).toEqual([
      '1Ben1 try',
      '2Anna (you)1312: 1 right · 2 wrong places2 tries',
    ]);
    expect(screen.queryByTestId('ranking-own')).toBeNull();
    expect(document.querySelector('[data-sk-own]')?.textContent).toBe(
      '2Anna (you)1312: 1 right · 2 wrong places2 tries',
    );
  });
});

describe('a ranking row', () => {
  const row = (r: RankRow): HTMLElement => {
    render(
      <p data-testid="row">
        <RankLine row={r} name="Ben" you={false} length={4} />
      </p>,
    );
    return screen.getByTestId('row');
  };

  it('draws filled pegs for digits in place, hollow ones for digits elsewhere', () => {
    const el = row({ ...anna, best: { ...best, feedback: f(2, 1) } });
    const pegs = within(el).getByTestId('pegs');
    expect(pegs.getAttribute('aria-hidden')).toBe('true');
    expect([...pegs.children].map((p) => (p as HTMLElement).dataset.peg)).toEqual([
      'hit',
      'hit',
      'near',
    ]);
    expect(el.querySelector('.sk-visually-hidden')?.textContent).toBe(': 2 right · 1 wrong place');
  });

  it('says a solve with its place, and the opened safe in words', () => {
    const el = row({ ...anna, solvedPlace: 1, best: { ...best, feedback: f(4, 0, true) } });
    expect(el.textContent).toBe('Ben1312: correct — the safe is open2 triessolved · place 1');
  });

  it('shows the name and the tries only where the best attempt is hidden', () => {
    expect(row({ ...anna, tries: 5, best: null }).textContent).toBe('Ben5 tries');
  });

  it('changes its signature when the tries, the best attempt or the solve change', () => {
    const base = rankSignature(anna);
    expect(rankSignature({ ...anna, place: 3 })).toBe(base);
    expect(rankSignature({ ...anna, tries: 3 })).not.toBe(base);
    expect(rankSignature({ ...anna, best: { ...best, feedback: f(2, 2) } })).not.toBe(base);
    expect(rankSignature({ ...anna, solvedPlace: 1 })).not.toBe(base);
  });
});
