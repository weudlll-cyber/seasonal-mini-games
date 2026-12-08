// @vitest-environment jsdom
/**
 * @file   packages/ui/src/scene/figureGroups.test.tsx
 * @module ui/scene
 * @brief  Players as figures in groups: the groups and members as given, the walk to a new group.
 *
 * Responsibility: the groups stand in the order given, each with its title, count and members, each
 *                 member a figure (the viewer's crowned) over its label; a member whose group changes
 *                 between two renders walks over (one animation of a transform, ending at none); one
 *                 who stays, or a new one, does not; under reduced motion nobody walks (O213 M3).
 * Depends on:     vitest, @testing-library/react, ./FigureGroups
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/09-testing-strategy.md §2
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FigureGroups, type FigureGroup } from './FigureGroups.js';

const member = (key: string, own = false) => ({
  key,
  figure: undefined,
  own,
  color: null,
  label: <span className="label">{key}</span>,
});

const groups = (spring: readonly string[], none: readonly string[]): FigureGroup[] => [
  { key: 'spring', title: 'Spring', members: spring.map((k) => member(k, k === 'me')) },
  { key: 'none', title: 'No team yet', members: none.map((k) => member(k, k === 'me')) },
];

let walks: Keyframe[][] = [];
let reduce = false;

beforeEach(() => {
  walks = [];
  reduce = false;
  Element.prototype.animate = vi.fn(function (frames: Keyframe[]) {
    walks.push(frames);
    return {} as Animation;
  });
  window.matchMedia = vi.fn(() => ({ matches: reduce })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
});

describe('figure groups (O213 M3)', () => {
  it('show the groups in order with title, count and figures over their labels', () => {
    render(<FigureGroups groups={groups(['me', 'b'], ['c'])} testId="g" />);
    const shown = [...screen.getByTestId('g').querySelectorAll<HTMLElement>('[data-group-key]')];
    expect(shown.map((g) => g.querySelector('h4')?.textContent)).toEqual([
      'Spring 2',
      'No team yet 1',
    ]);
    const items = [...screen.getByTestId('g').querySelectorAll('li')];
    expect(items.map((li) => li.querySelector('.label')?.textContent)).toEqual(['me', 'b', 'c']);
    expect(items.map((li) => li.querySelector('.smg-fig')?.getAttribute('data-own'))).toEqual([
      'true',
      'false',
      'false',
    ]);
  });

  it('walk a member who changes group, and nobody else', () => {
    const { rerender } = render(<FigureGroups groups={groups(['b'], ['me', 'c'])} />);
    expect(walks).toHaveLength(0);
    rerender(<FigureGroups groups={groups(['b', 'me'], ['c', 'd'])} />);
    expect(walks).toHaveLength(1);
    expect(walks[0]?.at(-1)).toEqual({ transform: 'none' });
  });

  it('let nobody walk under reduced motion', () => {
    reduce = true;
    const { rerender } = render(<FigureGroups groups={groups([], ['me'])} />);
    rerender(<FigureGroups groups={groups(['me'], [])} />);
    expect(walks).toHaveLength(0);
  });
});
