/**
 * @file   apps/server/src/round/runtime.test.ts
 * @module server/round
 * @brief  The per-game document rules of `gameRules`, over the installed games.
 *
 * Responsibility: `gameRules` gives every installed game a rule under its `game.<id>` document;
 *                 each rule accepts that game's own defaults (a save of an untouched document
 *                 must pass) and answers a game's refusal with the game's own sentence.
 * Depends on:     ./runtime, @smg-game/registry, @smg/game-sdk, vitest
 * Used by:        (test run)
 * Spec:           docs/spec/08-admin-settings.md §3
 */
import { GAMES } from '@smg-game/registry';
import type { SettingValue } from '@smg/game-sdk';
import { describe, expect, it } from 'vitest';

import { gameDocuments, gameRules } from './runtime.js';

// A document's values as the settings service hands them to a rule: every key at its default.
function defaultsOf(id: string): Record<string, SettingValue> {
  const defs = gameDocuments()[id] ?? [];
  return Object.fromEntries(defs.map((d) => [d.key, d.default]));
}

describe('gameRules', () => {
  it('has one rule for each installed game, under the same id as its settings document', () => {
    expect(Object.keys(gameRules()).sort()).toEqual(Object.keys(gameDocuments()).sort());
    expect(Object.keys(gameRules()).sort()).toEqual(GAMES.map((g) => `game.${g.id}`).sort());
  });

  it("accepts every game's own defaults", () => {
    for (const [id, rule] of Object.entries(gameRules()))
      expect(rule(defaultsOf(id)), id).toBeNull();
  });

  it("answers a game's refusal with the game's own sentence", () => {
    const id = 'game.guess-the-number';
    const rule = gameRules()[id];
    expect(rule).toBeDefined();
    const values = { ...defaultsOf(id), 'round.rangeLow': 1, 'round.rangeHigh': 9 };
    expect(rule?.(values)).toBe('The highest number must be at least 9 above the lowest.');
    expect(rule?.({ ...values, 'round.rangeHigh': 10 })).toBeNull();
  });

  it('reads only the games it is given', () => {
    const one = GAMES.slice(0, 1);
    expect(Object.keys(gameRules(one))).toEqual(one.map((g) => `game.${g.id}`));
  });
});
