/**
 * @file   apps/web/src/round/ResultTeams.tsx
 * @module web/round
 * @brief  The result's team line and team result.
 *
 * Responsibility: one team line for the result's first part ("Team Spring wins the round (+1
 *                 team point)", "No team wins this round."); the team result below, each team's
 *                 team points named as such, so they read apart from player points. Nothing
 *                 where no teams played.
 * Depends on:     react, @smg/contracts, @smg/game-sdk (formatNumber), @seasonal/kit/react
 *                 (SeasonIcon), ../season/season
 * Used by:        ./ResultScreen, ./RoomResult, ../match/MatchSummary (points)
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/03-seasonal-specials.md §5
 */
import { SeasonIcon } from '@seasonal/kit/react';
import type { RoundStateView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { teamName } from '../season/season.js';

// "1 team point", "3 team points": the number with its noun, pluralised.
export const points = (n: number, what: string): string =>
  `${formatNumber(n)} ${what}${n === 1 ? '' : 's'}`;

// The first part's one team line, when teams played.
function teamLine(state: RoundStateView): string | null {
  const teams = state.teams ?? [];
  if (teams.length === 0) return null;
  const won = teams.find((t) => t.won);
  if (won === undefined) return 'No team wins this round.';
  return `${teamName(won.team)} wins the round (+${points(won.points, 'team point')})`;
}

export function TeamLine({ state }: { readonly state: RoundStateView }): ReactElement | null {
  const line = teamLine(state);
  return line === null ? null : (
    <p className="round-team-line" data-testid="team-line">
      {line}
    </p>
  );
}

export function Teams({ state }: { readonly state: RoundStateView }): ReactElement | null {
  const teams = state.teams ?? [];
  if (teams.length === 0) return null;
  return (
    <section aria-labelledby="teams-title">
      <h2 id="teams-title">Team result</h2>
      <ul className="round-teams-result" data-testid="team-result">
        {teams.map((t) => (
          <li key={t.team}>
            <SeasonIcon season={t.team} size="1rem" /> {teamName(t.team)}:{' '}
            {points(t.points, 'team point')}
            {t.won ? ' — the winner’s team' : ''} ({points(t.members, 'player')})
          </li>
        ))}
      </ul>
    </section>
  );
}
