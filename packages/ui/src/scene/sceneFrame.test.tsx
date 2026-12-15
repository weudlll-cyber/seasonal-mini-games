// @vitest-environment jsdom
/**
 * @file   packages/ui/src/scene/sceneFrame.test.tsx
 * @module ui/scene
 * @brief  The guessing games' scene frame: the ranking's order, the pinned own row, the flash,
 *         the standings' first rows.
 *
 * Responsibility: the ranking shows the rows in the order given with their places (the frame sorts
 *                 nothing), the viewer's own row pinned above the list and again at its place,
 *                 both marked for the gold tint, no pinned copy when the own row is the first (O209);
 *                 a spectator has no pinned row. A row whose content
 *                 changed flashes once, the others and the first render not, and the flash ends.
 *                 The standings show the first three and the viewer's own row (K138), nothing
 *                 without standings. Every ranking row and standings line has the player's bust,
 *                 decorative, the same figure for the same player (O212 K2).
 * Depends on:     vitest, @testing-library/react, ./SceneFrame
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1; docs/spec/09-testing-strategy.md §2
 */
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SceneFrame, standingsShown, type SceneStanding } from './SceneFrame.js';

interface Row {
  readonly playerId: string;
  readonly place: number;
  readonly tries: number;
}

const rows: readonly Row[] = [
  { playerId: 'c', place: 1, tries: 4 },
  { playerId: 'a', place: 2, tries: 2 },
  { playerId: 'b', place: 3, tries: 0 },
];

function scene(list: readonly Row[], own: Row | null, standings?: readonly SceneStanding[]) {
  return (
    <SceneFrame
      look="test-look"
      object={<p>object</p>}
      standings={standings}
      viewerKey={own?.playerId ?? null}
      ranking={{
        rows: list,
        own,
        renderRow: (r) => `${r.playerId}:${String(r.tries)}`,
        signature: (r) => String(r.tries),
      }}
    />
  );
}

const listed = (): string[] =>
  within(screen.getByTestId('ranking-rows'))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the ranking', () => {
  it('keeps the order given, holds the own row’s copy for the box’s head and marks the row at its place', () => {
    render(scene(rows, rows[1] ?? null));
    expect(listed()).toEqual(['1c:4', '2a:2', '3b:0']);
    const pinned = screen.getByTestId('ranking-own');
    expect([pinned.textContent, pinned.dataset['own']]).toEqual(['2a:2', 'true']);
    const marked = within(screen.getByTestId('ranking-rows'))
      .getAllByRole('listitem')
      .map((li) => li.dataset['own'] ?? null);
    expect(marked).toEqual([null, 'true', null]);
    expect(screen.getByTestId('scene').className).toBe('smg-scene test-look');
  });

  it('puts the copy in the box’s pinned head, shown by the styles only while the row is out of sight (O229)', () => {
    render(scene(rows, rows[0] ?? null));
    const copy = screen.getByTestId('ranking-own');
    expect(copy.hasAttribute('data-own-pin')).toBe(true);
    expect(copy.parentElement?.getAttribute('data-pin')).toBe('top');
    const first = within(screen.getByTestId('ranking-rows')).getAllByRole('listitem')[0];
    expect([first?.textContent, first?.hasAttribute('data-own-row')]).toEqual(['1c:4', true]);
  });

  it('has no pinned row for a spectator', () => {
    render(scene(rows, null));
    expect(screen.queryByTestId('ranking-own')).toBeNull();
    expect(listed()).toHaveLength(3);
  });

  it('flashes a changed row once, not on the first render nor a moved row', () => {
    vi.useFakeTimers();
    const { rerender } = render(scene(rows, rows[1] ?? null));
    const lit = (): (string | null)[] =>
      within(screen.getByTestId('ranking-rows'))
        .getAllByRole('listitem')
        .map((li) => li.dataset['flash'] ?? null);
    expect(lit()).toEqual([null, null, null]);
    // "a" made a guess and moved to the top; "c" only moved down; "b" made a guess in place.
    const next = [
      { playerId: 'a', place: 1, tries: 3 },
      { playerId: 'c', place: 2, tries: 4 },
      { playerId: 'b', place: 3, tries: 1 },
    ];
    rerender(scene(next, next[2] ?? null));
    expect(lit()).toEqual(['true', null, 'true']);
    expect(screen.getByTestId('ranking-own').dataset['flash']).toBe('true');
    act(() => {
      vi.advanceTimersByTime(1_300);
    });
    expect(lit()).toEqual([null, null, null]);
    expect(screen.getByTestId('ranking-own').dataset['flash']).toBeUndefined();
  });
});

describe('the standings', () => {
  const standings = ['p1', 'p2', 'p3', 'p4', 'p5'].map((playerKey, i) => ({
    playerKey,
    name: playerKey.toUpperCase(),
    rank: i + 1,
    points: 1_000 - i,
  }));

  it('show the first three and the viewer own row', () => {
    expect(standingsShown(standings, 'p5').map((s) => s.playerKey)).toEqual([
      'p1',
      'p2',
      'p3',
      'p5',
    ]);
    expect(standingsShown(standings, 'p2').map((s) => s.playerKey)).toEqual(['p1', 'p2', 'p3']);
    expect(standingsShown(standings, null)).toHaveLength(3);
  });

  it('draw places, names and points, the own row marked, and nothing without standings', () => {
    render(scene(rows, null, standings));
    const shown = within(screen.getByTestId('scene-standings')).getAllByRole('listitem');
    expect(shown.map((li) => li.textContent)).toEqual(['1P11,000', '2P2999', '3P3998']);
    cleanup();
    render(scene(rows, null));
    expect(screen.queryByTestId('scene-standings')).toBeNull();
  });
});

describe('the busts (O212 K2)', () => {
  const srcOf = (li: HTMLElement | undefined) =>
    li?.querySelector<HTMLImageElement>('.smg-bust')?.getAttribute('src') ?? null;

  it("stand before every ranking row and standings line, a player's the same in both", () => {
    const figures = { c: 'x' };
    render(
      <SceneFrame
        look="test-look"
        object={null}
        standings={[{ playerKey: 'c', name: 'C', rank: 1, points: 3, figure: 'x' }]}
        viewerKey={null}
        ranking={{
          rows,
          own: null,
          renderRow: (r) => r.playerId,
          signature: (r) => String(r.tries),
          figures,
        }}
      />,
    );
    const ranked = within(screen.getByTestId('ranking-rows')).getAllByRole('listitem');
    expect(ranked.map((li) => li.querySelectorAll('.smg-bust').length)).toEqual([1, 1, 1]);
    const standing = within(screen.getByTestId('scene-standings')).getAllByRole('listitem')[0];
    // Decorative: the name stands beside it.
    expect(standing?.querySelector('.smg-bust')?.getAttribute('alt')).toBe('');
    expect(srcOf(standing)).toBe(srcOf(ranked[0]));
    expect(srcOf(ranked[0])).not.toBe(srcOf(ranked[1]));
  });
});
