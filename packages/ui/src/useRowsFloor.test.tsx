// @vitest-environment jsdom
/**
 * @file   packages/ui/src/useRowsFloor.test.tsx
 * @module ui
 * @brief  A list's floor of rows is the same whether the viewer's pinned copy shows or not (O247).
 *
 * Responsibility: a floor that counted the shown copy showed it and hid it in turn (./useOwnPin decides by the floor's
 *                 room). `RoomPanel`'s `--smg-rows-floor` holds the first rows and, where the viewer's own row
 *                 lies below them, that row's height for the copy. Layout is stubbed (jsdom has none).
 * Used by:        vitest
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RoomPanel } from './RoomPanel.js';

// A rectangle from its top and height.
const rect = (top: number, height: number): DOMRect =>
  ({ top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top }) as DOMRect;

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  Object.defineProperty(document, 'fonts', {
    // A font set is an event target: the kit listens for `loadingdone` (v0.64.0).
    value: Object.assign(new EventTarget(), { ready: Promise.resolve() }),
    configurable: true,
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// A head to 20, the copy under it where it shows, one row of 20 under both, the viewer's row (40) at `ownTop`.
function floor(copy: number, ownTop: number | null): string {
  const proto = Element.prototype;
  vi.spyOn(proto, 'getClientRects').mockReturnValue([rect(0, 1)] as unknown as DOMRectList);
  vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.matches('[data-own-pin]')) return rect(20, copy);
    if (this.matches('[data-own-row]') && ownTop !== null) return rect(ownTop + copy, 40);
    if (this.matches('li')) return rect(20 + copy, 20);
    return rect(0, 0);
  });
  render(
    <RoomPanel label="Standings" floor={1} data-testid="panel">
      <div data-pin="top">
        <span data-own-pin="" />
      </div>
      <ul>
        <li>first</li>
        {ownTop === null ? null : <li data-own-row="">you</li>}
      </ul>
    </RoomPanel>,
  );
  return screen.getByTestId('panel').style.getPropertyValue('--smg-rows-floor');
}

describe("a floor with the viewer's pinned row", () => {
  it("holds the first row and the own row's height, the copy shown or not", () => {
    expect(floor(0, 100)).toBe('80px');
    cleanup();
    vi.restoreAllMocks();
    expect(floor(40, 100)).toBe('80px');
  });

  it('holds the rows alone where the viewer has none', () => {
    expect(floor(0, null)).toBe('40px');
  });
});
