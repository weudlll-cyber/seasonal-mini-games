/**
 * @file   apps/server/src/integration/keys.test.ts
 * @module server/integration
 * @brief  A JWKS answer that does not parse or holds no key is not cached.
 *
 * Responsibility: the next call fetches again after such an answer; a good answer is kept, and a
 *                 `kid` it does not hold is fetched again only after 30 s (audit S04-18).
 * Depends on:     vitest, node:crypto, ./keys
 * Spec:           Bingo 07 §2.2; Bingo 03 §4, §10
 */
import { generateKeyPairSync } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { ProviderKeys, type KeySource } from './keys.js';

const SOURCE: KeySource = {
  id: 'p1',
  version: 1,
  jwksUrl: 'https://keys.example.org/jwks',
  pinnedPublicKey: null,
};
const jwk = { ...generateKeyPairSync('ed25519').publicKey.export({ format: 'jwk' }), kid: 'a' };

function rig(answers: unknown[]) {
  let at = 0;
  let calls = 0;
  const keys = new ProviderKeys(
    () => {
      calls += 1;
      return Promise.resolve(answers[Math.min(calls, answers.length) - 1]);
    },
    () => at,
  );
  return { keys, calls: () => calls, wait: (ms: number) => (at += ms) };
}

describe('the JWKS cache', () => {
  it('does not keep an empty answer, nor one that does not parse', async () => {
    const r = rig([{ keys: [] }, 'not a key set', { keys: [jwk] }]);
    expect(await r.keys.keyFor(SOURCE, null, 'EdDSA')).toBeNull();
    expect(await r.keys.keyFor(SOURCE, null, 'EdDSA')).toBeNull();
    expect(r.calls()).toBe(2);
    expect(await r.keys.keyFor(SOURCE, null, 'EdDSA')).not.toBeNull();
    expect(await r.keys.keyFor(SOURCE, null, 'EdDSA')).not.toBeNull();
    expect(r.calls()).toBe(3);
  });

  it('fetches again for an unknown kid only after 30 s', async () => {
    const r = rig([{ keys: [jwk] }]);
    expect(await r.keys.keyFor(SOURCE, 'b', 'EdDSA')).toBeNull();
    expect(r.calls()).toBe(1);
    r.wait(31_000);
    expect(await r.keys.keyFor(SOURCE, 'b', 'EdDSA')).toBeNull();
    expect(r.calls()).toBe(2);
  });
});
