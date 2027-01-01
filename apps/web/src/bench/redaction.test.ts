/**
 * @file   apps/web/src/bench/redaction.test.ts
 * @module web/bench
 * @brief  What a recording holds of a screen's props: no key and no value the kit's recorder takes for a secret.
 *
 * Responsibility: a key named like a secret is written reversed and read back; a value that has the shape of a token
 *                 (32 or more letters, digits and `+/_=-`) is stood in for, the same value by the same stand-in.
 * Depends on:     vitest, ./redaction
 * Spec:           kit HANDBOOK "The screen bench"
 */
import { describe, expect, it } from 'vitest';

import { scrubbed, unscrubbed } from './redaction.js';

const ID = '3f2b8c1e-9d4a-4c7e-8a51-6b0d2e7f9a13';

describe('scrubbed', () => {
  it('stands in for token-shaped values, the same value by the same stand-in', () => {
    const out = scrubbed({
      match: { round: { id: ID } },
      state: { seed: 'a'.repeat(64), roundId: ID },
      feed: [{ event: { seed: 'a'.repeat(64) } }],
      name: 'Robin',
    }) as {
      match: { round: { id: string } };
      state: { seed: string; roundId: string };
      feed: { event: { seed: string } }[];
      name: string;
    };
    expect(out.match.round.id).toBe(out.state.roundId);
    expect(out.state.seed).toBe(out.feed[0]?.event.seed);
    expect(out.match.round.id).not.toBe(out.state.seed);
    expect(out.name).toBe('Robin');
    expect(JSON.stringify(out)).not.toMatch(/[A-Za-z0-9+/_=-]{32,}/);
  });

  it('writes a key named like a secret reversed and reads it back', () => {
    const out = scrubbed({ secret: 7, nested: { secretModes: [1] } });
    expect(Object.keys(out as object)).not.toContain('secret');
    expect(unscrubbed(out)).toEqual({ secret: 7, nested: { secretModes: [1] } });
  });
});
