/**
 * @file   apps/web/src/shell/quickTestSettings.tsx
 * @module web/shell
 * @brief  The Quick Test's settings: which it offers for the chosen game, and the request body.
 *
 * Responsibility: the round settings every game's Quick Test shows and its starting values,
 *                 the inactivity limit and warning as in every round setup (O75), the chosen
 *                 game's own host settings after them (O41), their fields through the host
 *                 form's own `Field` (with the server's sentence under a refused one, O74) and
 *                 the game's word on them, as in the host form (`gameFieldState`, T344),
 *                 the keys the form shows, and the body of `POST /dev/quicktest` with the
 *                 game's settings, the inactivity pair and a phased game's hold before the
 *                 result by key (DECISIONS T121, T384) and, for a summer round, Heatwave's step
 *                 and interval (O63, T208). Where ./QuickTest is built (development and the local
 *                 preview's build).
 * Depends on:     react, @smg/contracts, @smg/game-sdk (definitions), @smg-game/registry/web,
 *                 ../match/roundFields
 * Used by:        ./QuickTest
 * Spec:           docs/spec/11-roadmap.md (phase 1 Quick Test); docs/spec/09-testing-strategy.md §1, §4
 */
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { SeasonName } from '@smg/contracts';
import {
  PHASED_ROUND_SETTINGS,
  PLATFORM_ROUND_SETTINGS,
  type FieldState,
  type SettingDef,
  type SettingValue,
} from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { Field, gameFieldState, seasonalDefs, type FormProblems } from '../match/roundFields.js';

// The round settings the Quick Test offers for every game, in the form's order; the chosen
// game's own host settings follow (O41). Its own starting values where they differ.
// The form places them in three groups: before the season, after it, then the rest.
export const BEFORE_SEASON = ['round.secretMode'] as const;
export const AFTER_SEASON = ['round.feedbackVisibility'] as const;
export const AFTER_BOTS = ['round.cooldownS', 'round.countdownS'] as const;
export const KEYS = [...BEFORE_SEASON, ...AFTER_SEASON, ...AFTER_BOTS] as const;
export const START: Readonly<Record<string, SettingValue>> = {
  'round.secretMode': 'shared',
  'round.feedbackVisibility': 'full',
  'round.cooldownS': 5,
  'round.rangeLow': 1,
  'round.rangeHigh': 100,
  'round.rangeVisible': true,
  'round.comments': true,
};
// The inactivity limit and its warning, offered wherever a round is set up (O75); the form
// sends them by key, starting from the definitions' defaults.
export const INACTIVITY_KEYS = ['round.inactivityLimitS', 'round.inactivityWarnS'] as const;
// A phased game's own platform key, the hold before the result (T384); the server leaves it
// out for a guess game, as it leaves the inactivity pair out for a phased one.
export const PHASED_KEYS = PHASED_ROUND_SETTINGS.map((d) => d.key);

// The definitions of a game's round: the platform's keys, then the game's own.
export const defsOf = (gameId: string): readonly SettingDef[] => [
  ...PLATFORM_ROUND_SETTINGS,
  ...PHASED_ROUND_SETTINGS,
  ...(GAME_SCREENS[gameId]?.settings ?? []),
];

// The game's own settings a host chooses, besides the ones the form shows for every game.
export const gameKeysOf = (gameId: string): readonly string[] =>
  (GAME_SCREENS[gameId]?.settings ?? [])
    .filter((d) => d.hostChooses && !(KEYS as readonly string[]).includes(d.key))
    .map((d) => d.key);

export interface Extra {
  readonly gameId: string;
  readonly seedText: string;
  readonly season: SeasonName | '';
  readonly bots: number;
  readonly fast: boolean;
  readonly lobby: boolean;
  readonly teamMatch: boolean;
}

export type Values = Readonly<Record<string, SettingValue>>;

// Every setting the form shows for this game and season, for a refusal's field (O74).
export const shownKeysOf = (extra: Extra): readonly string[] => [
  ...KEYS,
  ...INACTIVITY_KEYS,
  ...PHASED_KEYS,
  ...gameKeysOf(extra.gameId),
  ...(extra.season === 'summer' ? seasonalDefs(defsOf(extra.gameId)).map((d) => d.key) : []),
];

export function SettingFields(p: {
  readonly keys: readonly string[];
  readonly defs: readonly SettingDef[];
  readonly values: Values;
  readonly set: (key: string, v: SettingValue) => void;
  readonly problems: FormProblems['fields'];
  // The game's word on how one of its fields shows now (T335, T344).
  readonly fieldState?: ((key: string) => FieldState | null) | undefined;
}): ReactElement {
  return (
    <>
      {p.keys.map((key) => {
        const def = p.defs.find((d) => d.key === key);
        return def === undefined ? null : (
          <Field
            key={key}
            def={def}
            value={p.values[key] ?? def.default}
            problem={p.problems[key]}
            state={p.fieldState?.(key)}
            set={(v) => {
              p.set(key, v);
            }}
          />
        );
      })}
    </>
  );
}

// The form's values with each setting's default where the form has none yet: what the
// game's rules about its fields read (a Quick Test is always a match's first round, T344).
export function fieldStateFor(gameId: string, values: Values) {
  const defaults = Object.fromEntries(defsOf(gameId).map((d) => [d.key, d.default]));
  return gameFieldState(gameId, { ...defaults, ...values }, true);
}

// The request body: the server's Quick Test names the common fields; the game's own settings
// go by key (T121).
export function bodyOf(values: Values, extra: Extra) {
  const defs = defsOf(extra.gameId);
  const valueOf = (key: string) => values[key] ?? defs.find((d) => d.key === key)?.default;
  return {
    gameId: extra.gameId,
    mode: valueOf('round.secretMode'),
    visibility: valueOf('round.feedbackVisibility'),
    cooldownS: valueOf('round.cooldownS'),
    // The intro screen as long as in a normal round: the setting's default unless changed.
    countdownS: valueOf('round.countdownS'),
    settings: {
      ...Object.fromEntries(gameKeysOf(extra.gameId).map((key) => [key, valueOf(key)])),
      // The inactivity limit and warning, the round's own (O75).
      ...Object.fromEntries(INACTIVITY_KEYS.map((key) => [key, valueOf(key)])),
      // A phased game's hold before the result (T384).
      ...Object.fromEntries(PHASED_KEYS.map((key) => [key, valueOf(key)])),
      // Heatwave's step and interval for a summer round (O63, T208).
      ...(extra.season === 'summer'
        ? Object.fromEntries(seasonalDefs(defs).map((d) => [d.key, valueOf(d.key)]))
        : {}),
    },
    bots: extra.bots,
    fast: extra.fast,
    lobby: extra.lobby,
    teamMatch: extra.teamMatch,
    ...(extra.seedText.trim() === '' ? {} : { seedText: extra.seedText }),
    ...(extra.season === '' ? {} : { season: extra.season }),
  };
}
