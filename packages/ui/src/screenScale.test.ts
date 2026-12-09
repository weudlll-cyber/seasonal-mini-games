/**
 * @file   packages/ui/src/screenScale.test.ts
 * @module ui
 * @brief  The one desktop scale (N1): the reference window, the smaller side, the floor, a large
 *         root font, the phone.
 *
 * Responsibility: `screenScaleFor` is 1 at 1280 × 720, follows the tighter of the window's two
 *                 sides, never goes under the kit's scale floor, and takes a larger root font
 *                 back out of the zoom; `isDesktop` is the platform's one switch.
 * Depends on:     vitest, ./screenScale
 * Spec:           docs/spec/04-software-architecture.md §4.6
 */
import { describe, expect, it } from 'vitest';

import { isDesktop, SCALE_FLOOR, screenScaleFor } from './screenScale.js';

describe('screenScaleFor', () => {
  it('is 1 at the reference window', () => {
    expect(screenScaleFor(1280, 720, 16)).toEqual({ scale: 1, zoom: 1 });
  });

  it('follows the tighter side below the reference', () => {
    expect(screenScaleFor(1024, 600, 16).scale).toBe(0.8);
    expect(screenScaleFor(1920, 650, 16).scale).toBeCloseTo(650 / 720, 3);
  });

  it('never goes above 1 (O217)', () => {
    expect(screenScaleFor(1920, 950, 16)).toEqual({ scale: 1, zoom: 1 });
  });

  it('never goes under the floor', () => {
    expect(screenScaleFor(600, 300, 16).scale).toBe(SCALE_FLOOR);
  });

  it('keeps the same picture at a large root font', () => {
    const big = screenScaleFor(1280, 720, 32);
    expect(big.scale).toBe(1);
    expect(big.zoom).toBe(0.5);
  });
});

describe('isDesktop', () => {
  it('is a landscape window at least 900 px wide', () => {
    expect(isDesktop(900, 700)).toBe(true);
    expect(isDesktop(899, 700)).toBe(false);
    expect(isDesktop(1000, 1200)).toBe(false);
  });
});
