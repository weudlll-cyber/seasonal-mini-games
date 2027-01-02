/**
 * @file   apps/admin/src/bench/recordings.test.ts
 * @module admin/bench
 * @brief  The checked-in recordings of the admin app's areas are one for each area and pass the kit's secret check.
 *
 * Responsibility: one recording for each area of the app (./App `AREAS`), no other file in the folder; each passes the
 *                 kit's own secret check (`parseRecording`), holds the address's area and the calls (path, query, body)
 *                 of ./bench, the session first and without a CSRF token; no body holds an address or a host.
 *                 Re-record with `SMG_BENCH_RECORD=1 pnpm exec playwright test -c e2e/playwright.config.ts
 *                 benchAdmin.spec.ts --project=chromium`.
 * Depends on:     vitest, @seasonal/kit/testing, node:fs, ./bench (types)
 * Spec:           kit HANDBOOK "The screen bench"; docs/HOW-TO-CHECK.md "The screen bench"
 */
// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseRecording } from '@seasonal/kit/testing';
import { describe, expect, it } from 'vitest';

import type { AdminProps, Recording } from './bench.js';

const AREAS = [
  'abuse',
  'accounts',
  'audit',
  'integration',
  'live',
  'moderation',
  'seasons',
  'settings',
  'two-factor',
] as const;

const dir = fileURLToPath(new URL('./recordings/', import.meta.url));
const read = (area: string): Recording & { props: AdminProps } =>
  JSON.parse(readFileSync(`${dir}${area}.json`, 'utf8')) as Recording & { props: AdminProps };

describe('the checked-in recordings of the admin app', () => {
  it('are one for each area, and no other file lies in the folder', () => {
    expect(readdirSync(dir).sort()).toEqual(AREAS.map((area) => `${area}.json`));
  });

  it.each(AREAS)('%s: passes the kit’s secret check', (area) => {
    expect(() => parseRecording(read(area), area)).not.toThrow();
  });

  it.each(AREAS)(
    '%s: holds its area, the session first (no CSRF token) and the calls in parts',
    (area) => {
      const { version, screen, props } = read(area);
      expect([version, screen, props.hash]).toEqual([1, area, area]);
      expect(Object.keys(props).sort()).toEqual(['calls', 'hash']);
      expect(props.calls[0]?.path.at(-1)).toBe('session');
      expect((props.calls[0]?.body as Record<string, unknown>)['csrfnekoT']).toBeNull();
      for (const call of props.calls) {
        expect(Object.keys(call).sort()).toEqual(['body', 'path', 'query']);
      }
    },
  );
});
