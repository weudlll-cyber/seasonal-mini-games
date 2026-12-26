/**
 * @file   packages/application/src/settings/settingsService.test.ts
 * @module application/settings
 * @brief  Settings documents: views, permission checks, validation, versions and audit.
 *
 * Responsibility: a view lists only the keys the viewer may edit; an update with the right
 *                 permission and a fitting value makes a new version and one audit entry;
 *                 unknown keys, wrong values, widened bounds, missing permissions and stale
 *                 versions are refused without a write; resetting a key needs the same
 *                 permission; a lost save race is a version conflict; a removed setting's
 *                 override is left out of the view and dropped by the next save; a default
 *                 inactivity warning not below the limit is refused unless the limit is off (O71).
 * Depends on:     vitest, ./settingsService, ../fakes, @smg/contracts, @smg/game-sdk
 * Spec:           docs/spec/08-admin-settings.md §1, §2
 */
import { PLATFORM_SETTINGS } from '@smg/contracts';
import { PLATFORM_ROUND_SETTINGS } from '@smg/game-sdk';
import { describe, expect, it } from 'vitest';

import type { AuditActor } from '../audit/ports.js';
import { MemoryAuditLog, MemorySettingsStore } from '../fakes.js';
import type { DocumentRule } from './documentIssue.js';
import { SettingsService } from './settingsService.js';

const actor = (permissions: string[]): AuditActor => ({
  accountId: 'a1',
  roles: ['game_admin'],
  permissions,
  requestId: 'r1',
  ip: null,
});

function service() {
  const store = new MemorySettingsStore();
  const audit = new MemoryAuditLog();
  return { store, audit, settings: new SettingsService(PLATFORM_SETTINGS, store, audit) };
}

