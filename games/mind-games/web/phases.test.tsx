// @vitest-environment jsdom
/**
 * @file   games/mind-games/web/phases.test.tsx
 * @module games/mind-games/web
 * @brief  The round's phases on screen, the round's box in the prefs, a refused pre-pick.
 *
 * Responsibility: with the round's public timing (the defaults 120/30/60 and the hold of 5 s):
 *                 the next change in words through Join, Play, Reveal and the hold before the
 *                 result (T384); the feed's sentences (the first choices' countdown, every
 *                 change a switch, the reveal, the hold); every countdown to the result rounding as
 *                 the platform's round bar (its `clockText`, whole seconds down; the bar's
 *                 "Result in 0:04" in the hold, T386) at x.0, x.4 and x.9 s left (O107); the
 *                 screen reader's sentence
 *                 per phase; the strip's current phase (highlighted, filling, named "now" for a
 *                 screen reader, the others plain), its delay sentence and no markers (O92); the
 *                 buttons off after the join time for a
 *                 player not in the round, with the reason, and on for one in it; the box from
 *                 the player's prefs, saved there 2.1 s after a change; the notice of a pre-pick
 *                 the round refused, live and after a reconnect.
 * Depends on:     vitest, @testing-library/react, ./fixtures, ./MindInput, ./phases,
 *                 ./useSavedPrefs
 * Spec:           docs/spec/02e-game-mind-games.md §4, §6, §7, §11; docs/spec/09-testing-strategy.md §4.2
 */
import { clockText } from '@seasonal/kit';
import type { OwnMatchPart, PhasedTiming } from '@smg/game-sdk';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { inputProps, playerView } from './fixtures.js';
import { MindInput } from './MindInput.js';
import { announcement, feedNote, nextChange, phaseOf } from './phases.js';
import { SAVE_AFTER_MS } from './useSavedPrefs.js';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const plan = { entryEndMs: 60_000, actionsEndMs: 90_000, endMs: 120_000, viewDelayMs: 30_000 };
// The result 5 s after the plan's end (the default hold, T384).
const at = (ms: number): PhasedTiming => ({
  opensAt: 1_000,
  plan,
  endsAt: 126_000,
  now: () => 1_000 + ms,
});

describe('Mind Games phases in words (02e §4, §6, §11)', () => {
  it('names the next change through every phase', () => {
    expect(nextChange(at(36_000))).toBe('Joining closes in 0:24 · Choices close in 0:54');
    expect(nextChange(at(78_000))).toBe('Choices close in 0:12');
    expect(nextChange(at(102_000))).toBe('Reveal · result in 0:23');
    // The hold: the stage stands until the result, which the line counts down to (T384).
    expect(nextChange(at(121_000))).toBe('Choices closed · result in 0:04');
    expect(nextChange(at(125_000))).toBe('The round is over.');
    expect([10_000, 70_000, 100_000, 130_000].map((ms) => phaseOf(at(ms)))).toEqual([
      'join',
      'play',
      'reveal',
      'over',
    ]);
    expect(announcement('play')).toBe('Joining has closed.');
    expect(announcement('reveal')).toBe('Choices are closed.');
  });

  it('says what the feed shows: its countdown, every change a switch, the reveal', () => {
    expect(feedNote(at(18_000), 0, true)).toBe('The first choices show in 12\u00a0s.');
    expect(feedNote(at(40_000), 5, false)).toBeNull();
    expect(feedNote(at(91_000), 23, false)).toBe(
      'Choices are closed. Revealing the last 30\u00a0s of play — the result follows in 34\u00a0s.',
    );
    expect(feedNote(at(121_000), 23, false)).toBe(
      'Choices are closed — the result follows in 4\u00a0s.',
    );
    // Journey 38's timings (60/10/30): the feed passes the join time at 40 s, before play ends.
    const short = { entryEndMs: 30_000, actionsEndMs: 50_000, endMs: 60_000, viewDelayMs: 10_000 };
    const t45 = { opensAt: 0, plan: short, endsAt: 65_000, now: () => 45_000 };
    expect(feedNote(t45, 23, false)).toBe('All 23 choices are in. Every change now is a switch.');
  });
});

