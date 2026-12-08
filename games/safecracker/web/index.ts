/**
 * @file   games/safecracker/web/index.ts
 * @module games/safecracker/web
 * @brief  The screens of Seasonal Safecracker for the player client.
 *
 * Responsibility: the game's round scene, the vault, for a player and a spectator (O208), its
 *                 input row (the digit boxes, the bar under the scene), its phone info line (the
 *                 registry's contract; the scene layout shows none), its result panel and the
 *                 podium's backdrop (./Stage, O213 M4), its text
 *                 and its setting definitions (for the forms' labels and help), as one `GameWeb`
 *                 line for the registry's web half (04 §4.6), and the game's styles.
 * Depends on:     @smg-game/safecracker (settings), ./Board, ./CodeInput, ./ResultPanel, ./Stage,
 *                 ./text, ./sc.css, ./vault.css, ./vaultParts.css
 * Used by:        games/registry/web
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02b-game-safecracker.md §10, §10.1
 */
import { scSettings } from '@smg-game/safecracker';

import { InfoLine, PlayerPanel, SpectatorPanel } from './Board.js';
import { CodeInput } from './CodeInput.js';
import { ResultPanel } from './ResultPanel.js';
import { Stage } from './Stage.js';
import { safecrackerText } from './text.js';

import './sc.css';
import './vault.css';
import './vaultParts.css';

export const safecrackerWeb = {
  Player: PlayerPanel,
  Input: CodeInput,
  Spectator: SpectatorPanel,
  Line: InfoLine,
  Result: ResultPanel,
  text: safecrackerText,
  settings: scSettings.defs,
  // The vault (O208, 02 §12.1): the player's panel is the scene in the stage, the input row the
  // bar under it.
  layout: 'scene' as const,
  // The vault, also round "Before the round" (O213 M3).
  room: 'sc-vault-room',
  // The open safe door behind the result's podium (O213 M4).
  Stage,
};
