/**
 * @file   games/bomb-defusal/web/index.ts
 * @module games/bomb-defusal/web
 * @brief  The screens of Seasonal Bomb Defusal for the player client.
 *
 * Responsibility: the game's round scene, the bunker, for a player and a spectator (02c §11.1,
 *                 O208), its input row (the scene's bar), its phone info line (the registry's
 *                 contract; the scene layout shows none), its result panel (with the bomb as the
 *                 result room's object, O214 N5), its text and its setting definitions (for the
 *                 forms' labels and help), as one value shaped like the registry's `GameWeb`
 *                 (04 §4.6).
 * Depends on:     @smg-game/bomb-defusal (settings), ./panels, ./ResultPanel, ./text,
 *                 ./WireInput, ./bd.css, ./bunker.css, ./bombArt.css, ./bombSvg.css,
 *                 ./bombMotion.css, ./bunkerRank.css
 * Used by:        games/registry/web
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02c-game-bomb-defusal.md §11, §11.1
 */
import { bdSettings } from '@smg-game/bomb-defusal';

import './bd.css';
import './bunker.css';
import './bombArt.css';
import './bombSvg.css';
import './bombMotion.css';
import './bunkerRank.css';

import { InfoLine, PlayerPanel, SpectatorPanel } from './panels.js';
import { ResultPanel } from './ResultPanel.js';
import { bdText } from './text.js';
import { WireInput } from './WireInput.js';

export const bombDefusalWeb = {
  Player: PlayerPanel,
  Input: WireInput,
  Spectator: SpectatorPanel,
  Line: InfoLine,
  Result: ResultPanel,
  text: bdText,
  settings: bdSettings.defs,
  // The bunker (O208, 02 §12.1): the player's panel is the scene in the stage, the wire row the
  // bar under it.
  layout: 'scene' as const,
  // On a phone the bomb and the input first, the ranking under them (O239).
  phoneRanking: 'below' as const,
  // The bunker, also round "Before the round" (O213 M3).
  room: 'bd-bunker',
  darkRoom: true,
};
