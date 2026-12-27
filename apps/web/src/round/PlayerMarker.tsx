/**
 * @file   apps/web/src/round/PlayerMarker.tsx
 * @module web/round
 * @brief  A player's colour in the round and the dot or tag that shows it.
 *
 * Responsibility: a player's colour: their season team's when teams play, else one of the four
 *                 season colours by roster order, so it comes from the existing tokens. The marker
 *                 beside a name: the dot in that colour, or in a game with player tags the
 *                 player's marker and tag in place of the dot (O62).
 * Depends on:     react, @smg/contracts (RoundStateView), @smg/game-sdk (PlayerMark), @smg/ui
 *                 (PlayerMark view), ../season/season (SEASONS, seasonColor), ./players.css
 * Used by:        ./PlayersPanel, ./OthersPanel, ./RoundScreen, ./RoundBody, ./GuessLine,
 *                 ./InfoParts, ./InputRow, ./ResultPieces, ./ResultStage, ./ClosestToWinning
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/03-seasonal-specials.md §5
 */
import type { RoundStateView } from '@smg/contracts';
import type { PlayerMark } from '@smg/game-sdk';
import { PlayerMark as PlayerMarkView } from '@smg/ui';
import type { CSSProperties, ReactElement } from 'react';

import { SEASONS, seasonColor } from '../season/season.js';
import './players.css';

// A player's colour: their team's when teams play, else a season colour by roster order.
export function playerColor(state: RoundStateView, key: string): string {
  const row = state.roster.findIndex((r) => r.playerKey === key);
  const team = state.roster[row]?.team ?? null;
  if (state.teamsOn && team !== null) return seasonColor(team);
  return seasonColor(SEASONS[Math.max(0, row) % SEASONS.length] ?? 'spring');
}

// Every roster player's colour by key, for a game that draws players beyond the list (T125).
export const colorsOf = (state: RoundStateView): Readonly<Record<string, string>> =>
  Object.fromEntries(state.roster.map((r) => [r.playerKey, playerColor(state, r.playerKey)]));

// A player's dot in their list colour, or their marker and tag in a game with player tags.
export function PlayerMarker(p: {
  readonly state: RoundStateView;
  readonly playerKey: string;
  readonly mark: PlayerMark | undefined;
}): ReactElement {
  if (p.mark !== undefined) return <PlayerMarkView mark={p.mark} />;
  return (
    <span
      className="round-dot"
      aria-hidden="true"
      style={{ '--dot': playerColor(p.state, p.playerKey) } as CSSProperties}
    />
  );
}
