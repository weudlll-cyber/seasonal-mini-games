/**
 * @file   packages/game-sdk/src/index.ts
 * @module game-sdk
 * @brief  Public entry point of @smg/game-sdk: what every game module and the platform share.
 *
 * Responsibility: the game-module contract (with the `phased` class's plan and result rows),
 *                 range arithmetic, the one number formatter (the clock is the kit's) and name
 *                 order, the random-number types, setting definitions with their checks and the
 *                 platform's round keys (a `phased` game's own among them); free of
 *                 node:crypto, so browser code may import it.
 *                 The DRBG and the commitment are the separate entry @smg/game-sdk/crypto.
 * Depends on:     ./format, ./names, ./module, ./phased, ./phasedSettings, ./range, ./random,
 *                 ./roundSettings, ./settingBundles, ./settings, ./specialSettings, ./web
 * Used by:        packages/domain, packages/contracts, games/*, apps/server, apps/web
 * Spec:           docs/spec/04-software-architecture.md §3, §4
 */
export type {
  Audience,
  ConformanceKit,
  BestGuess,
  Decision,
  DevBot,
  DevPrefs,
  Emitted,
  GameCtx,
  GameEntry,
  GameMeta,
  GameModule,
  GameSettings,
  GameViews,
  PlayerAction,
  RosterPlayer,
  RoundInput,
  Season,
  SecretMode,
  Signal,
  SpecialHooks,
  ViewCtx,
} from './module.js';
export { SEASONS } from './module.js'; // the four season names, the one list
export { formatNumber } from './format.js';
export { compareNames } from './names.js';
export {
  PREFS_SAVE_INTERVAL_MS,
  planIssue,
  type OutcomeRow,
  type PhasedHooks,
  type PhasePlan,
  type PrefsHooks,
  type Series,
} from './phased.js';
export { PHASED_ROUND_SETTINGS, resultHoldMs } from './phasedSettings.js';
export {
  MARK_COLORS,
  MARK_SHAPES,
  markAt,
  marksOf,
  tagOf,
  type MarkShape,
  type PlayerMark,
} from './marks.js';
export { sentinelViews } from './sentinel.js';
export { admin, GAME_ADMIN, host, owner, proposal } from './settingBundles.js';
export { buttonText, closestLabel, NO_GUESSES } from './web.js';
export { inRange, rangeSize, type Range } from './range.js';
export type { Drbg, RoundRng } from './random.js';
export { HEATWAVE_FLOOR_MS, type SpecialTiming } from './specialSettings.js';
export {
  inactivityIssue,
  PLATFORM_ROUND_SETTINGS,
  readPlatformRound,
  type PlatformRoundConfig,
  type PointsTable,
} from './roundSettings.js';
export {
  boundsProblem,
  effectiveBounds,
  resolveSettings,
  settingIssue,
  settingProblem,
  type BoolDef,
  type Bounds,
  type EnumDef,
  type IntDef,
  type IntListDef,
  type NumberDef,
  type RunningEffect,
  type SettingDef,
  type SettingIssue,
  type SettingOverride,
  type SettingStatus,
  type SettingValue,
  type TextDef,
} from './settings.js';
export type {
  ActReply,
  BestLine,
  BestRow,
  FeedLine,
  FieldState,
  GameText,
  GuessAnswer,
  GuessRow,
  GuessSwatch,
  OwnMatchPart,
  PhasedTiming,
  PlayerPanelProps,
  PrefsPanelProps,
  ResultPanelProps,
  SpectatorPanelProps,
  StandingRow,
  Figures,
} from './web.js';
