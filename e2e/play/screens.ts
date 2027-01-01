/**
 * @file   e2e/play/screens.ts
 * @module e2e/play
 * @brief  The screens a played match records for the screen bench (kit K319).
 *
 * Responsibility: `SCREENS` is the kit's `ScreenRecorder` for the played match (`playMatch`'s option
 *                 `screens`): each screen is read from the page through `window.__game`
 *                 (apps/web/src/bench/benchProbe), which holds the screen that is shown now and says
 *                 nothing for the others, and the names the page shows, which the recorder
 *                 replaces by "Player N" before it writes anything. The recordings go into the match's
 *                 folder beside its pictures, `recordings/<screen>@<window>-<hash>.json`; a recording worth
 *                 keeping is copied to apps/web/src/bench/recordings/ (docs/HOW-TO-CHECK.md "The screen bench").
 * Depends on:     @seasonal/kit/testing
 * Used by:        ../play.spec, ../bench.spec
 * Spec:           kit HANDBOOK "The screen bench"
 */
import type { Page } from '@playwright/test';
import type { RecordedScreen, ScreenRecorder } from '@seasonal/kit/testing';

// What the page offers the recorder (apps/web/src/bench/benchProbe.ts, development and preview builds).
declare global {
  interface Window {
    __game?: { read: (screen: string) => unknown; names: () => string[] };
  }
}

// The screens a played match shows that the bench draws (apps/web/src/bench/benchMounts, ./benchProbe): the round's view
// and, of the match page, its waiting page, the result in its three layouts, the pause between two rounds and the summary.
const SCREEN_NAMES = [
  'round',
  'waiting',
  'pause',
  'result-room',
  'result-own',
  'result',
  'match-over',
] as const;

const reader =
  (name: string) =>
  async (page: Page): Promise<RecordedScreen | undefined> =>
    (await page.evaluate((screen) => window.__game?.read(screen), name)) as
      RecordedScreen | undefined;

export const SCREENS: ScreenRecorder = {
  screens: Object.fromEntries(SCREEN_NAMES.map((name) => [name, reader(name)])),
  names: (page) => page.evaluate(() => window.__game?.names() ?? []),
};
