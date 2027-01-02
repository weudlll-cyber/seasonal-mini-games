/**
 * @file   apps/web/src/bench/benchBoards.tsx
 * @module web/bench
 * @brief  The bench's mount of the leaderboard page: a recording in, the page drawn from its answers.
 *
 * Responsibility: the boards page and a player's profile read what the server answers it (the boards, a board's rows, the viewer's place,
 *                 the teams), so its recording holds those answers (`calls`, each a path after /api/v1 and a body) and
 *                 the viewer's session and the games list the page's stores hold. The mount answers every call of the
 *                 page from them (a call with no answer is 404) and draws the same `LeaderboardPage` in the shell's
 *                 frame, as the live page does. The recording is written by hand from the shapes of
 *                 `LeaderboardPageView` and `TeamLeagueRowView` (no played match shows the boards).
 * Depends on:     react, @smg/contracts, ./redaction, ../boards/LeaderboardPage,
 *                 ../lobby/games, ../shell/*
 * Used by:        ./benchMounts
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { GameInfoView } from '@smg/contracts';
import type { ReactElement } from 'react';

import { LeaderboardPage } from '../boards/LeaderboardPage.js';
import { ProfilePage } from '../boards/ProfilePage.js';
import { seedGames } from '../lobby/games.js';
import { ShellFrame, type ShellRoute } from '../shell/AppShell.js';
import { QUICK_TEST_BUILT } from '../shell/quickTestBuilt.js';
import { StaticSession, type SessionInfo } from '../shell/session.js';
import { unscrubbed } from './redaction.js';

// What a recording of the boards page holds: the viewer, the games, the board shown and the page's answers.
interface BenchBoardsProps {
  readonly session: SessionInfo;
  readonly games: readonly GameInfoView[];
  readonly periodId: string | null;
  readonly calls: readonly { readonly path: string; readonly body: unknown }[];
}

// A page's answers, as a recording holds them.
export interface BenchCalls {
  readonly calls: BenchBoardsProps['calls'];
}

// The path of a call after /api/v1, query included.
const pathOf = (input: RequestInfo | URL): string => {
  let url: string;
  if (typeof input === 'string') url = input;
  else url = input instanceof URL ? input.href : input.url;
  return url.replace(/^.*\/api\/v1\//, '');
};

// Answers every call of the page from the recording; a call with no answer is 404.
function answerFrom(calls: BenchBoardsProps['calls']): void {
  const table = new Map(calls.map((call) => [call.path, call.body]));
  window.fetch = (input) => {
    const body = table.get(pathOf(input));
    return Promise.resolve(
      new Response(JSON.stringify(body ?? { code: 'NOT_FOUND' }), {
        status: body === undefined ? 404 : 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
  };
}

export function framed(
  p: Omit<BenchBoardsProps, 'periodId'>,
  route: ShellRoute,
  page: ReactElement,
): ReactElement {
  seedGames(p.games);
  answerFrom(p.calls);
  return (
    <StaticSession session={p.session}>
      <ShellFrame route={route} dev={QUICK_TEST_BUILT}>
        {page}
      </ShellFrame>
    </StaticSession>
  );
}

export function boardsScreen(recording: { readonly props: unknown }): ReactElement {
  const p = unscrubbed(recording.props) as BenchBoardsProps;
  return framed(
    p,
    { name: 'leaderboard', periodId: p.periodId },
    <LeaderboardPage periodId={p.periodId} />,
  );
}

// A player's profile: the recording names the player (`player`) instead of a board.
export function profileScreen(recording: { readonly props: unknown }): ReactElement {
  const p = unscrubbed(recording.props) as Omit<BenchBoardsProps, 'periodId'> & {
    readonly player: string;
  };
  return framed(
    p,
    { name: 'player', displayName: p.player },
    <ProfilePage displayName={p.player} />,
  );
}
