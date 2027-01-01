/**
 * @file   apps/web/src/boards/LeaderboardPage.tsx
 * @module web/boards
 * @brief  The leaderboard: pick a board and a game, see its players and, beside them, its teams.
 *
 * Responsibility: load the boards (all-time first, then the season boards newest first),
 *                 offer them in a picker by name ("Winter 2026"), and show the chosen one —
 *                 the one in the address, else the first — as the player board with the team
 *                 board beside it on wide screens and below it on a phone (./boards.css).
 *                 Choosing a board changes the address, so a board can be linked. A second
 *                 picker shows the total over every game (the default) or one game's board
 *                 (O44, T126).
 * Depends on:     react, @smg/contracts (shapes), ../components/fields, ../shell/router,
 *                 ../lobby/games, ../shell/http, ./PlayerBoard, ./TeamBoard, ./boardsText,
 *                 ./boards.css, ../round/result.css (tables), @seasonal/kit/react (useApiGet)
 * Used by:        ../shell/AppShell
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/06-data-model-api-realtime.md §2.6, §3.1
 */
import { ActionMessage, LoadState, useApiGet } from '@seasonal/kit/react';
import type { LeaderboardPeriodView } from '@smg/contracts';
import { useState, type ReactElement } from 'react';

import { ChoiceField } from '../components/fields.js';
import { useGames } from '../lobby/games.js';
import { api } from '../shell/http.js';
import { OtherPage } from '../shell/OtherPage.js';
import { navigate } from '../shell/router.js';
import { refusalText } from './boardsText.js';
import { PlayerBoard } from './PlayerBoard.js';
import { TeamBoard } from './TeamBoard.js';
import '../round/result.css';
import './boards.css';

// The board picker and the game picker over the two tables.
function Pickers(p: {
  readonly periods: readonly LeaderboardPeriodView[];
  readonly chosen: LeaderboardPeriodView;
  readonly game: string;
  readonly setGame: (game: string) => void;
}): ReactElement {
  const games = useGames();
  return (
    <div className="boards-pickers">
      <ChoiceField
        label="Board"
        value={p.chosen.id}
        options={p.periods.map((x) => ({ value: x.id, label: x.name }))}
        testId="board-picker"
        onChange={(id) => {
          navigate({ name: 'leaderboard', periodId: id });
        }}
      />
      <ChoiceField
        label="Game"
        value={p.game}
        options={[
          { value: '', label: 'All games' },
          ...games.map((g) => ({ value: g.id, label: g.name })),
        ]}
        testId="board-game"
        onChange={p.setGame}
      />
    </div>
  );
}

// A normal page that scrolls as a whole (kit step B, ../shell/OtherPage).
export function LeaderboardPage({ periodId }: { readonly periodId: string | null }): ReactElement {
  return (
    <OtherPage>
      <LeaderboardBody periodId={periodId} />
    </OtherPage>
  );
}

function LeaderboardBody({ periodId }: { readonly periodId: string | null }): ReactElement {
  const boards = useApiGet<{ periods: LeaderboardPeriodView[] }>(api, '/leaderboards');
  // '' is the total over every game.
  const [game, setGame] = useState('');
  const periods = boards.kind === 'ready' ? boards.value.periods : [];
  const chosen = periods.find((p) => p.id === periodId) ?? periods[0] ?? null;
  const filter = game === '' ? null : game;
  return (
    <section className="smg-stack" aria-labelledby="boards-title" data-testid="leaderboard">
      <h1 id="boards-title">Leaderboard</h1>
      {boards.kind === 'failed' ? (
        <ActionMessage tone="error">{refusalText(boards.error)}</ActionMessage>
      ) : null}
      {boards.kind === 'loading' ? <LoadState status="loading" /> : null}
      {boards.kind === 'ready' && chosen === null ? <p>There are no boards yet.</p> : null}
      {chosen === null ? null : (
        <>
          <Pickers periods={periods} chosen={chosen} game={game} setGame={setGame} />
          <div className="boards-grid">
            <PlayerBoard key={`players${chosen.id}${game}`} period={chosen} game={filter} />
            <TeamBoard key={`teams${chosen.id}${game}`} period={chosen} game={filter} />
          </div>
        </>
      )}
    </section>
  );
}
