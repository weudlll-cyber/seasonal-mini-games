// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/useOneRow.test.tsx
 * @module web/round
 * @brief  A list box whose view holds no whole row is marked as having no room.
 *
 * Responsibility: the mark follows the first row's height against the box's view (jsdom lays
 *                 nothing out, so both heights are stated), and goes again once a row fits.
 * Depends on:     vitest, @testing-library/react, ./useOneRow
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useOneRow } from './useOneRow.js';

let resized: () => void = () => undefined;
class Observer {
  constructor(run: () => void) {
    resized = run;
  }
  observe(): void {}
  disconnect(): void {}
}

function List(): ReactElement {
  const room = useOneRow();
  return (
    <div ref={room} data-testid="room">
      <div>
        <ol>
          <li>one</li>
        </ol>
      </div>
    </div>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a list box with room for no row', () => {
  it('is marked until a row fits', () => {
    vi.stubGlobal('ResizeObserver', Observer);
    const view = render(<List />);
    const room = view.getByTestId('room');
    const box = room.firstElementChild as HTMLElement;
    const row = box.querySelector('li') as HTMLElement;
    Object.defineProperty(row, 'offsetHeight', { configurable: true, value: 40 });
    Object.defineProperty(box, 'clientHeight', { configurable: true, value: 20 });
    resized();
    expect(room.dataset['room']).toBe('none');
    Object.defineProperty(box, 'clientHeight', { configurable: true, value: 40 });
    resized();
    expect(room.dataset['room']).toBeUndefined();
  });
});
