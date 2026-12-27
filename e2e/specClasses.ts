/**
 * @file   e2e/specClasses.ts
 * @module e2e
 * @brief  The specs that do not run like the rest, each with its reason.
 *
 * Responsibility: one table of the specs that leave the plain run in the three browsers: those
 *                 whose checks depend on timers or that change shared settings (`timing`: they
 *                 run afterwards, one test at a time, one browser after the other), those that
 *                 prove the server or the layout and not the browser (`chromium`), and those
 *                 that are a run of their own (`own`: ./play.config, `pnpm play`;
 *                 ./review.config, `pnpm review:pictures`; the layout sweep, only with
 *                 SMG_SWEEP=1, off everywhere but in .github/workflows/sweep.yml, DECISIONS
 *                 O170). A spec in none of them runs in all three browsers at once. The lists the
 *                 config and ./ciJourneys.check use are read off the table.
 * Depends on:     (none)
 * Used by:        ./playwright.config, ./ciJourneys.check
 * Spec:           docs/spec/09-testing-strategy.md §1.1, §4
 */
type SpecClass = 'timing' | 'chromium' | 'own';

interface SpecEntry {
  readonly spec: string;
  readonly kind: SpecClass;
  readonly why: string;
}

const SWEEP = 'sweep.spec.ts';

const TABLE: readonly SpecEntry[] = [
  { spec: 'rounds.spec.ts', kind: 'timing', why: 'countdown, cooldown, Frost' },
  { spec: 'specials.spec.ts', kind: 'timing', why: 'specials on the clock' },
  { spec: 'seasons.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'leafFall.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'safecracker.spec.ts', kind: 'timing', why: 'journeys 20-22: specials, cooldown' },
  { spec: 'bombDefusal.spec.ts', kind: 'timing', why: 'journeys 20-22: specials, cooldown' },
  { spec: 'target.spec.ts', kind: 'timing', why: 'journeys 20-22: specials, cooldown' },
  { spec: 'inactivity.spec.ts', kind: 'timing', why: 'journey 37: countdown seconds, limit (O71)' },
  { spec: 'focus.spec.ts', kind: 'timing', why: 'journeys 24-27: a guess after a cooldown' },
  { spec: 'players.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'access.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'range.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'lobby.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'boards.spec.ts', kind: 'timing', why: 'timers' },
  { spec: 'chat.spec.ts', kind: 'timing', why: 'changes platform-wide chat settings' },
  { spec: 'admin.spec.ts', kind: 'timing', why: 'changes and rolls back settings, aborts a round' },
  { spec: 'embed.spec.ts', kind: 'timing', why: 'journeys 8, 29: embed allowlist, providers' },
  { spec: 'accountDeletion.spec.ts', kind: 'timing', why: 'embed allowlist, providers' },
  { spec: 'integration.spec.ts', kind: 'timing', why: 'journeys 30-32: provider, origin, webhook' },
  { spec: 'mindGames.spec.ts', kind: 'timing', why: 'journeys 38-41: phases, feed delay, series' },
  { spec: 'mindGamesSeries.spec.ts', kind: 'timing', why: 'journeys 38-41' },
  { spec: 'mindGamesPrePicks.spec.ts', kind: 'timing', why: 'journeys 38-41' },
  { spec: 'mindGamesDelay.spec.ts', kind: 'timing', why: 'journeys 38-41' },
  { spec: 'mindGamesPhone.spec.ts', kind: 'timing', why: 'journey 43: content above chat bar' },
  { spec: 'mindGamesFlights.spec.ts', kind: 'timing', why: 'journey 44: flights, wave by wave' },
  { spec: 'mindGamesCards.spec.ts', kind: 'timing', why: 'journey 45: a click on a card chooses' },
  { spec: 'mindGamesLastMove.spec.ts', kind: 'timing', why: 'journey 46: the last switch stands' },
  { spec: 'website.spec.ts', kind: 'chromium', why: 'journey 36: own server and nginx (T241)' },
  { spec: SWEEP, kind: 'chromium', why: 'journey 47: the layout alone (T444)' },
  { spec: 'fit.spec.ts', kind: 'chromium', why: 'journey 48: the layout alone (T451)' },
  { spec: 'play.spec.ts', kind: 'own', why: 'the played match: ./play.config' },
  { spec: 'review.spec.ts', kind: 'own', why: 'review pictures: ./review.config' },
];

const named = (kind: SpecClass): string[] =>
  TABLE.filter((e) => e.kind === kind).map((e) => e.spec);

export const TIMING = named('timing');
export const CHROMIUM_ONLY = named('chromium');
// Left out of the browser run: the runs of their own, and the sweep unless it is asked for
// (it takes longer than every other journey together).
export const LEFT_OUT = [...named('own'), ...(process.env['SMG_SWEEP'] === '1' ? [] : [SWEEP])];
