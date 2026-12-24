/**
 * @file   apps/server/src/db/testDatabase.test.ts
 * @module server/db
 * @brief  Which databases the test tools may drop: the runs' own, never the owner's.
 *
 * Responsibility: `testDatabase` (../../tools/database) names the databases an automated run may drop. The review
 *                 pictures' run has one per port (`smg_review_<port>`), so two runs never share or drop each
 *                 other's; the development, preview and production databases are refused.
 * Depends on:     vitest, ../../tools/database
 * Spec:           docs/spec/09-testing-strategy.md §1.1
 */
import { describe, expect, it } from 'vitest';

import { testDatabase } from '../../tools/database.js';

const url = (name: string): string => `postgres://u:p@127.0.0.1:5432/${name}`;

describe('testDatabase', () => {
  it('takes the automated runs databases, and the review pictures one per port', () => {
    for (const name of [
      'smg_test',
      'smg_e2e_website',
      'smg_load',
      'smg_review_4549',
      'smg_review_45600',
    ]) {
      expect(testDatabase(url(name)).name).toBe(name);
    }
  });

  it('refuses the development, preview and production databases and a review name that is no port', () => {
    for (const name of [
      'smg',
      'smg_preview',
      'smg_review',
      'smg_review_',
      'smg_review_45',
      'smg_review_4549x',
    ]) {
      expect(() => testDatabase(url(name))).toThrow(/not a test database/);
    }
  });
});
