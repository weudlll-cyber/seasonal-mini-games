// @vitest-environment jsdom
/**
 * @file   games/guess-the-number/web/fallen.test.tsx
 * @module games/guess-the-number/web
 * @brief  The fallen numbers in the panel of a Leaf Fall round (O58) and Leaf Fall's list row.
 *
 * Responsibility: the panel lists every fallen number ascending, plain (no strike-through) with
 *                 thousands separators, and names the count, only in an autumn round with its
 *                 special on, without a button to open; every number stays in the list, which
 *                 scrolls in the kit's box; "None yet." before the first fall; the phone's line names the count and the
 *                 newest three, newest first; the Leaf Fall row is the special's (`special`).
 * Depends on:     vitest, @testing-library/react, ./fixtures, ./InfoLine, ./PlayerPanel, ./SpectatorPanel,
 *                 ./text
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/03-seasonal-specials.md §2.3
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { bare, bareWho } from './fixtures.js';
import { InfoLine } from './InfoLine.js';
import { PlayerPanel } from './PlayerPanel.js';
import { SpectatorPanel } from './SpectatorPanel.js';
import { gtnText } from './text.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// The platform's per-player props: no cooldown running, no names or colours needed here.
const base = { act: vi.fn(), canAct: false, frostDelayMs: null, now: () => 0, ...bareWho };
const fallen = { ...bare, removed: [7, 1_500, 250_000], newest: [250_000, 7, 1_500] };

describe('the fallen numbers in the panel (O58)', () => {
  it('lists every fallen number ascending and plain, in a Leaf Fall round only', () => {
    render(<PlayerPanel {...base} view={fallen} season="autumn" specialOn />);
    expect(screen.getByTestId('fallen').textContent).toBe('Fallen numbers (3)');
    const list = screen.getByTestId('fallen-list');
    expect(Array.from(list.querySelectorAll('.gtn-fallen-chip'), (c) => c.textContent)).toEqual([
      '7',
      '1,500',
      '250,000',
    ]);
    cleanup();
    render(<PlayerPanel {...base} view={fallen} season="autumn" specialOn={false} />);
    expect(screen.queryByTestId('fallen-panel')).toBeNull();
    cleanup();
    render(<SpectatorPanel view={fallen} names={{}} colors={{}} season="spring" specialOn />);
    expect(screen.queryByTestId('fallen-panel')).toBeNull();
  });

  it('keeps every number in the list, which scrolls in the kit’s box, with nothing to open', () => {
    const removed = Array.from({ length: 20 }, (_, i) => (i + 1) * 10);
    render(
      <SpectatorPanel
        view={{ ...bare, removed }}
        names={{}}
        colors={{}}
        season="autumn"
        specialOn
      />,
    );
    const list = screen.getByTestId('fallen-list');
    expect(list.classList.contains('sk-scroll-box')).toBe(true);
    expect(list.querySelectorAll('.gtn-fallen-chip')).toHaveLength(20);
    expect(within(screen.getByTestId('fallen-panel')).queryByRole('button')).toBeNull();
  });

  it('says so while nothing has fallen', () => {
    render(<PlayerPanel {...base} view={{ ...bare, removed: [] }} season="autumn" specialOn />);
    expect(screen.getByTestId('fallen-panel').textContent).toContain('None yet.');
  });
});

describe("the fallen numbers on the phone's line (O58)", () => {
  it('names the count and the newest three, newest first', () => {
    render(<InfoLine view={fallen} names={{}} colors={{}} season="autumn" specialOn />);
    expect(screen.getByTestId('gtn-line-fallen').textContent).toBe('Fallen 3: 1,500, 7, 250,000');
    cleanup();
    render(
      <InfoLine
        view={{ ...bare, removed: [], newest: [] }}
        {...bareWho}
        season="autumn"
        specialOn
      />,
    );
    expect(screen.getByTestId('gtn-line-fallen').textContent).toBe('Fallen 0');
  });
});

describe("Leaf Fall's list row", () => {
  it('names the fallen numbers in a row marked as the special’s', () => {
    expect(gtnText.event({ type: 'NumbersRemoved', index: 1, numbers: [3, 1_200] }, {})).toEqual({
      text: 'Leaf Fall: 3 and 1,200 fell.',
      playerId: null,
      special: true,
    });
  });
});
