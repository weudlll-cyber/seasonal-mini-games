// @vitest-environment jsdom
/**
 * @file   games/mind-games/web/FlightBand.test.tsx
 * @module games/mind-games/web
 * @brief  Mind Games' flight band: the waves it draws from released steps, and their lives.
 *
 * Responsibility: ./FlightBand in the stage's choice row, fed a played round's views step by
 *                 step (02e §11.1): a wave per released step, never cut short by the next, the
 *                 times handed to the CSS, shortened near the round's result screen, a standing
 *                 coin fading at once where the next step's coin lands beside it, nothing left
 *                 after a wave's life, nothing with reduced motion; a card's number rising as its
 *                 coin lands, not before (O220).
 *                 jsdom lays nothing out: the cards are given boxes. The rules: ./flights.test.
 * Depends on:     vitest, @testing-library/react, ./ChoiceButtons, ./fixtures, ./flightTimes
 * Spec:           docs/spec/02e-game-mind-games.md §11.1; docs/spec/09-testing-strategy.md §4.2
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChoiceButtons } from './ChoiceButtons.js';
import { names, spectatorView } from './fixtures.js';
import { FLIGHT_MS } from './flightTimes.js';

type Moves = Parameters<typeof spectatorView>[0];
type Cfg = Parameters<typeof spectatorView>[2];

const VISIBLE: Cfg = { switchVisibility: 'visible' };
// A normal wave's life: its flight, its stand and its fade.
const LIFE = 2_400;
const SEASONS = ['spring', 'summer', 'autumn', 'winter', 'all'];

// Every media query false but those `on` names.
function media(on: readonly string[]): void {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: on.some((w) => q.includes(w)) }));
}

const drawn = () =>
  [...screen.getByTestId('flight-band').querySelectorAll<HTMLElement>('.mg-flight')].map((f) => ({
    to: f.getAttribute('data-to'),
    at: f.style.getPropertyValue('--mg-to'),
    name: f.querySelector('.mg-flight-name')?.textContent ?? null,
    gone: f.getAttribute('data-gone'),
  }));

// The CSS times of the band's first flight and of the band.
const cssTimes = () => {
  const f = screen.getByTestId('flight-band').querySelector<HTMLElement>('.mg-flight')?.style;
  return [
    f?.getPropertyValue('--mg-fly'),
    f?.getPropertyValue('--mg-fade-at'),
    f?.getPropertyValue('--mg-fade'),
  ];
};

// The stage's choice row, fed the round's views at the cuts given, one by one; `left`: the
// time before the result screen, by the round's timing.
function feed(moves: Moves, cfg?: Cfg, left?: number) {
  const timing =
    left === undefined
      ? undefined
      : {
          opensAt: 0,
          now: () => 60_000 - left,
          // The result at the plan's end here, so `left` is what is left before both.
          endsAt: 60_000,
          plan: { entryEndMs: 30_000, actionsEndMs: 45_000, endMs: 60_000, viewDelayMs: 15_000 },
        };
  const row = (cut: number) => (
    <ChoiceButtons
      view={spectatorView(moves, cut, cfg)}
      own={null}
      choose={null}
      canAct
      names={names}
      timing={timing}
    />
  );
  const r = render(row(0));
  return (cut: number) => {
    r.rerender(row(cut));
  };
}

const later = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  media([]);
  // Five cards 190 px wide (186 inside their frames), 10 px apart, in a band 990 px wide.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const i = SEASONS.indexOf(this.getAttribute('data-choice') ?? '');
    const card = this.classList.contains('mg-frame') && i >= 0;
    const band = this.classList.contains('mg-band');
    return DOMRect.fromRect({ x: card ? i * 200 : 0, width: card ? 190 : band ? 990 : 0 });
  });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    return this.classList.contains('mg-frame') ? 186 : 0;
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const countOf = (c: string) => screen.getByTestId('count-' + c).textContent;

describe('Mind Games numbers while coins fly (O220)', () => {
  it('lets a card’s number rise as its coin lands, not before (O220)', () => {
    const step = feed(
      [
        ['anna', 'summer'],
        ['bo', 'summer'],
        ['anna', 'winter'],
      ],
      VISIBLE,
    );
    step(1_500);
    expect(countOf('summer')).toBe('0 players, 30 s ago');
    later(FLIGHT_MS);
    expect(countOf('summer')).toBe('2 players, 30 s ago');
    later(LIFE);
    // Anna's switch: summer lets her go at take-off, winter has her only once her coin has landed.
    step(2_500);
    expect(countOf('summer')).toBe('1 player, 30 s ago');
    expect(countOf('winter')).toBe('0 players, 30 s ago');
    later(FLIGHT_MS - 1);
    expect(countOf('winter')).toBe('0 players, 30 s ago');
    later(1);
    expect(countOf('winter')).toBe('1 player, 30 s ago');
    later(LIFE);
    expect(countOf('winter')).toBe('1 player, 30 s ago');
  });

  it('shows the counts at once with reduced motion, which flies nothing', () => {
    media(['reduce']);
    const step = feed(
      [
        ['anna', 'summer'],
        ['anna', 'winter'],
      ],
      VISIBLE,
    );
    step(1_500);
    expect(countOf('winter')).toBe('1 player, 30 s ago');
  });
});

describe('Mind Games flights in the band', () => {
  it('flies a wave per released step, never cut short by the next, then leaves nothing', () => {
    const step = feed(
      [
        ['anna', 'summer'],
        ['anna', 'winter'],
      ],
      VISIBLE,
    );
    expect(drawn()).toEqual([]);
    step(500);
    expect(drawn()).toEqual([{ to: 'summer', at: '295px', name: 'Anna', gone: 'false' }]);
    expect(cssTimes()).toEqual(['1600ms', '2100ms', '300ms']);
    later(1_000);
    step(1_500);
    expect(drawn()).toHaveLength(2);
    later(LIFE - 1_000);
    expect(drawn()).toEqual([{ to: 'winter', at: '695px', name: 'Anna', gone: 'false' }]);
    later(1_000);
    expect(drawn()).toEqual([]);
    step(1_500);
    expect(drawn()).toEqual([]);
  });

  it('fades a standing coin at once where the next step’s coin lands beside it', () => {
    const step = feed([
      ['anna', 'summer'],
      ['bo', 'summer'],
    ]);
    step(500);
    later(300);
    step(1_500);
    later(FLIGHT_MS - 1);
    expect(drawn().map((f) => f.gone)).toEqual(['false', 'false']);
    later(1);
    expect(drawn().map((f) => f.gone)).toEqual(['true', 'false']);
  });

  it('shortens a wave near the result screen, or shows its coin landed at once', () => {
    const near = feed([['anna', 'summer']], VISIBLE, 1_000);
    near(500);
    expect(cssTimes()).toEqual(['700ms', '1000ms', '300ms']);
    later(1_300);
    expect(drawn()).toEqual([]);
    cleanup();
    const last = feed([['anna', 'summer']], VISIBLE, 250);
    last(500);
    expect(cssTimes()).toEqual(['0ms', '500ms', '300ms']);
    expect(drawn()).toEqual([{ to: 'summer', at: '295px', name: 'Anna', gone: 'false' }]);
  });

  it('flies nothing with reduced motion; the counts change in place', () => {
    media(['reduce']);
    const step = feed([['anna', 'summer']]);
    step(500);
    expect(drawn()).toEqual([]);
    expect(screen.getByTestId('count-summer').textContent).toBe('1 player, 30 s ago');
  });
});