describe('SettingsService', () => {
  it('shows defaults and the keys the viewer may edit', async () => {
    const { settings } = service();
    const view = await settings.view('matchmaking', ['settings.game.edit']);
    expect(view.values['match.maxPlayers']).toBe(500);
    expect(view.editable).toContain('match.maxPlayers');
    expect((await settings.view('security', ['settings.game.edit'])).editable).toEqual([]);
  });

  it('saves a fitting change as a new version with one audit entry', async () => {
    const { settings, audit } = service();
    const view = await settings.update(
      'matchmaking',
      {
        version: 1,
        overrides: { 'match.maxPlayers': { value: 300, max: 800 } },
        comment: 'smaller',
      },
      actor(['settings.game.edit']),
    );
    expect(view.version).toBe(2);
    expect(view.values['match.maxPlayers']).toBe(300);
    expect(audit.entries).toHaveLength(1);
    expect(audit.entries[0]?.entry.action).toBe('settings.update');
  });

  it('refuses unknown keys, bad values, wider bounds, missing rights and stale versions', async () => {
    const { settings, audit } = service();
    const editor = actor(['settings.game.edit']);
    const attempts = [
      { version: 1, overrides: { nope: { value: 1 } } },
      { version: 1, overrides: { 'match.maxPlayers': { value: 5_000 } } },
      { version: 1, overrides: { 'match.maxPlayers': { max: 5_000 } } },
      { version: 1, overrides: { 'match.maxPlayers': { value: 300, max: 200 } } },
      { version: 2, overrides: {} },
    ];
    for (const a of attempts) {
      await expect(settings.update('matchmaking', a, editor)).rejects.toThrow();
    }
    await expect(
      settings.update(
        'security',
        { version: 1, overrides: { 'antiMulti.minAccountAgeH': { value: 5 } } },
        editor,
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(settings.view('nope', [])).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(audit.entries).toHaveLength(0);
  });
});

describe('SettingsService resets and races', () => {
  it('lists its documents and resolves values for readers', async () => {
    const { settings } = service();
    expect(settings.ids()).toContain('matchmaking');
    expect((await settings.values('matchmaking'))['match.maxPlayers']).toBe(500);
  });

  it('keeps unchanged keys of others, and resets a key only with its permission', async () => {
    const { settings, store, audit } = service();
    store.docs.set('security', {
      version: 1,
      overrides: { 'antiMulti.minAccountAgeH': { value: 5 } },
      updatedAt: null,
    });
    const gameAdmin = actor(['settings.game.edit']);
    await expect(
      settings.update('security', { version: 1, overrides: {} }, gameAdmin),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    const kept = { 'antiMulti.minAccountAgeH': { value: 5 } };
    await expect(
      settings.update('security', { version: 1, overrides: kept }, gameAdmin),
    ).resolves.toMatchObject({ version: 2 });
    const reset = await settings.update(
      'security',
      { version: 2, overrides: {} },
      actor(['settings.security.edit']),
    );
    expect(reset.values['antiMulti.minAccountAgeH']).toBe(0);
    expect(audit.entries).toHaveLength(2);
  });

  it('turns a save that lost the race into a version conflict', async () => {
    const { store, audit } = service();
    const racing = new SettingsService(
      PLATFORM_SETTINGS,
      { load: (id) => store.load(id), save: () => Promise.resolve(false) },
      audit,
    );
    await expect(
      racing.update('matchmaking', { version: 1, overrides: {} }, actor([])),
    ).rejects.toMatchObject({ code: 'CONFIG_VERSION_CONFLICT' });
    expect(audit.entries).toHaveLength(0);
  });
});

describe('SettingsService and a removed setting', () => {
  it('leaves a removed setting out of the view, so the next save drops it', async () => {
    const { settings, store } = service();
    store.docs.set('matchmaking', {
      version: 1,
      overrides: { 'match.maxPlayers': { value: 300 }, 'gone.setting': { value: 'winter' } },
      updatedAt: null,
    });
    const view = await settings.view('matchmaking', ['settings.game.edit']);
    // The form sends back what the view gave it.
    const overrides = { 'match.maxPlayers': { value: 300 } };
    expect(view.overrides).toEqual(overrides);
    await settings.update('matchmaking', { version: 1, overrides }, actor(['settings.game.edit']));
    expect(store.docs.get('matchmaking')?.overrides).toEqual({
      'match.maxPlayers': { value: 300 },
    });
  });
});

describe('SettingsService and a game rule over the defaults', () => {
  const editor = actor(['settings.game.edit']);
  // A rule like a game module's `problem`: the countdown stays at 10 s or below.
  const falling: DocumentRule = (v) =>
    Number(v['round.countdownS']) <= 10
      ? null
      : { key: 'round.countdownS', message: 'The countdown must not exceed 10 s.' };
  const make = () => {
    const store = new MemorySettingsStore();
    const audit = new MemoryAuditLog();
    const rules = { 'game.test': falling };
    const docs = { 'game.test': PLATFORM_ROUND_SETTINGS };
    return { store, audit, settings: new SettingsService(docs, store, audit, rules) };
  };
  const change = (countdown: number) => ({
    version: 1,
    overrides: { 'round.countdownS': { value: countdown } },
  });

  it('refuses a default the game would refuse at round start, and stores nothing', async () => {
    const { settings, store, audit } = make();
    await expect(settings.update('game.test', change(20), editor)).rejects.toMatchObject({
      code: 'SETTING_INVALID',
      field: 'round.countdownS',
      detail: 'The countdown must not exceed 10 s.',
    });
    expect(store.docs.has('game.test')).toBe(false);
    expect(audit.entries).toHaveLength(0);
  });

  it('refuses a plain sentence without a field the same way', async () => {
    const { store } = make();
    const plain = new SettingsService(
      { 'game.test': PLATFORM_ROUND_SETTINGS },
      store,
      new MemoryAuditLog(),
      { 'game.test': () => 'No.' },
    );
    await expect(plain.update('game.test', change(5), editor)).rejects.toMatchObject({
      code: 'SETTING_INVALID',
      field: null,
      detail: 'No.',
    });
  });

  it('saves a fitting default as before, and keeps the version check first', async () => {
    const { settings, store } = make();
    const view = await settings.update('game.test', change(5), editor);
    expect(view.version).toBe(2);
    expect(store.docs.get('game.test')?.version).toBe(2);
    await expect(settings.update('game.test', change(5), editor)).rejects.toMatchObject({
      code: 'CONFIG_VERSION_CONFLICT',
    });
  });
});

describe('SettingsService and the inactivity pair (O71)', () => {
  const editor = actor(['settings.game.edit']);
  const round = () =>
    new SettingsService(
      { 'game.test': PLATFORM_ROUND_SETTINGS },
      new MemorySettingsStore(),
      new MemoryAuditLog(),
    );
  const pair = (limit: number, warn: number) => ({
    version: 1,
    overrides: {
      'round.inactivityLimitS': { value: limit },
      'round.inactivityWarnS': { value: warn },
    },
  });

  it('refuses a default warning that is not below the limit, without a write', async () => {
    const settings = round();
    await expect(settings.update('game.test', pair(40, 40), editor)).rejects.toMatchObject({
      code: 'SETTING_INVALID',
      // The warning field's sentence, for under that field in the admin table (O74).
      field: 'round.inactivityWarnS',
      detail: 'The warning must be shorter than the limit.',
    });
    // A warning above the default limit alone is refused as well.
    await expect(
      settings.update(
        'game.test',
        { version: 1, overrides: { 'round.inactivityWarnS': { value: 90 } } },
        editor,
      ),
    ).rejects.toMatchObject({ code: 'SETTING_INVALID', field: 'round.inactivityWarnS' });
    // A value outside its bounds names its own field with the bounds sentence.
    await expect(
      settings.update(
        'game.test',
        { version: 1, overrides: { 'round.inactivityLimitS': { value: 10 } } },
        editor,
      ),
    ).rejects.toMatchObject({
      field: 'round.inactivityLimitS',
      detail: 'Must be between 20 and 600, or 0 for off.',
    });
    expect((await settings.view('game.test', [])).version).toBe(1);
  });

  it('saves a warning below the limit, and any warning with the limit off', async () => {
    const settings = round();
    await expect(settings.update('game.test', pair(40, 20), editor)).resolves.toMatchObject({
      version: 2,
    });
    const off = { ...pair(0, 90), version: 2 };
    const view = await settings.update('game.test', off, editor);
    expect(view.values['round.inactivityLimitS']).toBe(0);
  });
});
