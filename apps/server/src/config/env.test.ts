/**
 * @file   apps/server/src/config/env.test.ts
 * @module server/config
 * @brief  Fail closed: production by default, development features only with SMG_DEV=1 on localhost.
 *
 * Responsibility: without NODE_ENV and SMG_DEV the settings say production and no
 *                 development features; SMG_DEV=1 is refused for a public address and
 *                 accepted for localhost; the round key and the recovery key are required in
 *                 production, never the same; website
 *                 mode refuses to start without its settings, local mode is the default (O66).
 * Depends on:     vitest, ./env, ./roundKey
 * Spec:           Bingo 03 §3; Bingo 09 §1
 */
import { describe, expect, it } from 'vitest';

import { loadEnv } from './env.js';
import { recoveryKeyFrom, roundKeyFrom } from './roundKey.js';

const DB = { DATABASE_URL: 'postgres://u:p@localhost:5432/db', SMG_AUTH_MODE: 'local' };

describe('the settings (audit S1)', () => {
  it('run as production without development features by default', () => {
    const env = loadEnv(DB);
    expect([env.NODE_ENV, env.SMG_DEV]).toEqual(['production', false]);
  });

  it('refuse SMG_DEV=1 for a public address and accept it on localhost', () => {
    expect(() =>
      loadEnv({ ...DB, SMG_DEV: '1', SMG_PUBLIC_URL: 'https://games.example.org/' }),
    ).toThrow(/SMG_DEV=1 is refused for the public address games.example.org/);
    const local = loadEnv({ ...DB, SMG_DEV: '1', SMG_PUBLIC_URL: 'http://localhost:5410/' });
    expect(local.SMG_DEV).toBe(true);
  });
});

describe('a fixed key (audit S02-12)', () => {
  const KEYS = { SMG_ROUND_KEY: 'ab'.repeat(32), SMG_RECOVERY_KEY: 'cd'.repeat(32) };
  const PUBLIC = { SMG_PUBLIC_URL: 'https://games.example.org/' };

  it('is refused for a public address under the tests, as under SMG_DEV', () => {
    expect(() => loadEnv({ ...DB, NODE_ENV: 'test', ...PUBLIC })).toThrow(
      /fixed key is refused for the public address games.example.org/,
    );
    expect(() =>
      loadEnv({ ...DB, NODE_ENV: 'test', ...PUBLIC, SMG_ROUND_KEY: KEYS.SMG_ROUND_KEY }),
    ).toThrow(/fixed key is refused/);
    expect(loadEnv({ ...DB, NODE_ENV: 'test', ...PUBLIC, ...KEYS }).NODE_ENV).toBe('test');
    expect(
      loadEnv({ ...DB, NODE_ENV: 'test', SMG_PUBLIC_URL: 'http://localhost:5410/' }).SMG_DEV,
    ).toBe(false);
  });

  it('is refused when the server listens beyond loopback, unless both real keys are set', () => {
    const open = { ...DB, SMG_HOST: '0.0.0.0' };
    expect(() => loadEnv({ ...open, SMG_DEV: '1' })).toThrow(/fixed key is refused on 0.0.0.0/);
    expect(() => loadEnv({ ...open, NODE_ENV: 'test' })).toThrow(/fixed key is refused on 0.0.0.0/);
    expect(loadEnv({ ...open, SMG_DEV: '1', ...KEYS }).SMG_HOST).toBe('0.0.0.0');
    expect(loadEnv({ ...DB, SMG_DEV: '1', SMG_HOST: '::1' }).SMG_HOST).toBe('::1');
    // Production without a key never gets as far: ./roundKey refuses it.
    expect(loadEnv(open).SMG_HOST).toBe('0.0.0.0');
  });
});

describe('the round key', () => {
  it('is required in production and fixed only for development and tests', () => {
    expect(() => roundKeyFrom(loadEnv(DB))).toThrow(/SMG_ROUND_KEY is required/);
    const key = 'ab'.repeat(32);
    expect(roundKeyFrom(loadEnv({ ...DB, SMG_ROUND_KEY: key })).toString('hex')).toBe(key);
    expect(roundKeyFrom(loadEnv({ ...DB, SMG_DEV: '1' }))).toHaveLength(32);
    expect(() => loadEnv({ ...DB, SMG_ROUND_KEY: 'short' })).toThrow(/64 hex characters/);
  });
});

describe('the recovery key (kit K20, O149)', () => {
  it('is required in production, fixed only for development and tests, and never the round key', () => {
    expect(() => recoveryKeyFrom(loadEnv(DB))).toThrow(/SMG_RECOVERY_KEY is required/);
    const key = 'cd'.repeat(32);
    expect(recoveryKeyFrom(loadEnv({ ...DB, SMG_RECOVERY_KEY: key })).toString('hex')).toBe(key);
    expect(() => loadEnv({ ...DB, SMG_RECOVERY_KEY: 'short' })).toThrow(/64 hex characters/);
    const dev = loadEnv({ ...DB, SMG_DEV: '1' });
    expect(recoveryKeyFrom(dev)).toHaveLength(32);
    expect(recoveryKeyFrom(dev).equals(roundKeyFrom(dev))).toBe(false);
  });
});

describe('website mode (O66)', () => {
  const WEBSITE = {
    ...DB,
    SMG_AUTH_MODE: 'website',
    SMG_PUBLIC_URL: 'https://example.org/games/mini-games/',
    SMG_TRUSTED_PROXIES: '127.0.0.1',
    SMG_WEBSITE_PROXY_SECRET: '5e'.repeat(32),
    SMG_WEBSITE_LOCAL_URL: 'http://127.0.0.1:3800',
    SMG_WEBSITE_SYNC_TOKEN: 'a'.repeat(32),
  };

  it('is off by default outside production, and production must state its mode (O307)', () => {
    const { SMG_AUTH_MODE: _mode, ...bare } = DB;
    expect(loadEnv({ ...bare, NODE_ENV: 'development' }).SMG_AUTH_MODE).toBe('local');
    expect(() => loadEnv(bare)).toThrow(/SMG_AUTH_MODE must be set in production/);
    expect(() => loadEnv({ ...bare, SMG_AUTH_MODE: '' })).toThrow(/SMG_AUTH_MODE/);
    expect(loadEnv(DB).SMG_AUTH_MODE).toBe('local');
  });

  it('refuses to start without its settings and names the missing ones', () => {
    expect(loadEnv(WEBSITE).SMG_WEBSITE_HEADER_ID).toBe('x-acting-user-id');
    const { SMG_TRUSTED_PROXIES: _p, SMG_WEBSITE_SYNC_TOKEN: _t, ...partial } = WEBSITE;
    expect(() => loadEnv(partial)).toThrow(/needs SMG_TRUSTED_PROXIES, SMG_WEBSITE_SYNC_TOKEN/);
  });

  it('takes only a path on the website as its login', () => {
    expect(() => loadEnv({ ...WEBSITE, SMG_WEBSITE_LOGIN_PATH: '//evil.example/' })).toThrow();
    expect(() => loadEnv({ ...WEBSITE, SMG_WEBSITE_LOGIN_PATH: 'https://evil/' })).toThrow();
  });
});
