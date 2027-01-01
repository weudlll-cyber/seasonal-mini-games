/**
 * @file   apps/web/src/boards/PlayerBoard.tsx
 * @module web/boards
 * @brief  One board's players: the ranked table, "Show more", and the viewer's neighbourhood.
 *
 * Responsibility: the board as a table with a caption (rank, player linking to the profile,
 *                 points, round wins, solves, matches; the viewer's own row highlighted with
 *                 "(you)" as on the result screen), pages of 50 added by "Show more", and,
 *                 for a signed-in viewer who is not among the rows shown, the rows around
 *                 the viewer from `/me`. An empty board says so in one sentence. Ranks come
 *                 from the server (shared on equal points, wins and solves). A website
 *                 member's Discord steps follow the name (the kit's StepBadges, 07 §7).
 * Depends on:     react, @seasonal/kit/react (useApiGet, StepBadges), @smg/contracts (shapes),
 *                 ../shell/http, ../shell/router, ../shell/session, ./boardsText
 * Used by:        ./LeaderboardPage
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/06-data-model-api-realtime.md §2.6, §3.1
 */
import {
  ActionMessage,
  LoadState,
  Panel,
  Ranking,
  StepBadges,
  useApiGet,
  type RankMore,
  type RankRowBase,
} from '@seasonal/kit/react';
import type {
  LeaderboardPageView,
  LeaderboardPeriodView,
  LeaderboardRowView,
} from '@smg/contracts';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { api } from '../shell/http.js';
import { hrefOf } from '../shell/router.js';
import { useSession } from '../shell/session.js';
import { refusalText, withGame } from './boardsText.js';

// One card of the boards page: its caption is the card's visible title (the kit's Panel, G4) once rows show;
// before that (loading, refusal, empty) the card has only a name.
export function BoardCard(p: {
  readonly name: string;
  readonly title?: string;
  readonly children: ReactNode;
}): ReactElement {
  return p.title === undefined ? (
    <Panel label={p.name} scroll={false}>
      {p.children}
    </Panel>
  ) : (
    <Panel title={p.title} level={2} scroll={false}>
      {p.children}
    </Panel>
  );
}

const COLUMNS = [
  { id: 'player', head: 'Player' },
  { id: 'points', head: 'Points' },
  { id: 'wins', head: 'Wins' },
  { id: 'solves', head: 'Solves' },
  { id: 'matches', head: 'Matches' },
];

interface BoardRow extends RankRowBase {
  readonly r: LeaderboardRowView;
}

function BoardTable(p: {
  readonly caption: string;
  readonly rows: readonly LeaderboardRowView[];
  readonly testId: string;
  readonly more?: RankMore;
}): ReactElement {
  const rows: BoardRow[] = p.rows.map((r) => ({
    key: r.displayName,
    place: r.rank,
    r,
    ...(r.you ? { attrs: { className: 'round-you' } } : {}),
  }));
  const you = p.rows.find((r) => r.you);
  return (
    <BoardCard name="Players" title={p.caption}>
      <Ranking
        form="table"
        label={p.caption}
        data-testid={p.testId}
        rows={rows}
        {...(you === undefined ? {} : { own: you.displayName })}
        scroll={false}
        placeHead="Rank"
        columns={COLUMNS}
        {...(p.more === undefined ? {} : { more: p.more })}
        renderCells={({ r }) => [
          <span key="player">
            <a
              className="player-name"
              title={r.displayName}
              href={hrefOf({ name: 'player', displayName: r.displayName })}
            >
              {r.displayName}
            </a>
            <StepBadges steps={r.steps} />
            {r.you ? ' (you)' : ''}
          </span>,
          r.points,
          r.wins,
          r.solves,
          r.matches,
        ]}
      />
    </BoardCard>
  );
}

interface Pages {
  readonly rows: readonly LeaderboardRowView[];
  readonly next: number | null;
}

// The pages loaded so far; "Show more" appends the next one.
function usePages(periodId: string, game: string | null) {
  const first = useApiGet<LeaderboardPageView>(api, withGame(`/leaderboards/${periodId}`, game));
  const [more, setMore] = useState<Pages | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const shown = more ?? (first.kind === 'ready' ? first.value : null);
  const loadMore = (): void => {
    if (shown?.next == null) return;
    const path = withGame(`/leaderboards/${periodId}?offset=${String(shown.next)}`, game);
    api<LeaderboardPageView>(path).then(
      (page) => {
        setMore({ rows: [...shown.rows, ...page.rows], next: page.next });
        setProblem(null);
      },
      () => {
        setProblem('The next rows did not load. Please try again.');
      },
    );
  };
  const error = first.kind === 'failed' ? first.error : null;
  return { shown, error, problem, loadMore };
}

// The rows around a signed-in viewer; nothing for a guest or a viewer without a row.
function useNeighbourhood(periodId: string, game: string | null): readonly LeaderboardRowView[] {
  const signedIn = useSession().session?.account != null;
  const [rows, setRows] = useState<readonly LeaderboardRowView[]>([]);
  // Not useApiGet: the kit shows nothing for a new path, here the previous rows stay until the answer.
  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    api<{ rows: LeaderboardRowView[] }>(withGame(`/leaderboards/${periodId}/me`, game)).then(
      (r) => {
        if (current) setRows(r.rows);
      },
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [periodId, game, signedIn]);
  return signedIn ? rows : [];
}

export function PlayerBoard({
  period,
  game,
}: {
  readonly period: LeaderboardPeriodView;
  // One game's board, or null for the total over every game (O44).
  readonly game: string | null;
}): ReactElement {
  const { shown, error, problem, loadMore } = usePages(period.id, game);
  const around = useNeighbourhood(period.id, game);
  const card = (body: ReactNode): ReactElement => <BoardCard name="Players">{body}</BoardCard>;
  if (error !== null) return card(<ActionMessage tone="error">{refusalText(error)}</ActionMessage>);
  if (shown === null) return card(<LoadState status="loading" />);
  if (shown.rows.length === 0)
    return card(<p data-testid="board-empty">No points on this board yet.</p>);
  const youShown = shown.rows.some((r) => r.you);
  return (
    <div className="smg-stack">
      <BoardTable
        caption={`Players — ${period.name}`}
        rows={shown.rows}
        testId="board"
        {...(shown.next === null
          ? {}
          : { more: { label: 'Show more', onMore: loadMore, className: 'boards-more' } })}
      />
      {problem === null ? null : <ActionMessage tone="error">{problem}</ActionMessage>}
      {youShown || around.length === 0 ? null : (
        <BoardTable caption="Your place on this board" rows={around} testId="board-around" />
      )}
    </div>
  );
}
