/**
 * @file   games/guess-the-number/web/index.ts
 * @module games/guess-the-number/web
 * @brief  The screens of Guess The Number for the player client.
 *
 * Responsibility: the game's round scene, the studio, for a player and a spectator (O208), its
 *                 input row, its phone info line (the registry's contract; the scene layout
 *                 shows none), its result panel and the podium's backdrop (./Stage, O213 M4),
 *                 its text and its setting definitions (for the
 *                 forms' labels and help), for one line in the registry's web half (04 §4.6).
 * Depends on:     @smg-game/guess-the-number (settings), ./InfoLine, ./PlayerPanel,
 *                 ./SpectatorPanel, ./ResultPanel, ./Stage, ./text, ./gtn.css, ./studio.css,
 *                 ./studioLists.css, ./studioFit.css
 * Used by:        games/registry/web
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02-game-guess-the-number.md §12, §12.1
 */
import { gtnSettings } from '@smg-game/guess-the-number';

import './gtn.css';
import './studio.css';
import './studioLists.css';
import './studioFit.css';

// The game's own setting definitions (labels and help), for the client's forms.
export const gtnSettingDefs = gtnSettings.defs;

export { InfoLine } from './InfoLine.js';
export { GuessInput, PlayerPanel } from './PlayerPanel.js';
export { ResultPanel } from './ResultPanel.js';
export { SpectatorPanel } from './SpectatorPanel.js';
export { Stage } from './Stage.js';
export { gtnText } from './text.js';
