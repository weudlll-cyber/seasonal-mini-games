/**
 * @file   e2e/ownerWindows.ts
 * @module e2e
 * @brief  The owner's three windows, the one list every check takes them from.
 *
 * Responsibility: 1280 x 630 and 1279 x 663 at a device pixel ratio of 1.5 (his 1920 x 1200 screen
 *                 at Windows 150 %) and the phone, 390 x 844. The sweep (desktop windows only), the
 *                 picture comparison, the played match and the kit's review pictures all read it.
 * Depends on:     none
 * Used by:        ./sweepLooks, ./compare.spec, ./play.spec, ./review/screens
 * Spec:           docs/spec/09-testing-strategy.md §7; CLAUDE.md "Checks"
 */
export const OWNER_SIZES = [
  { width: 1280, height: 630, dpr: 1.5 },
  { width: 1279, height: 663, dpr: 1.5 },
  { width: 390, height: 844, dpr: 1 },
] as const;

// The review spec's text form: `1280x630@1.5,1279x663@1.5,390x844`.
export const OWNER_WINDOWS = OWNER_SIZES.map(
  (s) => `${String(s.width)}x${String(s.height)}${s.dpr === 1 ? '' : `@${String(s.dpr)}`}`,
).join(',');

// The desktop windows, where a layout is fitted and a sweep has something to look at.
export const OWNER_DESKTOP = OWNER_SIZES.filter((s) => s.width >= 900);
