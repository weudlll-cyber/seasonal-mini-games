/**
 * @file   games/mind-games/web/shownCounts.ts
 * @module games/mind-games/web
 * @brief  The numbers on the cards while coins are in the air: each lands before its number rises.
 *
 * Responsibility: 02e §11.1 "the flights and the numbers tell one story": the view's counts are the
 *                 numbers after a released step, and a coin needs FLIGHT_MS to land, so a card whose
 *                 number rose showed it before the coin arrived, and a newer step could lower it again
 *                 while the older coin was still landing. The number a card shows is therefore the
 *                 view's count less the players in flights not yet landed on it: a card gives up its
 *                 departures as its coins take off and gets its arrivals as they land, so for every
 *                 step the number after it equals the number before, plus the players landed, minus
 *                 the players departed. It draws the difference the view already holds and counts
 *                 nothing of its own (the server decides, CLAUDE.md); with no coin in the air, and
 *                 with reduced motion (no flights), it is the view's counts as they are. Pure.
 * Depends on:     @smg-game/mind-games (SpectatorView), ./flights (Flight)
 * Used by:        ./ChoiceButtons, ./flightRule.test, ./shownCounts.test
 * Spec:           docs/spec/02e-game-mind-games.md §11.1; docs/DECISIONS.md O220
 */
import type { SpectatorView } from '@smg-game/mind-games';

import type { Flight } from './flights.js';

type Counts = SpectatorView['counts'];

// The counts to show: `counts` less every player whose flight, in a wave still in the air, has not
// landed on its card; never below 0 (a newer step may already have taken players off a card an older
// coin has not reached).
export function shownCounts(counts: Counts, airborne: readonly (readonly Flight[])[]): Counts {
  const shown = { ...counts };
  for (const wave of airborne) for (const f of wave) shown[f.to] -= f.count;
  return {
    spring: Math.max(0, shown.spring),
    summer: Math.max(0, shown.summer),
    autumn: Math.max(0, shown.autumn),
    winter: Math.max(0, shown.winter),
    all: Math.max(0, shown.all),
  };
}
