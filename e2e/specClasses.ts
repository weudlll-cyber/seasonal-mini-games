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
 *                 O170). A spec in none of them runs in all three browsers at once. A timing spec
 *                 also names its CI runner (`group`): the config reads the specs of the runner
 *                 named by SMG_TIMING_GROUP (`timingOf`), so CI's matrix holds group names only.
 *                 The lists the config uses are read off the table.
 * Depends on:     (none)
 * Used by:        ./playwright.config
 * Spec:           docs/spec/09-testing-strategy.md §1.1, §4
 */
type SpecClass = 'timing' | 'chromium' | 'own';

// The runner a timing spec has in CI (.github/workflows/ci.yml, job `e2e-timing`, whose matrix
// names these five; a sixth group needs its matrix entry). The two big groups are split in halves of about the same minutes (the sheet
// of 2026-12-02, part 3: timing 11.8 minutes of tests, Mind Games 11.9; here about 6 each).
type TimingGroup = 'timing-a' | 'timing-b' | 'settings' | 'mind-games-a' | 'mind-games-b';

type SpecEntry = { readonly spec: string; readonly why: string } & (
  { readonly kind: 'timing'; readonly group: TimingGroup } | { readonly kind: 'chromium' | 'own' }
);

const SWEEP = 'sweep.spec.ts';

const TABLE: readonly SpecEntry[] = [
  { spec: 'rounds.spec.ts', kind: 'timing', group: 'timing-a', why: 'countdown, cooldown, Frost' },
  { spec: 'specials.spec.ts', kind: 'timing', group: 'timing-b', why: 'specials on the clock' },
  { spec: 'seasons.spec.ts', kind: 'timing', group: 'timing-a', why: 'timers' },
  { spec: 'leafFall.spec.ts', kind: 'timing', group: 'timing-b', why: 'timers' },
  {
    spec: 'safecracker.spec.ts',
    kind: 'timing',
    group: 'timing-b',
    why: 'journeys 20-22: specials, cooldown',
  },
  {
    spec: 'bombDefusal.spec.ts',
    kind: 'timing',
    group: 'timing-b',
    why: 'journeys 20-22: specials, cooldown',
  },
  {
    spec: 'target.spec.ts',
    kind: 'timing',
    group: 'timing-b',
    why: 'journeys 20-22: specials, cooldown',
  },
  {
    spec: 'inactivity.spec.ts',
    kind: 'timing',
    group: 'timing-b',
    why: 'journey 37: countdown seconds, limit (O71)',
  },
  {
    spec: 'focus.spec.ts',
    kind: 'timing',
    group: 'timing-b',
    why: 'journeys 24-27: a guess after a cooldown',
  },
  { spec: 'players.spec.ts', kind: 'timing', group: 'timing-b', why: 'timers' },
  { spec: 'access.spec.ts', kind: 'timing', group: 'timing-b', why: 'timers' },
  { spec: 'range.spec.ts', kind: 'timing', group: 'timing-a', why: 'timers' },
  { spec: 'lobby.spec.ts', kind: 'timing', group: 'timing-a', why: 'timers' },
  { spec: 'boards.spec.ts', kind: 'timing', group: 'timing-a', why: 'timers' },
  {
    spec: 'chat.spec.ts',
    kind: 'timing',
    group: 'settings',
    why: 'changes platform-wide chat settings',
  },
  {
    spec: 'admin.spec.ts',
    kind: 'timing',
    group: 'settings',
    why: 'changes and rolls back settings, aborts a round',
  },
  {
    spec: 'embed.spec.ts',
    kind: 'timing',
    group: 'settings',
    why: 'journeys 8, 29: embed allowlist, providers',
  },
  {
    spec: 'accountDeletion.spec.ts',
    kind: 'timing',
    group: 'settings',
    why: 'embed allowlist, providers',
  },
  {
    spec: 'integration.spec.ts',
    kind: 'timing',
    group: 'settings',
    why: 'journeys 30-32: provider, origin, webhook',
  },
  {
    spec: 'mindGames.spec.ts',
    kind: 'timing',
    group: 'mind-games-b',
    why: 'journeys 38-41: phases, feed delay, series',
  },
  { spec: 'mindGamesSeries.spec.ts', kind: 'timing', group: 'mind-games-a', why: 'journeys 38-41' },
  {
    spec: 'mindGamesPrePicks.spec.ts',
    kind: 'timing',
    group: 'mind-games-a',
    why: 'journeys 38-41',
  },
  { spec: 'mindGamesDelay.spec.ts', kind: 'timing', group: 'mind-games-b', why: 'journeys 38-41' },
  {
    spec: 'mindGamesPhone.spec.ts',
    kind: 'timing',
    group: 'mind-games-a',
    why: 'journey 43: content above chat bar',
  },
  {
    spec: 'mindGamesFlights.spec.ts',
    kind: 'timing',
    group: 'mind-games-b',
    why: 'journey 44: flights, wave by wave',
  },
  {
    spec: 'mindGamesCards.spec.ts',
    kind: 'timing',
    group: 'mind-games-b',
    why: 'journey 45: a click on a card chooses',
  },
  {
    spec: 'mindGamesLastMove.spec.ts',
    kind: 'timing',
    group: 'mind-games-a',
    why: 'journey 46: the last switch stands',
  },
  { spec: 'website.spec.ts', kind: 'chromium', why: 'journey 36: own server and nginx (T241)' },
  { spec: SWEEP, kind: 'chromium', why: 'journey 47: the layout alone (T444)' },
  { spec: 'fit.spec.ts', kind: 'chromium', why: 'journey 48: the layout alone (T451)' },
  {
    spec: 'bench.spec.ts',
    kind: 'chromium',
    why: "the bench draws the live frame byte for byte: the pictures of the owner's windows are Chromium's (Browsers 52868264362: one WebKit case differed)",
  },
  {
    spec: 'benchScreens.spec.ts',
    kind: 'chromium',
    why: "the bench draws the match page's screens byte for byte: the pictures of the owner's windows are Chromium's",
  },
  {
    spec: 'benchScreensMind.spec.ts',
    kind: 'chromium',
    why: "the bench draws Mind Games' result and pause byte for byte: the pictures of the owner's windows are Chromium's",
  },
  {
    spec: 'benchPictures.spec.ts',
    kind: 'chromium',
    why: "the baseline pictures of the owner's windows are Chromium's; the spec runs only with SMG_PICTURES=1 (pictures.yml)",
  },
  { spec: 'play.spec.ts', kind: 'own', why: 'the played match: ./play.config' },
  { spec: 'review.spec.ts', kind: 'own', why: 'review pictures: ./review.config' },
];

const named = (kind: SpecClass): string[] =>
  TABLE.filter((e) => e.kind === kind).map((e) => e.spec);

export const TIMING = named('timing');

// The timing specs of one CI runner, or all of them without a group. A group the table does not
// know is a fault, never an empty run that passes.
export function timingOf(group: string | undefined): string[] {
  if (group === undefined || group === '') return TIMING;
  const specs = TABLE.flatMap((e) => (e.kind === 'timing' && e.group === group ? [e.spec] : []));
  if (specs.length === 0) throw new Error(`No timing spec has the group "${group}".`);
  return specs;
}
export const CHROMIUM_ONLY = named('chromium');
// Left out of the browser run: the runs of their own, and the sweep unless it is asked for
// (it takes longer than every other journey together).
export const LEFT_OUT = [...named('own'), ...(process.env['SMG_SWEEP'] === '1' ? [] : [SWEEP])];
