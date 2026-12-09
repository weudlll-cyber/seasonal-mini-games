/**
 * @file   apps/web/src/round/useStageMatch.test.ts
 * @module web/round
 * @brief  The factor a result object scales up by to the podium's height (O218 2).
 *
 * Responsibility: `matchFactor` alone (no layout in jsdom): a shorter object grows to the podium's
 *                 height, the free width and MAX_MATCH limit it, a taller one keeps its size.
 * Used by:        vitest
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { describe, expect, it } from 'vitest';

import { MAX_MATCH, matchFactor } from './useStageMatch.js';

describe('matchFactor', () => {
  it('grows a shorter object to the podium height', () => {
    expect(matchFactor(120, 400, { width: 100, height: 60 })).toBe(2);
  });

  it('is held by the free width', () => {
    expect(matchFactor(120, 150, { width: 100, height: 60 })).toBe(1.5);
  });

  it('keeps a taller object and never goes over the maximum', () => {
    expect(matchFactor(50, 400, { width: 100, height: 60 })).toBe(1);
    expect(matchFactor(1000, 4000, { width: 10, height: 10 })).toBe(MAX_MATCH);
  });

  it('is 1 without a measure', () => {
    expect(matchFactor(0, 400, { width: 100, height: 60 })).toBe(1);
    expect(matchFactor(120, 400, { width: 0, height: 0 })).toBe(1);
  });
});
