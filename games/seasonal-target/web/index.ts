/**
 * @file   games/seasonal-target/web/index.ts
 * @module games/seasonal-target/web
 * @brief  The screens of Seasonal Target for the player client.
 *
 * Responsibility: the game's round scene, the target room, for a player and a spectator (O208),
 *                 its input (the tile grid with its selection, drawn into the room's board, and
 *                 the bar under the scene), the phone's info line (the registry's contract; the
 *                 scene layout shows none), the result panel, its text and its setting
 *                 definitions, as one object shaped like the registry's `GameWeb` (04 §4.6).
 * Depends on:     @smg-game/seasonal-target (settings), ./GridLines, ./PlayerPanel, ./TargetInput,
 *                 ./SpectatorPanel, ./ResultPanel, ./text, ./st.css, ./tiles.css, ./heat.css
 * Used by:        games/registry/web
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02d-game-seasonal-target.md §11, §11.1
 */
import { stSettings } from '@smg-game/seasonal-target';

import { InfoLine } from './GridLines.js';
import { PlayerPanel } from './PlayerPanel.js';
import { ResultPanel } from './ResultPanel.js';
import { SpectatorPanel } from './SpectatorPanel.js';
import { TargetInput } from './TargetInput.js';
import { stText } from './text.js';
import './st.css';
import './tiles.css';
import './heat.css';

export const seasonalTargetWeb = {
  Player: PlayerPanel,
  Input: TargetInput,
  Spectator: SpectatorPanel,
  Line: InfoLine,
  Result: ResultPanel,
  text: stText,
  settings: stSettings.defs,
  // The target room (O208, 02 §12.1): the player's panel is the scene in the stage, and the
  // input, the bar under it, draws the grid into the room's board (./slot).
  layout: 'scene' as const,
  // The board's room, also round "Before the round" (O213 M3).
  room: 'st-room',
  // A short phone: "Log (N)" at the input bar's end, which has the room (02d §11.1, O209).
  logInBar: true as const,
  // The result keeps its board: the grid gets the result's free height (T123).
  resultLayout: 'board' as const,
  // 20 players or more: the list, the Players panel and the grid name each by tag (O62).
  playerTags: true as const,
};
