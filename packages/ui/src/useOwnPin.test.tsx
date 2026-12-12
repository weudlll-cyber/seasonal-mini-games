// @vitest-environment jsdom
/**
 * @file   packages/ui/src/useOwnPin.test.tsx
 * @module ui
 * @brief  The viewer's pinned row shows only while their own row is out of a box's sight (round 20).
 *
 * Responsibility: `RoomPanel`'s `data-own-seen`: "true" while the row marked `data-own-row` lies whole between the head
 *                 (`data-pin="top"`) and the box's foot, "false" below the foot or above the head, none where the box
 *                 holds no such row. Layout is stubbed (jsdom has none): the boxes' rectangles are given.
 * Used by:        vitest
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RoomPanel } from './RoomPanel.js';

// A rectangle from its top and bottom.
const rect = (top: number, bottom: number): DOMRect =>
  ({ top, bottom, height: bottom - top, left: 0, right: 0, width: 0, x: 0, y: top }) as DOMRect;

beforeEach(() => {
  // A frame at once, so the pass has run when `render` returns.
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback): number => {
    f(0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// A box 0 to 100 tall with a head to 20 and the viewer's row at the given place; the copy has no height.
function box(row: DOMRect | null): HTMLElement {
  const proto = Element.prototype;
  vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.matches('.room-panel-body')) return rect(0, 100);
    if (this.matches('[data-pin="top"]')) return rect(0, 20);
    if (this.matches('[data-own-row]') && row !== null) return row;
    return rect(0, 0);
  });
  render(
    <RoomPanel label="Standings" bodyClassName="x" data-testid="panel">
      <div data-testid="body">
        <div data-pin="top">
          <span data-own-pin="" />
        </div>
        {row === null ? null : <div data-own-row="" />}
      </div>
    </RoomPanel>,
  );
  return screen.getByTestId('panel').querySelector('.room-panel-body') as HTMLElement;
}

describe('data-own-seen', () => {
  it('is "true" while the row lies whole in the rows\' area', () => {
    expect(box(rect(30, 60)).dataset.ownSeen).toBe('true');
  });

  it('is "false" for a row below the foot, cut by it, or above the head', () => {
    expect(box(rect(120, 150)).dataset.ownSeen).toBe('false');
    cleanup();
    expect(box(rect(80, 110)).dataset.ownSeen).toBe('false');
    cleanup();
    expect(box(rect(2, 18)).dataset.ownSeen).toBe('false');
  });

  it('is not set where the box holds no viewer row', () => {
    expect(box(null).dataset.ownSeen).toBeUndefined();
  });
});
