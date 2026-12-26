/**
 * @file   games/guess-the-number/src/index.ts
 * @module games/guess-the-number
 * @brief  Public entry point of @smg-game/guess-the-number: the module and its types.
 *
 * Responsibility: export, for the registry, the GameModule, its conformance kit and its
 *                 development bot; for its screens and tests, the types they name and the guess
 *                 engine's tiers with their words (the screens may not import the engine
 *                 themselves). Nothing here is imported by platform packages.
 * Depends on:     @smg/guess-engine (tiers), ./conformance, ./devBot, ./module, ./rules,
 *                 ./secrets, ./settings, ./state, ./views
 * Used by:        games/registry, games/guess-the-number/web
 * Spec:           docs/spec/04-software-architecture.md §4.6
 */
export { gtnConformance } from './conformance.js';
export { gtnDevBot } from './devBot.js';
export { guessTheNumber } from './module.js';
export { GUESS_LIMIT, type GtnCode, type GuessAction } from './rules.js';
export type { Secrets } from './secrets.js';
export { gtnSettings, type GtnConfig, type Visibility } from './settings.js';
export type { GtnEvent, GtnState } from './state.js';
export type { PlayerView, ResultView, SpectatorView } from './views.js';
// The closeness ladder and its words, for the studio's heat bars (02 §12.1): the screens may
// not import the guess engine themselves (04 §3).
export { TIER_WORDS, TIERS } from '@smg/guess-engine';
