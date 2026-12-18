/**
 * @file   apps/web/src/match/WaitingPage.tsx
 * @module web/match
 * @brief  A match's waiting page: the head, the waiting area, and the match chat docked under them.
 *
 * Responsibility: before the first round and while the next is set up (02 §2): the match head
 *                 (title, game, code and status, joining or leaving, the host menu, in one row)
 *                 and the waiting area (./WaitingArea). The page keeps the app header, and every game has
 *                 the chat as the strip under it, as under the lobby and, for a game that docks its
 *                 chat (O97), the round and the result (./DockedMatch, `phase` 'waiting', O189).
 *                 `Side` is also the column beside the last result, with a game's own chat panel
 *                 (../round/RoundChat, T116; used by ./MatchPage), or, docked, the right column
 *                 inside a result room (../round/RoomResult, O214 N5).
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
export function Side(
  p: LobbyProps & { readonly after: boolean; readonly area?: boolean },
): ReactElement {
  return (
    <div className={p.area === true ? 'match-side sk-list-area' : 'match-side'}>
      <div className="match-side-main">
        {/* Beside a result the button is the column's first row; on the waiting page the head has it. */}
        {p.after ? <JoinLeave match={p.match} reload={p.refresh} /> : null}
        <WaitingArea
          match={p.match}
          viewerKey={p.viewerKey}
          after={p.after}
          area={p.area}
          reload={p.refresh}
        />
      </div>
      <RoundChat chat={p.chat} />
    </div>
  );
}

// The match head with the host menu, then the waiting area with joining; the chat is the docked
// strip under the page, in the same box the round and the result use, so it keeps its room and its
// draft from the waiting page into the round (./DockedMatch, `phase` waiting, O189).
export function WaitingPage(p: LobbyProps & { readonly bar: 'field' | 'line' }): ReactElement {
  const { match } = p;
  const games = useGames();
  return (
    <DockedMatch phase="waiting" chat={p.chat} bar={p.bar}>
      <div className="smg-stack match-lobby">
        <header className="match-head">
          <h1>{match.title}</h1>
          <span className="sk-chip" data-testid="match-game">
            {gameName(games, match.gameId)}
          </span>
          <span className="sk-chip" data-sk-volatile>
            Code {match.code} · {match.status}
          </span>
          {/* "Join match" or "Leave match" in the head row, not a row of its own (O192). */}
          <JoinLeave match={match} reload={p.refresh} />
          {p.hostMenu}
        </header>
        <Side {...p} chat={null} after={false} />
      </div>
    </DockedMatch>
  );
}
