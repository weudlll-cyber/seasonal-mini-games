/**
 * @file   apps/web/src/testing/dom.ts
 * @module web/testing
 * @brief  For the jsdom tests of the web app: let the loads settle, and the browser's matchMedia.
 *
 * Responsibility: `settle(turns)` lets the answers of stubbed `fetch` calls arrive: each turn
 *                 is one turn of the event loop inside `act` (a real `Response` parses its body
 *                 over several of them); `stubMatchMedia()` stands in for the browser's
 *                 `matchMedia` (jsdom has none; the bar's theme toggle asks it for the system
 *                 setting), a query that never matches. A test that stubs globals unstubs them
 *                 itself (`vi.unstubAllGlobals()`).
 * Depends on:     vitest, @testing-library/react
 * Used by:        ../shell/shell.test, ../shell/website.test, ../shell/websiteWay.test,
 *                 ../account/AccountPage.test, ../account/DeleteAccount.test, ../boards/fakes,
 *                 ../boards/leaderboard.test
 * Spec:           docs/spec/09-testing-strategy.md §2
 */
import { act } from '@testing-library/react';
import { vi } from 'vitest';

export async function settle(turns = 4): Promise<void> {
  for (let i = 0; i < turns; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

export function stubMatchMedia(): void {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}
