// @vitest-environment jsdom
/**
 * @file   apps/web/src/round/panelHead.test.tsx
 * @module web/round
 * @brief  A heading that a part inside a result panel gives stays above the panel's scrolling body.
 *
 * Responsibility: `PanelHead` (@smg/ui) puts its children into the panel's head slot, outside the body that scrolls,
 *                 so "Placings" with "All placings (N)" and "Closest to winning" with "All guesses (N)" do not
 *                 scroll away with their rows; outside a panel it renders in place; a panel with no such heading
 *                 hides its empty slot's room (the `:empty` rule in ../../../../packages/ui/src/roomPanel.css).
 * Depends on:     vitest, @testing-library/react, @smg/ui
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { PanelHead, RoomPanel } from '@smg/ui';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(() => {
  cleanup();
});

describe('PanelHead', () => {
  it('stands in the panel’s head slot, not in its scrolling body', () => {
    render(
      <RoomPanel as="section" label="Placings">
        <PanelHead>
          <h2>Placings</h2>
        </PanelHead>
        <p>the rows</p>
      </RoomPanel>,
    );
    const slot = document.querySelector('.room-panel-head');
    expect(slot?.contains(screen.getByRole('heading', { name: 'Placings' }))).toBe(true);
    expect(slot?.contains(screen.getByText('the rows'))).toBe(false);
  });

  it('renders in place outside a panel', () => {
    render(
      <div data-testid="plain">
        <PanelHead>
          <h2>Alone</h2>
        </PanelHead>
      </div>,
    );
    expect(screen.getByTestId('plain').contains(screen.getByRole('heading'))).toBe(true);
  });

  it('leaves the slot empty where no part gives a heading', () => {
    render(
      <RoomPanel as="section" label="Plain">
        <p>the rows</p>
      </RoomPanel>,
    );
    expect(document.querySelector('.room-panel-head')?.childElementCount).toBe(0);
  });
});
