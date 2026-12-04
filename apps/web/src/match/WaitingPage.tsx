/**
 * @file   apps/web/src/match/WaitingPage.tsx
 * @module web/match
 * @brief  A match's waiting page: the head, the waiting area, and the match chat docked under them.
 *
 * Responsibility: before the first round and while the next is set up (02 §2): the match head
 *                 (title, game, code and status, the host menu), joining or leaving and the
 *                 waiting area (./WaitingArea). The page keeps the app header. A game that docks its
 *                 chat (O97) has it as the strip under the page, as under the round and the result
 *                 (./DockedMatch, `phase` 'waiting', O189); another game's chat is a panel of its
 *                 own under the area, on a phone behind a "Chat" button (../round/RoundChat, T116),
 *                 also beside the last result (`Side`, used by ./MatchPage).
 * Depends on:     react, @smg/contracts, ../lobby/games, ../round/RoundChat, ./DockedMatch,
 *                 ./JoinLeave, ./WaitingArea
 * Used by:        ./MatchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/07-integration.md §2
 */
import type { MatchDetailsView } from '@smg/contracts';
import type { ReactElement } from 'react';

import { gameName, useGames } from '../lobby/games.js';
import { RoundChat } from '../round/RoundChat.js';
import { DockedMatch } from './DockedMatch.js';
import { JoinLeave } from './JoinLeave.js';
import { WaitingArea } from './WaitingArea.js';

export interface LobbyProps {
  readonly match: MatchDetailsView;
  readonly viewerKey: string | null;
  readonly refresh: () => void;
  readonly hostMenu: ReactElement;
  // The match chat, a panel under the waiting area (07 §2), or null without a chat (or docked).
  readonly chat: ReactElement | null;
}

// "Before the round" or "Next round" with the players, and under it the chat as a panel of
// its own (on a phone behind its "Chat" button, ../round/RoundChat, T116).
export function Side(p: LobbyProps & { readonly after: boolean }): ReactElement {
  return (
    <div className="match-side">
      <div className="match-side-main">
        <JoinLeave match={p.match} reload={p.refresh} />
        <WaitingArea match={p.match} viewerKey={p.viewerKey} after={p.after} reload={p.refresh} />
      </div>
      <RoundChat chat={p.chat} />
    </div>
  );
}

// The match head with the host menu, then the waiting area with joining. `docked`: the page's test
// id is on the docked box around it (./DockedMatch).
function LobbyView(p: LobbyProps & { readonly docked: boolean }): ReactElement {
  const { match } = p;
  const games = useGames();
  return (
    <div className="smg-stack match-lobby" {...(p.docked ? {} : { 'data-testid': 'match' })}>
      <header className="match-head">
        <h1>{match.title}</h1>
        <span className="sk-chip" data-testid="match-game">
          {gameName(games, match.gameId)}
        </span>
        <span className="sk-chip" data-sk-volatile>
          Code {match.code} · {match.status}
        </span>
        {p.hostMenu}
      </header>
      <Side {...p} after={false} />
    </div>
  );
}

// The waiting page; with `dock` the chat is the docked strip under it, in the same box the round
// and the result use, so the chat keeps its room and its draft from the waiting page into the round.
export function WaitingPage(
  p: LobbyProps & {
    readonly dock: { readonly chat: ReactElement | null; readonly bar: 'field' | 'line' } | null;
  },
): ReactElement {
  const page = <LobbyView {...p} docked={p.dock !== null} />;
  return p.dock === null ? (
    page
  ) : (
    <DockedMatch phase="waiting" chat={p.dock.chat} bar={p.dock.bar}>
      {page}
    </DockedMatch>
  );
}
