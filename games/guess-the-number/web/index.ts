/**
 * @file   games/guess-the-number/web/index.ts
 * @module games/guess-the-number/web
 * @brief  The screens of Guess The Number for the player client.
 *
 * Responsibility: the game's round scene, the studio, for a player and a spectator (O208), its
 *                 input row, its phone info line (the registry's contract; the scene layout
 *                 shows none), its result panel and the podium's backdrop (./Stage, O213 M4),
 *                 its text and its setting definitions (for the
 *                 forms' labels and help), as one `GameWeb` line for the registry's web half
 *                 (04 §4.6), like the other four games'.
 * Depends on:     @smg-game/guess-the-number (settings), ./InfoLine, ./PlayerPanel,
 *                 ./SpectatorPanel, ./ResultPanel, ./Stage, ./text, ./gtn.css, ./studio.css,
 *                 ./studioLists.css, ./studioFit.css
 * Used by:        games/registry/web
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02-game-guess-the-number.md §12, §12.1
 */
import { gtnSettings } from '@smg-game/guess-the-number';

import { InfoLine } from './InfoLine.js';
import { GuessInput, PlayerPanel } from './PlayerPanel.js';
import { ResultPanel } from './ResultPanel.js';
import { SpectatorPanel } from './SpectatorPanel.js';
import { Stage } from './Stage.js';
import { gtnText } from './text.js';

import './gtn.css';
import './studio.css';
import './studioLists.css';
import './studioFit.css';

export const gtnWeb = {
  Player: PlayerPanel,
  Input: GuessInput,
  Spectator: SpectatorPanel,
  Line: InfoLine,
  Result: ResultPanel,
  text: gtnText,
  // The game's own setting definitions (labels and help), for the client's forms.
  settings: gtnSettings.defs,
  // The studio scene (O208, 02 §12.1), its room also round "Before the round" (O213 M3).
  layout: 'scene' as const,
  room: 'gtn-studio',
  darkRoom: true,
  // The spotlights on the winner behind the result's podium (O213 M4).
  Stage,
};
