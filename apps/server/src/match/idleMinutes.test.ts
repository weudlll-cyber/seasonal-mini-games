/**
 * @file   apps/server/src/match/idleMinutes.test.ts
 * @module server/match
 * @brief  How long an open match may stay without a round: 60 minutes in production, a day in development.
 *
 * Responsibility: production (no SMG_DEV) reads the setting `match.lobbyIdleCloseMin`, whose
 *                 default stays 60; a development stack (SMG_DEV=1) uses its own value, a day by
 *                 default, and an explicit value; the override is ignored without SMG_DEV even
 *                 when it is set (T505).
 * Depends on:     vitest, @smg/contracts, ../config/env, ./idleClose
 * Spec:           docs/spec/08-admin-settings.md §4; DECISIONS O28, T505
 */
import { PLATFORM_SETTINGS } from '@smg/contracts';
import { describe, expect, it } from 'vitest';

import { loadEnv } from '../config/env.js';
import { DEV_IDLE_MINUTES, devIdleMinutes, idleMinutes } from './idleClose.js';

const DB = { DATABASE_URL: 'postgres://u:p@localhost:5432/db', SMG_AUTH_MODE: 'local' };
const settingDefault = (): number => {
  const def = Object.values(PLATFORM_SETTINGS)
    .flat()
    .find((d) => d.key === 'match.lobbyIdleCloseMin');
  return def?.default as number;
};

describe('the idle close of an open match (O28, T505)', () => {
  it('still reads 60 minutes in production', () => {
    expect(settingDefault()).toBe(60);
    const production = loadEnv(DB);
    expect(devIdleMinutes(production)).toBeNull();
    expect(idleMinutes(settingDefault(), devIdleMinutes(production))).toBe(60);
    // Set, but without SMG_DEV: ignored.
    const set = loadEnv({ ...DB, SMG_DEV_LOBBY_IDLE_CLOSE_MIN: '5' });
    expect(devIdleMinutes(set)).toBeNull();
  });

  it('is a day in a development stack (NODE_ENV development), or what it is told', () => {
    const dev = loadEnv({ ...DB, SMG_DEV: '1', NODE_ENV: 'development' });
    expect(idleMinutes(60, devIdleMinutes(dev))).toBe(DEV_IDLE_MINUTES);
    // The tests (NODE_ENV test) keep the setting, which they lower themselves.
    expect(devIdleMinutes(loadEnv({ ...DB, SMG_DEV: '1', NODE_ENV: 'test' }))).toBeNull();
    const told = loadEnv({ ...DB, SMG_DEV: '1', SMG_DEV_LOBBY_IDLE_CLOSE_MIN: '90' });
    expect(idleMinutes(60, devIdleMinutes(told))).toBe(90);
  });
});
