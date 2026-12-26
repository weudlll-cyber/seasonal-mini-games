/**
 * @file   apps/web/src/round/resultRules.ts
 * @module web/round
 * @brief  Two small rules the result screens share: the top places and the board result.
 *
 * Responsibility: `TOP_PLACES`, how many places the podium, the placings table and the panel's
 *                 floor show whole (the owner's rule of 2026-12-03), and `isBoardResult`, whether
 *                 a game's result is drawn as a board (its round layout or its `resultLayout`).
 * Depends on:     @smg-game/registry/web (types)
 * Used by:        ./ResultParts, ./ResultScreen, ./ResultStage, ./RoomResult, ./RoundStandings
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { GameWeb } from '@smg-game/registry/web';

export const TOP_PLACES = 3;

export const isBoardResult = (game: GameWeb | null | undefined): boolean =>
  game?.layout === 'board' || game?.resultLayout === 'board';
