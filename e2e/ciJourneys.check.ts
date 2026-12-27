/**
 * @file   e2e/ciJourneys.check.ts
 * @module e2e
 * @brief  Every timing spec runs in exactly one of CI's five groups.
 *
 * Responsibility: compare the spec files named in .github/workflows/ci.yml (job
 *                 `e2e-timing`) with the TIMING list (./specClasses), so a new timing spec cannot
 *                 drop out of CI unnoticed (DECISIONS O170).
 * Depends on:     vitest, ./specClasses and ../.github/workflows/ci.yml (as text)
 * Spec:           docs/spec/09-testing-strategy.md §1
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { TIMING } from './specClasses.js';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const specs = (text: string): string[] => (text.match(/\w+\.spec\.ts/g) ?? []).sort();

describe('the timing specs in CI', () => {
  it('names each of the config’s timing specs in exactly one group', () => {
    const job = /\n {2}e2e-timing:\n([\s\S]*?)\n {4}steps:/.exec(
      read('../.github/workflows/ci.yml').replaceAll('\r\n', '\n'),
    )?.[1];

    expect(TIMING.length).toBeGreaterThan(0);
    expect(specs(job ?? '')).toEqual([...TIMING].sort());
  });
});
