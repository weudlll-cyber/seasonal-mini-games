/**
 * @file   apps/web/src/round/TeamTiles.tsx
 * @module web/round
 * @brief  The team tiles: one small tile per season team with its match points.
 *
 * Responsibility: one tile per season team with its match points and its players in this round,
 *                 shown only when teams play (03 §5), each named "Team Spring" (O52).
 * Depends on:     react, @seasonal/kit/react (SeasonIcon), @smg/contracts, @smg/game-sdk
 *                 (formatNumber), ../season/season (SEASONS, seasonColor, teamName), ./players.css
 * Used by:        ./PlayersPanel, ./round.test
 * Spec:           docs/spec/03-seasonal-specials.md §5
 */
import { SeasonIcon } from '@seasonal/kit/react';
import type { RoundStateView, TeamName } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { CSSProperties, ReactElement } from 'react';

import { SEASONS, seasonColor, teamName } from '../season/season.js';
import './players.css';

export function TeamTiles({
  state,
  points,
}: {
  readonly state: RoundStateView;
  readonly points: readonly { readonly team: TeamName; readonly points: number }[];
}): ReactElement | null {
  if (!state.teamsOn) return null;
  return (
    <section className="round-teams" aria-label="Teams" data-testid="team-tiles">
      {SEASONS.map((team) => {
        const players = state.roster.filter((r) => r.team === team).length;
        const score = points.find((p) => p.team === team)?.points ?? 0;
        return (
          <div
            key={team}
            className="round-team"
            style={{ '--season': seasonColor(team) } as CSSProperties}
          >
            <SeasonIcon season={team} size="1.1rem" />
            <span className="round-team-name">{teamName(team)}</span>
            <strong className="round-team-points">{formatNumber(score)}</strong>
            <span className="sk-visually-hidden">
              {score === 1 ? 'point' : 'points'}, {players} {players === 1 ? 'player' : 'players'}
            </span>
          </div>
        );
      })}
    </section>
  );
}
