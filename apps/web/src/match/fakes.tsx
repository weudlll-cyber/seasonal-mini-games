/**
 * @file   apps/web/src/match/fakes.tsx
 * @module web/match
 * @brief  The host console's tests' fakes: the match it is opened on, and the console rendered.
 *
 * Responsibility: `hostMatch` is the details of a team match the viewer hosts, with no round
 *                 and Guess The Number's settings as the next round's defaults;
 *                 `renderHostConsole` renders the host console on it (no round, closed on
 *                 nothing) and lets the season feed answer. A test mocks `../shell/http.js`
 *                 itself: what its calls answer is what that test is about.
 * Depends on:     @testing-library/react, @smg/game-sdk, @smg-game/registry/web, ./HostMenu
 * Used by:        ./heatwave.test, ./inactivityForms.test
 * Spec:           docs/spec/09-testing-strategy.md §2
 */
import { GAME_SCREENS } from '@smg-game/registry/web';
import { PLATFORM_ROUND_SETTINGS, type SettingValue } from '@smg/game-sdk';
import { act, render } from '@testing-library/react';

import { HostConsole } from './HostMenu.js';

const defs = [...PLATFORM_ROUND_SETTINGS, ...(GAME_SCREENS['guess-the-number']?.settings ?? [])];

export const hostMatch = {
  code: 'ABC123',
  teamMatch: true,
  youHost: true,
  round: null,
  nextRoundDefaults: {
    id: 'game',
    version: 1,
    updatedAt: null,
    defs,
    overrides: {},
    values: {},
    editable: [],
  },
} as never;

// The console with `last` as the last round's settings; `setLast` is what it calls to keep them.
export async function renderHostConsole(
  last: Record<string, SettingValue> | null,
  setLast: (values: Record<string, SettingValue>) => void = () => undefined,
): Promise<void> {
  render(
    <HostConsole
      match={hostMatch}
      roundStatus={null}
      reload={() => undefined}
      last={last}
      setLast={setLast}
      close={() => undefined}
    />,
  );
  // The season feed answers: no In Season, so Spring by hand.
  await act(async () => {
    await Promise.resolve();
  });
}
