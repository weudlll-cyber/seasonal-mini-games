// @vitest-environment jsdom
/**
 * @file   packages/ui/src/scene/podium.test.tsx
 * @module ui/scene
 * @brief  The result's podium: only the placed players, up to three, the first in the middle.
 *
 * Responsibility: one placed player is one figure on one step (no empty steps); three stand second,
 *                 first, third from the left, each laughing, the viewer's crowned, the place in
 *                 words; a fourth is left out (O213 M4).
 * Depends on:     vitest, @testing-library/react, ./Podium
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/09-testing-strategy.md §2
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Podium, type PodiumPlace } from './Podium.js';

afterEach(() => {
  cleanup();
});

const place = (key: string, n: number, own = false): PodiumPlace => ({
  key,
  name: key,
  figure: undefined,
  place: n,
  own,
});

const stood = () =>
  [...screen.getByTestId('podium').querySelectorAll('li')].map((li) => ({
    name: li.querySelector('.smg-podium-name')?.textContent,
    step: li.getAttribute('data-step'),
    no: li.querySelector('.smg-podium-no')?.textContent,
  }));

describe('the podium (O213 M4)', () => {
  it('stands one placed player alone, with no empty steps', () => {
    render(<Podium places={[place('Anna', 1)]} />);
    expect(stood()).toEqual([{ name: 'Anna', step: '1', no: '1' }]);
  });

  it('stands three as second, first, third, laughing, the viewer crowned; a fourth not', () => {
    render(
      <Podium
        places={[place('Anna', 1), place('Ben', 2, true), place('Cleo', 2), place('Dan', 4)]}
      />,
    );
    expect(stood()).toEqual([
      { name: 'Ben', step: '2', no: '2' },
      { name: 'Anna', step: '1', no: '1' },
      { name: 'Cleo', step: '3', no: '2' },
    ]);
    const figs = [...screen.getByTestId('podium').querySelectorAll('.smg-fig')];
    expect(figs.map((f) => f.getAttribute('data-cheer'))).toEqual(['true', 'true', 'true']);
    expect(figs.map((f) => f.getAttribute('data-own'))).toEqual(['true', 'false', 'false']);
  });
});
