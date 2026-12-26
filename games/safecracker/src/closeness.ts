/**
 * @file   games/safecracker/src/closeness.ts
 * @module games/safecracker
 * @brief  How close an answer is to opening the safe: one ordering for score, closest and tone.
 *
 * Responsibility: `codeDistance` puts every answer on one line (02b §8, O110): fewer digits in
 *                 their place first, then fewer right digits in a wrong place; 0 opens the safe.
 *                 The round screen's ranking score (`closenessScore`), the result's "Closest to
 *                 winning" order (the module's `distance`) and the answer's green or red tone
 *                 (`isClose`: at least half the digits in their place, T139) all read this line.
 * Depends on:     (none)
 * Used by:        ./views, ./module, ./index, ../web/text
 * Spec:           docs/spec/02b-game-safecracker.md §5.2, §8
 */

type Counts = { readonly exact: number; readonly near: number };

// How far a code is from the safe's, in one number (near ≤ length − exact): the first part
// counts the digits not in their place, weighted so it always outweighs the second part, the
// right digits still missing among the rest.
export const codeDistance = (f: Counts, length: number): number =>
  (length - f.exact) * (length + 1) + (length - f.exact - f.near);

// The round screen's score (higher is better): the same line, turned round.
export const closenessScore = (f: Counts, length: number): number => -codeDistance(f, length);

// Green ("close"): no farther than the answer with half the digits in place and nothing else.
export const isClose = (f: Counts, length: number): boolean =>
  codeDistance(f, length) <= codeDistance({ exact: Math.ceil(length / 2), near: 0 }, length);
