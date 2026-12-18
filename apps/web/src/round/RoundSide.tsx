/**
 * @file   apps/web/src/round/RoundSide.tsx
 * @module web/round
 * @brief  The round's players: every player's colour, the team tiles and the Players panel.
 *
 * Responsibility: a player's colour, used by the dots of the round's list: their season
 *                 team's when teams play, else one of the four season colours by roster
 *                 order, so it comes from the existing tokens. The team tiles: one small tile
 *                 per season team with its match points and its players in this round, shown
 *                 only when teams play (03 §5), each named "Team Spring" (O52). The focus
 *                 mode's Players panel (O46) holds the tiles and the round's players with
 *                 colour, bust (the player's figure, O212 K2), name (one line, at least its first
 *                 ten characters, then an ellipsis: K177, O292; ./PlayerName `kept`, with another player's Discord steps, 07 §7),
 *                 team under the heading "Team" as its icon alone (its name the accessible name
 *                 and tooltip, ../season/TeamIcon, T212) and number of guesses; in a game with player
 *                 tags the player's marker and tag in place of the dot (O62). In individual
 *                 mode on a desktop the info column's Others panel (T260): the round's other
 *                 players, one row each with marker, name, guesses and "solved" once they
 *                 found their own secret or "timed out" once out of the round for inactivity
 *                 (O71), all from the roster the server sends (O54: this
 *                 round only), the rows that fit whole, then "+N more", which opens the
 *                 Players panel (the kit's `useWholeItems`, O110); a phone keeps the one "Others" line
 *                 (./OthersLine).
 * Depends on:     react, @smg/contracts, @smg/game-sdk (formatNumber), ../season/* (teamName, TeamIcon),
 *                 ./PlayerName, ./players.css, @seasonal/kit/react
 * Used by:        ./RoundScreen, ./RoundBody, ./FocusShell, ./GuessLine, ./InfoParts,
 *                 ./InputRow, ./OthersLine, ./ResultScreen, ./ClosestToWinning
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/03-seasonal-specials.md §5
 */
import { SeasonIcon, useWholeItems } from '@seasonal/kit/react';
import type { RoundStateView, TeamName } from '@smg/contracts';
import { formatNumber, type PlayerMark } from '@smg/game-sdk';
import { PlayerMark as PlayerMarkView } from '@smg/ui';
import type { CSSProperties, ReactElement } from 'react';

import { SEASONS, seasonColor, teamName } from '../season/season.js';
import { TeamIcon } from '../season/TeamIcon.js';
import { figureOf, PlayerName } from './PlayerName.js';
import './players.css';

// A player's colour: their team's when teams play, else a season colour by roster order.
export function playerColor(state: RoundStateView, key: string): string {
  const row = state.roster.findIndex((r) => r.playerKey === key);
  const team = state.roster[row]?.team ?? null;
  if (state.teamsOn && team !== null) return seasonColor(team);
  return seasonColor(SEASONS[Math.max(0, row) % SEASONS.length] ?? 'spring');
}

// Every roster player's colour by key, for a game that draws players beyond the list (T125).
export const colorsOf = (state: RoundStateView): Readonly<Record<string, string>> =>
  Object.fromEntries(state.roster.map((r) => [r.playerKey, playerColor(state, r.playerKey)]));

// "1 guess", "8 guesses": the Players panel, the Others panel and the round's lists.
export const guessCount = (n: number): string => `${String(n)} ${n === 1 ? 'guess' : 'guesses'}`;

// A player's dot in their list colour, or their marker and tag in a game with player tags.
function Marker(p: {
  readonly state: RoundStateView;
  readonly playerKey: string;
  readonly mark: PlayerMark | undefined;
}): ReactElement {
  if (p.mark !== undefined) return <PlayerMarkView mark={p.mark} />;
  return (
    <span
      className="round-dot"
      aria-hidden="true"
      style={{ '--dot': playerColor(p.state, p.playerKey) } as CSSProperties}
    />
  );
}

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
            <Marker state={state} playerKey={r.playerKey} mark={p.marks?.[r.playerKey]} />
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

// Individual mode on a desktop (T260): the other players of this round in the info column,
// in roster order; null when the viewer plays alone. Each name with its Discord steps through
// ./PlayerName, as in the Players panel (07 §7).
export function OthersPanel(p: {
  readonly state: RoundStateView;
  readonly viewerKey: string | null;
  readonly marks?: Readonly<Record<string, PlayerMark>> | undefined;
  // Opens the Players panel, where every player stands (the rows past the panel's room).
  readonly onMore?: (() => void) | undefined;
}): ReactElement | null {
  const { state } = p;
  const others = state.roster.filter((r) => r.playerKey !== p.viewerKey);
  const fit = useWholeItems();
  if (others.length === 0) return null;
  return (
    <section className="sk-panel round-others" aria-label="Other players">
      <h2 className="round-others-title">Other players</h2>
      {/* Rows that show whole, then "+N more" (the kit's `useWholeItems`); no list element, as the
          count line is a button of the box. */}
      <div ref={fit} className="round-player-list" data-testid="others-panel">
        {others.map((r) => (
          <div key={r.playerKey} className="round-player-row">
            <Marker state={state} playerKey={r.playerKey} mark={p.marks?.[r.playerKey]} />
            <PlayerName
              name={state.names[r.playerKey] ?? r.playerKey}
              steps={state.steps?.[r.playerKey]}
              kept
            />
            <span className="round-player-guesses">{guessCount(r.guesses)}</span>
            {/* The server's word that this player found their secret or is out of time (the
                roster's flags, O71). */}
            <span className="round-player-solved">
              {r.solved ? 'solved' : r.timedOut ? 'timed out' : null}
            </span>
          </div>
        ))}
        <button
          type="button"
          className="round-log-more round-others-more"
          onClick={p.onMore}
          data-sk-more-line="+{n} more"
        />
      </div>
    </section>
  );
}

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
