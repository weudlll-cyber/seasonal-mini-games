/**
 * @file   apps/web/src/bench/benchBoards.tsx
 * @module web/bench
 * @brief  The bench's mount of the leaderboard page: a recording in, the page drawn from its answers.
 *
 * Responsibility: the boards page reads what the server answers it (the boards, a board's rows, the viewer's place,
 *                 the teams), so its recording holds those answers (`calls`, each a path after /api/v1 and a body) and
 *                 the viewer's session and the games list the page's stores hold. The mount answers every call of the
 *                 page from them (a call with no answer is 404) and draws the same `LeaderboardPage` in the shell's
 *                 frame, as the live page does. The recording is written by hand from the shapes of
 *                 `LeaderboardPageView` and `TeamLeagueRowView` (no played match shows the boards).
 * Depends on:     react, @smg/contracts, ./benchMounts (Mount), ./redaction, ../boards/LeaderboardPage,
 *                 ../lobby/games, ../shell/*
 * Used by:        ./benchMounts
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { GameInfoView } from '@smg/contracts';
import type { ReactElement } from 'react';

import { LeaderboardPage } from '../boards/LeaderboardPage.js';
import { seedGames } from '../lobby/games.js';
import { ShellFrame } from '../shell/AppShell.js';
import { QUICK_TEST_BUILT } from '../shell/quickTestBuilt.js';
import { StaticSession, type SessionInfo } from '../shell/session.js';
import type { Recording } from './benchMounts.js';
import { unscrubbed } from './redaction.js';

// What a recording of the boards page holds: the viewer, the games, the board shown and the page's answers.
export interface BenchBoardsProps {
  readonly session: SessionInfo;
  readonly games: readonly GameInfoView[];
  readonly periodId: string | null;
  readonly calls: readonly { readonly path: string; readonly body: unknown }[];
}

// The path of a call after /api/v1, query included.
const pathOf = (input: RequestInfo | URL): string => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  return url.replace(/^.*\/api\/v1\//, '');
};

export function boardsScreen(recording: Recording): ReactElement {
  const p = unscrubbed(recording.props) as BenchBoardsProps;
  seedGames(p.games);
  const table = new Map(p.calls.map((call) => [call.path, call.body]));
  window.fetch = (input) => {
    const body = table.get(pathOf(input));
    return Promise.resolve(
      new Response(JSON.stringify(body ?? { code: 'NOT_FOUND' }), {
        status: body === undefined ? 404 : 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
  };
  return (
    <StaticSession session={p.session}>
      <ShellFrame route={{ name: 'leaderboard', periodId: p.periodId }} dev={QUICK_TEST_BUILT}>
        <LeaderboardPage periodId={p.periodId} />
      </ShellFrame>
    </StaticSession>
  );
}
