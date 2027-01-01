/**
 * @file   e2e/play/screens.ts
 * @module e2e/play
 * @brief  The screens a played match records for the screen bench (kit K319).
 *
 * Responsibility: `SCREENS` is the kit's `ScreenRecorder` for the played match (`playMatch`'s option
 *                 `screens`): the game's round screen is read from the page through `window.__game`
 *                 (apps/web/src/bench/benchProbe), and the names the page shows, which the recorder
 *                 replaces by "Player N" before it writes anything. The recordings go into the match's
 *                 folder beside its pictures, `recordings/round@<window>-<hash>.json`; a recording worth
 *                 keeping is copied to apps/web/src/bench/recordings/ (docs/HOW-TO-CHECK.md "The screen bench").
 * Depends on:     @seasonal/kit/testing
 * Used by:        ../play.spec
 * Spec:           kit HANDBOOK "The screen bench"
 */
import type { RecordedScreen, ScreenRecorder } from '@seasonal/kit/testing';

// What the page offers the recorder (apps/web/src/bench/benchProbe.ts, development and preview builds).
declare global {
  interface Window {
    __game?: { read: (screen: string) => unknown; names: () => string[] };
  }
}

export const SCREENS: ScreenRecorder = {
  screens: {
    round: async (page) =>
      (await page.evaluate(() => window.__game?.read('round'))) as RecordedScreen | undefined,
  },
  names: (page) => page.evaluate(() => window.__game?.names() ?? []),
};
