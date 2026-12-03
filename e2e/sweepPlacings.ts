/**
 * @file   e2e/sweepPlacings.ts
 * @module e2e
 * @brief  The sweep's floor for the result's placings: the first three rows wholly in view.
 *
 * Responsibility: owner decision O179 (kit K138, v0.49.3): every result keeps at least its first
 *                 three placings in view without scrolling, at every sweep size and both root
 *                 fonts, with and without the docked chat; never fewer than three. The only
 *                 exemption is the one the kit names: at a 32 px root font, 320x568 and the docked
 *                 1024x600 have no room for the head, the reveal's 4 rem and three rows, so the
 *                 result scrolls to the rows there (kit CHANGELOG v0.49.3, "Fixed", first bullet).
 * Depends on:     @seasonal/kit/testing, ./sweepLooks
 * Used by:        ./sweepScreens
 * Spec:           docs/spec/09-testing-strategy.md §4 (journey 47)
 */
import { SWEEP_SIZES, type Size, type VisibleFloor } from '@seasonal/kit/testing';

import { EDGES } from './sweepLooks.js';

// K138 (O179, kit v0.49.3): every result keeps at least its first three placings wholly in view
// without scrolling, at every sweep size and both root fonts, with and without the docked chat.
// Never fewer than three. The kit names the two sizes where head, the reveal's 4 rem and three
// rows do not fit at a 32 px root font, so the result scrolls to the rows there: 320x568 and the
// docked 1024x600 (CHANGELOG v0.49.3 "Fixed", the first bullet, lines 26-28).
const PLACINGS = '[data-testid="placings"] tbody tr';
const TOO_TIGHT_AT_32: readonly Size[] = [
  { width: 320, height: 568 },
  { width: 1024, height: 600 },
];
const WHERE_32_FITS = [...SWEEP_SIZES, ...EDGES].filter(
  (size) => !TOO_TIGHT_AT_32.some((t) => t.width === size.width && t.height === size.height),
);
export const PLACINGS_FLOORS: readonly VisibleFloor[] = [
  { selector: PLACINGS, least: 3, first: true, decision: 'O179, K138', fonts: [16] },
  {
    selector: PLACINGS,
    least: 3,
    first: true,
    decision: 'O179, K138',
    fonts: [32],
    sizes: WHERE_32_FITS,
  },
];