describe('Mind Games countdowns against the platform’s rounding (O107)', () => {
  // The time to the result through the platform's clockText, as the round bar's "Result in"
  // in the hold (apps/web roundText `barTime`, T386).
  const bar = (t: PhasedTiming) => clockText(Math.max(0, t.endsAt - t.now()));

  it('rounds as the bar in the reveal, the hold and the feed, at x.0, x.4 and x.9 s left', () => {
    // 23 and 4 seconds and a fraction before the result: in the reveal and in the hold.
    for (const whole of [23_000, 4_000])
      for (const part of [0, 400, 900]) {
        const t = at(125_000 - whole - part);
        const shown = bar(t);
        expect(shown).toBe(`0:${String(whole / 1_000).padStart(2, '0')}`);
        expect(nextChange(t).endsWith(`result in ${shown}`), `${String(whole + part)} ms`).toBe(
          true,
        );
        expect(feedNote(t, 6, false)).toContain(
          `the result follows in ${String(whole / 1_000)}\u00a0s.`,
        );
      }
  });
});

describe('Mind Games input with the round timing (02e §5.2, §11)', () => {
  it('highlights the phase the round is in, fills it as it runs, and says the delay', () => {
    render(<MindInput {...inputProps(playerView([], 0))} timing={at(36_000)} />);
    expect(screen.getByTestId('next-change').textContent).toBe(
      'Joining closes in 0:24 · Choices close in 0:54',
    );
    expect(screen.getByTestId('delay-line').textContent).toBe('You see the round 30 s late');
    const parts = [...document.querySelectorAll('.sk-phase')];
    expect(parts.map((p) => p.getAttribute('aria-current'))).toEqual(['step', null, null]);
    expect(parts[0]?.textContent).toContain('Join · now');
    // 36 s of a 60 s join: 60 % filled; the other parts have no bar.
    expect(document.querySelectorAll('.sk-phase-fill')).toHaveLength(1);
    expect(parts[0]?.querySelector('.sk-phase-fill')?.getAttribute('style')).toContain(
      'width: 60%',
    );
    expect(document.querySelector('.mg-markers')).toBeNull();
    cleanup();
    render(<MindInput {...inputProps(playerView([], 0))} timing={at(100_000)} />);
    const later = [...document.querySelectorAll('.sk-phase')];
    expect(later.map((p) => p.getAttribute('aria-current'))).toEqual([null, null, 'step']);
  });

  it('holds a player not in the round after the join time, with the reason', () => {
    render(<MindInput {...inputProps(playerView([], 0))} timing={at(61_000)} />);
    const radios = screen.getAllByRole<HTMLButtonElement>('radio');
    expect(radios.every((r) => r.disabled)).toBe(true);
    expect(document.querySelector('.sk-message--error')?.textContent).toBe(
      'Joining this round has closed. You can play the next round.',
    );
    cleanup();
    render(<MindInput {...inputProps(playerView([['me', 'winter']], 0))} timing={at(61_000)} />);
    expect(screen.getAllByRole<HTMLButtonElement>('radio').some((r) => !r.disabled)).toBe(true);
  });
});

describe('Mind Games own part of the match (02e §6.3, §7)', () => {
  const own = (over: Partial<OwnMatchPart> = {}): OwnMatchPart => ({
    roundIndex: 2,
    prefs: { picks: { '2': 'all' }, hide: true },
    save: vi.fn((_prefs: unknown) => Promise.resolve({ ok: true })),
    refusedPrePick: null,
    ...over,
  });

  it('starts the box from the prefs and saves it there', async () => {
    vi.useFakeTimers();
    const part = own({ prefs: { picks: {}, hide: true } });
    render(<MindInput {...inputProps(playerView([], 0))} own={part} />);
    const box = screen.getByLabelText<HTMLInputElement>('Hide my switches');
    expect(box.checked).toBe(true);
    fireEvent.click(box);
    await act(async () => {
      vi.advanceTimersByTime(SAVE_AFTER_MS);
      await Promise.resolve();
    });
    expect(part.save).toHaveBeenCalledWith({ picks: {}, hide: false });
  });

  it('takes a new match’s value with the account’s box only, no picks (O116)', () => {
    render(<MindInput {...inputProps(playerView([], 0))} own={own({ prefs: { hide: true } })} />);
    expect(screen.getByLabelText<HTMLInputElement>('Hide my switches').checked).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells a refused pre-pick to its player, after a reconnect and as it arrives', () => {
    render(<MindInput {...inputProps(playerView([], 0))} own={own()} />);
    expect(screen.getByRole('alert').textContent).toBe(
      'Your pre-pick All was not offered in round 2.',
    );
    cleanup();
    const live = own({ prefs: { picks: { '2': 'spring' } }, refusedPrePick: 'JOIN_CLOSED' });
    render(<MindInput {...inputProps(playerView([], 0))} own={live} />);
    expect(screen.getByRole('alert').textContent).toBe(
      'Your pre-pick for round 2 was not taken: Joining this round has closed. You can play the next round.',
    );
    cleanup();
    render(<MindInput {...inputProps(playerView([['me', 'winter']], 0))} own={own()} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
