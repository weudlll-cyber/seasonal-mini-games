/**
 * @file   apps/web/src/round/composition.test.ts
 * @module web/round
 * @brief  The scale of a round scene's picture (O211): uniform, up and down, never under the floor.
 *
 * Responsibility: ./useComposition's `scaleFor`: 1 at the reference frame; the smaller of the
 *                 width's and the height's share, so the picture keeps its proportions; above 1 in
 *                 a larger frame; never under the kit's floor 0.6; 1 before anything is measured.
 *                 The picture on the page: the layout sweep (journey 47).
 * Depends on:     vitest, ./useComposition
 * Spec:           docs/spec/04-software-architecture.md §4.6
 */
import { describe, expect, it } from 'vitest';

import { SCALE_FLOOR, scaleFor } from './useComposition.js';

describe('the picture scale', () => {
  it('is 1 at the reference and follows the tighter side', () => {
    expect(scaleFor(1224, 417, 1224, 417)).toBe(1);
    // 1024 × 600: the height binds.
    expect(scaleFor(1224, 417, 968, 297)).toBe(0.712);
    // A wide, low frame: the height binds, the width is left as ground.
    expect(scaleFor(1224, 417, 2000, 417)).toBe(1);
  });

  it('grows past 1 in a larger frame', () => {
    expect(scaleFor(1224, 417, 1864, 635)).toBeCloseTo(1.522, 3);
  });

  it('never drops under the floor, and is 1 before it is measured', () => {
    expect(scaleFor(1224, 417, 400, 100)).toBe(SCALE_FLOOR);
    expect(scaleFor(1224, 417, 0, 0)).toBe(1);
  });
});
