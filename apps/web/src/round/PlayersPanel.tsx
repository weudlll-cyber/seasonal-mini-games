/**
 * @file   apps/web/src/round/PlayersPanel.tsx
 * @module web/round
 * @brief  The focus mode's Players panel: the team tiles and every player of the round.
 *
 * Responsibility: the Players panel (O46) holds the team tiles (./TeamTiles) with their match
 *                 points when teams play, and the round's players with colour, bust (the
 *                 player's figure, O212 K2), name (one line, at least its first ten characters,
 *                 then an ellipsis: K177, O292; ./PlayerName `kept`, with another player's
 *                 Discord steps, 07 §7), team under the heading "Team" as its icon alone (its
 *                 name the accessible name and tooltip, ../season/TeamIcon, T212) and number of
 *                 guesses; in a game with player tags the player's marker and tag in place of
 *                 the dot (O62). The viewer comes first as "You".
 * Depends on:     react, @smg/contracts, @smg/game-sdk (PlayerMark), ../season/TeamIcon,
 *                 ./PlayerMarker, ./PlayerName, ./TeamTiles, ./roundText (guessCount), ./players.css
 * Used by:        ./FocusShell, ./longNames.test, ./tags.test
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/03-seasonal-specials.md §5
 */
import type { RoundStateView, TeamName } from '@smg/contracts';
import type { PlayerMark } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { TeamIcon } from '../season/TeamIcon.js';
import { PlayerMarker } from './PlayerMarker.js';
import { figureOf, PlayerName } from './PlayerName.js';
import { guessCount } from './roundText.js';
import { TeamTiles } from './TeamTiles.js';
import './players.css';

// The Players panel (O46): the team tiles with their match points when teams play, then every
// player of the round with their colour, team and guesses, the viewer first as "You".
export function PlayersPanelBody(p: {
  readonly state: RoundStateView;
  readonly points: readonly { readonly team: TeamName; readonly points: number }[];
  readonly viewerKey: string | null;
  // A game with player tags: each player's marker and tag in place of the dot (O62).
  readonly marks?: Readonly<Record<string, PlayerMark>> | undefined;
}): ReactElement {
  const { state } = p;
  const rows = [...state.roster].sort(
    (a, b) => Number(b.playerKey === p.viewerKey) - Number(a.playerKey === p.viewerKey),
  );
  return (
    <div className="round-players" data-testid="players-panel">
      <TeamTiles state={state} points={p.points} />
      {/* A phased round lists a player only once the feed shows their entry (04 §4.8): until then the panel says so. */}
      {rows.length === 0 ? <p className="smg-muted">No players to show yet.</p> : null}
      <ul
        className="round-player-list"
        aria-label="Players in this round"
        data-teams={state.teamsOn}
      >
        {/* The team column's heading; a screen reader hears each icon's name instead. */}
        {state.teamsOn ? (
          <li className="round-player-head" aria-hidden="true">
            <span /> <span /> <span>Team</span> <span />
          </li>
        ) : null}
        {rows.map((r) => (
          <li key={r.playerKey} data-own={r.playerKey === p.viewerKey}>
            <PlayerMarker state={state} playerKey={r.playerKey} mark={p.marks?.[r.playerKey]} />
            {/* The viewer's own row says "You", without steps; others show theirs (07 §7). */}
            {r.playerKey === p.viewerKey ? (
              <PlayerName name="You" figure={figureOf(state.figures, r.playerKey)} />
            ) : (
              <PlayerName
                name={state.names[r.playerKey] ?? r.playerKey}
                steps={state.steps?.[r.playerKey]}
                figure={figureOf(state.figures, r.playerKey)}
                kept
              />
            )}
            {state.teamsOn ? (
              <TeamIcon team={r.team} className="round-player-team" size="0.9rem" />
            ) : null}
            {/* A phased round's roster has no counts: they would show switches (04 §4.8). */}
            {state.plan === undefined ? (
              <span className="round-player-guesses">{guessCount(r.guesses)}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
