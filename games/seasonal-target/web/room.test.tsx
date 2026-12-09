// @vitest-environment jsdom
/**
 * @file   games/seasonal-target/web/room.test.tsx
 * @module games/seasonal-target/web
 * @brief  The target room (O208): the ranking's rows, and the dart.
 *
 * Responsibility: the ranking keeps the server's order and pins the viewer's row; a row shows
 *                 the player's tag and name, the hottest heat as a swatch and in words ("Warm",
 *                 "Found": never colour alone; no tile, O213 M5), the tries and a find's place; a
 *                 hidden heat shows the name and the tries only; the signature changes with the
 *                 tries, the best guess and the find, not the place. The viewer's new guess
 *                 flies in as a dart, only where the screen allows motion: under `prefers-reduced-motion` (and without the media API)
 *                 nothing is drawn, and the first render never reacts.
 * Depends on:     vitest, @testing-library/react, ./BoardFx, ./fixtures, ./PlayerPanel, ./RankLine
 * Spec:           docs/spec/02d-game-seasonal-target.md §11.1; docs/spec/02-game-guess-the-number.md §12.1;
 *                 docs/spec/09-testing-strategy.md §2
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BoardFx } from './BoardFx.js';
import { ne, own, plainScreen, playerView, props } from './fixtures.js';
import { PlayerPanel } from './PlayerPanel.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';

// The room draws the 400 tiles of a 20 × 20 grid (as ./panels.test).
vi.setConfig({ testTimeout: 20_000 });

afterEach(() => {
  cleanup();
  plainScreen();
});

const mark = { tag: 'b', color: 'red', shape: 'dot' } as const;

const best = { receiveSeq: 7, heat: 'warm' } as const;
const row: RankRow = { playerId: 'b', place: 1, tries: 3, solvedPlace: null, best };

const shown = (r: RankRow, closeness = false) => {
  render(
    <p data-testid="row">
      <RankLine row={r} name="Anna" mark={mark} closeness={closeness} />
    </p>,
  );
  return screen.getByTestId('row');
};

describe('a ranking row', () => {
  it("names the hottest heat by its colour and in words, in its mode's steps", () => {
    const el = shown(row);
    expect(el.textContent).toBe('bAnnaWarm3 tries');
    expect(el.querySelector('.st-swatch')?.getAttribute('data-step')).toBe('3');
    cleanup();
    expect(shown(row, true).querySelector('.st-swatch')?.getAttribute('data-step')).toBe('k4');
  });

  it('says "Found" with the find and its place', () => {
    const el = shown({ ...row, solvedPlace: 1, best: { ...best, heat: 'correct' } });
    expect(el.textContent).toBe('bAnnaFound3 trieshit the target · place 1');
    expect(el.querySelector('.st-swatch')?.getAttribute('data-step')).toBe('correct');
  });

  it('shows the name and the tries only where the heat is hidden', () => {
    expect(shown({ ...row, best: null, tries: 1 }).textContent).toBe('bAnna1 try');
  });

  it('changes its signature with the tries, the best heat and the find, not the place', () => {
    const base = rankSignature(row);
    expect(rankSignature({ ...row, place: 4 })).toBe(base);
    expect(rankSignature({ ...row, tries: 4 })).not.toBe(base);
    expect(rankSignature({ ...row, best: { ...best, heat: 'hot' } })).not.toBe(base);
    expect(rankSignature({ ...row, solvedPlace: 1 })).not.toBe(base);
  });
});

describe("the room's ranking", () => {
  it("keeps the server's order and pins the viewer's row", () => {
    const own = { ...row, playerId: 'a', place: 2, best: null, tries: 1 };
    const view = playerView({ ranking: { rows: [row, own], own } });
    render(<PlayerPanel {...props(view)} viewerKey="a" />);
    const items = within(screen.getByTestId('ranking-rows'))
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(items).toEqual(['1bAnnaWarm3 tries', '2youWalter1 try']);
    expect(screen.getByTestId('ranking-own').textContent).toBe('2youWalter1 try');
  });
});

// A screen that asks for motion (`no-preference`) or for reduced motion.
function motion(on: boolean): void {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('no-preference') ? on : !on,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }) as unknown as MediaQueryList;
}

// The board's layer, then a new own guess.
function guessed(): void {
  const map = { width: 20, height: 20 };
  const first = [own(1, 2, 2, ne)];
  const { rerender } = render(<BoardFx map={map} own={first} />);
  // The first render never reacts: what stood before the view opened is no news.
  expect(screen.queryByTestId('st-dart')).toBeNull();
  rerender(<BoardFx map={map} own={[...first, own(3, 4, 5, null)]} />);
}

describe('the dart', () => {
  it('flies to the new own tile where the screen allows motion', () => {
    motion(true);
    guessed();
    const dart = screen.getByTestId('st-dart');
    expect([dart.style.getPropertyValue('--st-x'), dart.style.getPropertyValue('--st-y')]).toEqual([
      '3',
      '4',
    ]);
    expect(screen.getAllByTestId('st-dart')).toHaveLength(1);
  });

  it('draws nothing under reduced motion, nor without the media API', () => {
    motion(false);
    guessed();
    expect(screen.queryByTestId('st-dart')).toBeNull();
    cleanup();
    plainScreen();
    guessed();
    expect(screen.queryByTestId('st-dart')).toBeNull();
  });
});
