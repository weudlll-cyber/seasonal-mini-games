/**
 * @file   games/safecracker/src/closeness.test.ts
 * @module games/safecracker
 * @brief  The one closeness line: score, "Closest to winning" order and tone agree (S19-15).
 *
 * Responsibility: for every code length (3 to 6) and every possible answer, the ranking score
 *                 and the distance order the answers alike (exact first, then near), and the
 *                 green boundary is today's: at least half the digits in their place.
 * Depends on:     vitest, ./closeness
 * Spec:           docs/spec/02b-game-safecracker.md §5.2, §8
 */
import { describe, expect, it } from 'vitest';

import { closenessScore, codeDistance, isClose } from './closeness.js';

type Answer = { exact: number; near: number };

// Every answer a code of this length can get (near ≤ length − exact).
function answers(length: number): Answer[] {
  const all: Answer[] = [];
  for (let exact = 0; exact <= length; exact++)
    for (let near = 0; near <= length - exact; near++) all.push({ exact, near });
  return all;
}

describe.each([3, 4, 5, 6])('closeness of a %i-digit code', (length) => {
  it('orders by digits in place, then right digits elsewhere, and 0 opens the safe', () => {
    const all = answers(length);
    for (const a of all)
      for (const b of all) {
        const byPlace = a.exact !== b.exact ? b.exact - a.exact : b.near - a.near;
        expect(Math.sign(codeDistance(a, length) - codeDistance(b, length))).toBe(
          Math.sign(byPlace),
        );
        expect(closenessScore(a, length) > closenessScore(b, length)).toBe(byPlace < 0);
      }
    expect(codeDistance({ exact: length, near: 0 }, length)).toBe(0);
  });

  it('turns green exactly from half the digits in place, whatever else is right', () => {
    for (const a of answers(length)) expect(isClose(a, length)).toBe(2 * a.exact >= length);
  });
});
