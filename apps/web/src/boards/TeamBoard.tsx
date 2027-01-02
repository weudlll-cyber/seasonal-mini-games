/**
 * @file   apps/web/src/boards/TeamBoard.tsx
 * @module web/boards
 * @brief  One board's season teams: rank, team with its icon, points and round wins.
 *
 * Responsibility: the team league of a board as a table beside the player board (below it
 *                 on a phone, ./boards.css), drawn by the kit's Ranking in a Panel whose title is the
 *                 table's caption; each team by its season icon and name, so colour
 *                 never carries the meaning alone. An empty league says so in one sentence.
 * Depends on:     react, @seasonal/kit/react (useApiGet, Ranking), @smg/contracts (shapes), ../season/*,
 *                 ../components/fields, ../shell/http, ./boardsText, ./PlayerBoard (BoardCard)
 * Used by:        ./LeaderboardPage
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/03-seasonal-specials.md §5, §6
 */
import {
  ActionMessage,
  LoadState,
  Ranking,
  SeasonIcon,
  useApiGet,
  type RankRowBase,
} from '@seasonal/kit/react';
import type { LeaderboardPeriodView, TeamLeagueRowView } from '@smg/contracts';
import type { ReactElement, ReactNode } from 'react';

import { teamName } from '../season/season.js';
import { api } from '../shell/http.js';
import { refusalText, withGame } from './boardsText.js';
import { BoardCard } from './PlayerBoard.js';

interface TeamRow extends RankRowBase {
  readonly r: TeamLeagueRowView;
}

const COLUMNS = [
  { id: 'team', head: 'Team' },
  { id: 'points', head: 'Points' },
  { id: 'wins', head: 'Wins' },
];

export function TeamBoard({
  period,
  game,
}: {
  readonly period: LeaderboardPeriodView;
  readonly game: string | null;
}): ReactElement {
  const teams = useApiGet<{ rows: TeamLeagueRowView[] }>(
    api,
    withGame(`/leaderboards/${period.id}/teams`, game),
  );
  const card = (body: ReactNode): ReactElement => <BoardCard name="Teams">{body}</BoardCard>;
  if (teams.kind === 'failed')
    return card(<ActionMessage tone="error">{refusalText(teams.error)}</ActionMessage>);
  if (teams.kind !== 'ready') return card(<LoadState status="loading" />);
  const { rows } = teams.value;
  if (rows.length === 0) return card(<p>No team points on this board yet.</p>);
  const caption = `Teams — ${period.name}`;
  const ranked: TeamRow[] = rows.map((r) => ({ key: r.team, place: r.rank, r }));
  return (
    <BoardCard name="Teams" title={caption}>
      <Ranking
        form="table"
        label={caption}
        data-testid="team-board"
        rows={ranked}
        scroll={false}
        placeHead="Rank"
        columns={COLUMNS}
        renderCells={({ r }) => [
          <span key="team">
            {/* The icon's name is the team's: it is read out once, the text is for the eye. */}
            <SeasonIcon season={r.team} size="1rem" />{' '}
            <span aria-hidden="true">{teamName(r.team)}</span>
          </span>,
          r.points,
          r.wins,
        ]}
      />
    </BoardCard>
  );
}
