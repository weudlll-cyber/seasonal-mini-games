// @vitest-environment jsdom
/**
 * @file   games/safecracker/web/panels.test.tsx
 * @module games/safecracker/web
 * @brief  The vault's facts, the info line, the result panel and every sentence of the game's text.
 *
 * Responsibility: the code line, the dial's ring with a fallen digit labelled, the free hint, the
 *                 pegs' legend; the phone's info line with its crossed chip; the result with the
 *                 code or every player's; the guess rows (code
 *                 as text, answer words with pegs and plurals, "tried a code", own rows pending under
 *                 Frost); refusal words; event lines and the Leaf Fall banner; the intro line;
 *                 the special's sentence; the `GameWeb` line.
 * Depends on:     vitest, @testing-library/react, ./Board, ./ResultPanel, ./text, ./index
 * Spec:           docs/spec/02b-game-safecracker.md §2, §4, §5.2, §7, §8, §10
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { InfoLine, PlayerPanel, SpectatorPanel } from './Board.js';
import { safecrackerWeb } from './index.js';
import { ResultPanel } from './ResultPanel.js';
import { answerOf, counts, safecrackerText as text } from './text.js';

afterEach(() => {
  cleanup();
});

const f = (exact: number, near: number, solved = false) => ({ exact, near, solved });
const answered = { feedback: f(1, 3), tier: 'hot' as const, comment: 'Click… click… so close.' };
const held = { feedback: null, tier: null, comment: null };
const board = {
  length: 4,
  digits: 10,
  fallen: [7],
  hint: { position: 1, digit: 4 },
  ranking: { rows: [], own: null },
};
const view = {
  ...board,
  guesses: [
    { receiveSeq: 1, receivedAt: 1_000, value: '1312', ...answered },
    { receiveSeq: 3, receivedAt: 5_000, value: '0427', ...held },
  ],
  log: [{ receiveSeq: 2, receivedAt: 2_000, playerId: 'p2', value: null, ...held, held: false }],
};
const names = { p1: 'Anna', p2: 'Ben' };
const colors = { p1: 'var(--sk-color-spring)', p2: 'var(--sk-color-autumn)' };
const props = {
  act: () => Promise.resolve({ ok: true }),
  canAct: true,
  frostDelayMs: null,
  waitS: null,
  names,
  colors,
};

describe('the vault’s facts', () => {
  it('shows the line, the ring with the fallen digit, the free hint and the legend', () => {
    render(<PlayerPanel view={view} {...props} now={() => 0} season="spring" specialOn />);
    expect(screen.getByTestId('code-line').textContent).toBe('4-digit code, digits 0–9');
    const ring = screen.getByTestId('dial-ring').querySelectorAll('li');
    expect(ring).toHaveLength(10);
    expect(ring[7]?.getAttribute('aria-label')).toBe('7, fallen');
    expect(ring[7]?.dataset.fallen).toBe('true');
    expect(ring[3]?.getAttribute('aria-label')).toBe('3');
    expect(screen.getByTestId('hint').textContent).toBe('Free hint: the 2nd digit is 4.');
    // The pegs and the answers' words explained once (02b §10.1, T143).
    expect(screen.getByTestId('peg-legend').textContent).toBe(
      ' right = right digit, right place  wrong place = right digit in the wrong place',
    );
  });

  it('shows a spectator no hint where the view has none', () => {
    render(
      <SpectatorPanel
        view={{ ...board, hint: null, log: [] }}
        names={names}
        colors={colors}
        season="autumn"
        specialOn
      />,
    );
    expect(screen.queryByTestId('hint')).toBeNull();
  });
});

describe('the result panel', () => {
  it('reveals the shared code and the codes tried, the viewer first', () => {
    const result = {
      length: 4,
      digits: 10,
      secret: '0427',
      secrets: null,
      guesses: {
        p1: [{ value: '0427', feedback: f(4, 0, true) }],
        p2: [{ value: '1312', feedback: f(0, 1) }],
      },
    };
    const props = { view: result, names, colors, viewerKey: 'p2' };
    render(<ResultPanel {...props} part="reveal" />);
    const reveal = screen.getByTestId('sc-result');
    expect(reveal.querySelector('.sc-secret')?.textContent).toBe('Code: 0427 (4 digits, 0–9)');
    expect(reveal.querySelector('.sc-result-code')?.textContent).toBe('0427');
    cleanup();
    render(<ResultPanel {...props} part="history" />);
    const rows = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(rows).toEqual(['Ben: 1312 (1 wrong place)', 'Anna: 0427 open']);
  });

  it('shows every player’s own code in individual mode', () => {
    const result = {
      length: 3,
      digits: 6,
      secret: null,
      secrets: { p1: '012', p2: '345' },
      guesses: { p1: [], p2: [] },
    };
    const props = { view: result, names, colors, viewerKey: null };
    render(<ResultPanel {...props} part="reveal" />);
    expect(screen.getByTestId('sc-result').textContent).toContain(
      'Everyone had their own code (3 digits, 0–5).',
    );
    cleanup();
    render(<ResultPanel {...props} part="history" />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Anna — code 012: did not guess',
      'Ben — code 345: did not guess',
    ]);
  });
});

describe('the text', () => {
  it('leaves the zero parts out, "no digit right" when both are zero (T143)', () => {
    expect(counts(f(2, 1))).toBe('2 right · 1 wrong place');
    expect(counts(f(1, 2))).toBe('1 right · 2 wrong places');
    expect(counts(f(3, 0))).toBe('3 right');
    expect(counts(f(0, 2))).toBe('2 wrong places');
    expect(counts(f(0, 0))).toBe('no digit right');
  });

  it('turns a view into rows with codes, answers and pegs', () => {
    const rows = text.guesses(view);
    expect(rows[0]).toMatchObject({
      playerId: null,
      text: '1312',
      value: null,
      feedback: null,
      pending: false,
    });
    expect(rows[0]?.answer).toEqual({
      text: '1 right · 3 wrong places',
      // Green only from half the digits in the right place (T139).
      tone: 'far',
      pegs: ['hit', 'near', 'near', 'near'],
    });
    expect(rows[1]).toMatchObject({ text: '0427', answer: null, pending: true });
    expect(rows[2]).toMatchObject({
      playerId: 'p2',
      text: 'tried a code',
      answer: null,
      pending: false,
    });
    expect(answerOf(f(4, 0, true), 4)).toMatchObject({
      text: 'correct — the safe is open',
      tone: 'correct',
    });
    expect(answerOf(f(1, 0), 4).tone).toBe('far');
    expect(answerOf(f(2, 0), 4).tone).toBe('close');
    expect(answerOf(f(1, 3), 4).tone).toBe('far');
    expect(answerOf(f(3, 0), 6).tone).toBe('close');
  });
});

describe('the sentences', () => {
  it('words refusals, events, banners, the intro and the specials', () => {
    expect(text.code('DIGIT_REMOVED')).toBe('That digit has fallen.');
    expect(text.code('ALREADY_GUESSED')).toBe('You already tried that code.');
    expect(text.code('CODE_INVALID')).toEqual(expect.any(String));
    expect(text.code('COOLDOWN_ACTIVE')).toBeNull();
    const fall = { type: 'DigitsFallen', index: 1, digits: [7] };
    expect(text.event(fall, names)).toEqual({
      text: 'Leaf Fall: 7 is not in the code.',
      playerId: null,
      special: true,
    });
    expect(text.banner?.({ ...fall, digits: [1, 3, 7] })).toBe(
      'Leaf Fall: 1, 3 and 7 are not in the code.',
    );
    expect(text.banner?.({ type: 'GuessFed' })).toBeNull();
    const hint = { position: 0, digit: 5 };
    // The hint shows once, in the vault (O47).
    expect(text.event({ type: 'HintGiven', playerId: null, hint }, names)).toBeNull();
    expect(text.event({ type: 'HintGiven', playerId: null, hint: null }, names)).toBeNull();
    expect(text.event({ type: 'HintGiven', playerId: 'p1', hint }, names)).toBeNull();
    expect(text.event({ type: 'GuessFed' }, names)).toBeNull();
    expect(text.intro?.(view, 'shared')).toBe('Shared 4-digit code, digits 0–9');
    expect(text.intro?.(view, 'individual')).toBe(
      'Everyone has their own 4-digit code, digits 0–9',
    );
    expect(text.intro?.(null, 'shared')).toBeNull();
    expect(text.specialRule?.('autumn')).toContain('falls out');
    expect(text.specialRule?.('summer')).toBeNull();
  });

  it('is one GameWeb line with the game’s settings', () => {
    expect(Object.keys(safecrackerWeb).sort()).toEqual([
      'Input',
      'Line',
      'Player',
      'Result',
      'Spectator',
      'darkRoom',
      'layout',
      'room',
      'settings',
      'text',
    ]);
    expect(safecrackerWeb.settings.map((d) => d.key)).toContain('code.length');
    // The vault is the round's scene (O208).
    expect(safecrackerWeb.layout).toBe('scene');
  });
});

describe("the phone's info line", () => {
  it('is the compact digit strip with the fallen digit crossed, then the hint (T141)', () => {
    render(<InfoLine view={view} names={names} colors={colors} season="autumn" specialOn />);
    const line = screen.getByTestId('sc-line');
    const chips = screen.getByTestId('digit-strip').querySelectorAll('li');
    expect(chips).toHaveLength(10);
    expect(chips[7]?.getAttribute('aria-label')).toBe('7, fallen');
    // Crossed from corner to corner (T153), no small badge that reads as "±".
    expect(chips[7]?.querySelector('svg.sc-cross path')?.getAttribute('d')).toBe(
      'M1 1 9 9M9 1 1 9',
    );
    expect(chips[7]?.textContent).toBe('7');
    expect(line.textContent).toContain('Hint: 2nd is 4');
  });
});
