/**
 * @file   apps/web/src/match/WaitingArea.tsx
 * @module web/match
 * @brief  The waiting area before a round: the team choice once per match, and who is here.
 *
 * Responsibility: shown before the first round and between rounds (O23): whether the next
 *                 round is set up and who starts it (in a series: that it starts by itself, with
 *                 its round count and pause, ./SeriesStatus); a phased game's own panel for the
 *                 viewer's pre-picks (./GamePrefs); and every player standing as their figure
 *                 (O212 K2), in a team match grouped by team with a "No team yet" group, a player
 *                 who picks walking over (@smg/ui FigureGroups, O213 M3), under it the name (the
 *                 whole name, wrapping, ../round/PlayerName), the team as its icon (its name the
 *                 icon's accessible name and tooltip, "no team yet" a named dash,
 *                 ../season/TeamIcon, T212) and the connection (a dot and "online" or "away").
 *                 Before the round the area is the game's room (its `room`, @smg/ui `.smg-room`,
 *                 O213 M3), without boxes: what is read is plain text on its ground (O214 N6);
 *                 beside a result it is a frameless column. A player picks a team once and keeps it for the match
 *                 (O26): until their first round the area says in two short lines what teams
 *                 are for and shows the four team buttons in one row, the chosen one pressed, in
 *                 its season colour with its icon in the text colour and a check (03 §5);
 *                 afterwards no buttons, and
 *                 beside a result the area holds only the status line and the players. Team
 *                 refusals in plain words. A match without teams (O34) shows no team text,
 *                 buttons or column: the rows hold the name and the connection only. The match
 *                 chat is not part of the area: the match page shows it docked under the waiting
 *                 page (O189), or as a panel of its own beside a result (./MatchPage, T116). The
 *                 area is two parts, what the player does (state, pre-picks, team) and who is
 *                 here, which the waiting page puts side by side (./waiting.css, O190); who is
 *                 here is a RoomPanel (@smg/ui RoomPanel), the kit's "More below" as the box's own border where its rows scroll (O209, round 18).
 * Depends on:     react, @seasonal/kit/react, @smg-game/registry/web, @smg/contracts, @smg/ui,
 *                 ../live/socket, ../round/PlayerName, ../round/roundText, ../season/*,
 *                 ./SeriesStatus, ./GamePrefs
 * Used by:        ./MatchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §2, §4; docs/spec/03-seasonal-specials.md §5
 */
import { SeasonIcon } from '@seasonal/kit/react';
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { MatchDetailsView, TeamName } from '@smg/contracts';
import { FigureGroups, RoomPanel, type FigureGroup, type GroupMember } from '@smg/ui';
import { useState, type CSSProperties, type ReactElement } from 'react';

import { useScrollingBox } from '../components/useScrollingBox.js';
import { intent } from '../live/socket.js';
import { PlayerName } from '../round/PlayerName.js';
import { codeText } from '../round/roundText.js';
import { SEASON_NAMES, SEASONS, seasonColor, teamName } from '../season/season.js';
import { TeamIcon } from '../season/TeamIcon.js';
import { GamePrefs } from './GamePrefs.js';
import { JoinLeave } from './JoinLeave.js';
import { SeriesStatus } from './SeriesStatus.js';

interface Props {
  readonly match: MatchDetailsView;
  // Under the last round's result: the area is about the next round.
  readonly after: boolean;
  // In the result room's docked column: the area ends with its player list (the kit's list area, O295).
  readonly area?: boolean | undefined;
  // The signed-in viewer's player key, to mark their team.
  readonly viewerKey: string | null;
  readonly reload: () => void;
}

function Teams({ match, viewerKey, reload }: Props): ReactElement {
  const [problem, setProblem] = useState<string | null>(null);
  const mine = match.players.find((p) => p.playerKey === viewerKey)?.team ?? null;
  const choose = async (team: TeamName): Promise<void> => {
    const answer = await intent('team.choose', { code: match.code, team });
    setProblem(answer.ok ? null : codeText(answer.code));
    reload();
  };
  return (
    <>
      <div className="match-teams" role="group" aria-label="Season team">
        {SEASONS.map((t) => (
          <button
            key={t}
            type="button"
            className="sk-btn"
            aria-pressed={mine === t}
            style={{ '--season': seasonColor(t) } as CSSProperties}
            onClick={() => void choose(t)}
          >
            <SeasonIcon season={t} size="1rem" mono={mine === t} /> {SEASON_NAMES[t]}
            {mine === t ? (
              <span className="match-team-check" aria-hidden="true">
                ✓
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {problem === null ? null : (
        <p role="alert" className="round-refusal">
          {problem}
        </p>
      )}
    </>
  );
}

type Player = MatchDetailsView['players'][number];

// Under a player's figure: the name, the team as its icon, and the connection apart from it (not
// by colour alone: a filled or a hollow dot, and the word). The figure above is the player's, so
// the name has no bust of its own here.
function MemberLabel(p: {
  readonly player: Player;
  readonly teams: boolean;
  readonly online: boolean;
}): ReactElement {
  return (
    <>
      <PlayerName name={p.player.name} steps={p.player.steps} />{' '}
      {p.teams ? (
        <>
          <TeamIcon team={p.player.team} className="match-player-team" />{' '}
        </>
      ) : null}
      <span className="match-presence" data-online={p.online}>
        <span className="match-dot" aria-hidden="true" /> {p.online ? 'online' : 'away'}
      </span>
    </>
  );
}

// The players standing as figures, in a team match grouped by team (the four, then "No team yet"),
// a player who picks walking over to their team (@smg/ui FigureGroups, O213 M3); without teams
// one group (O34).
function Players({ match, viewerKey }: Props): ReactElement {
  const connected = new Set(match.connected);
  const member = (p: Player, color: string | null): GroupMember => ({
    key: p.playerKey,
    figure: p.figure,
    own: p.playerKey === viewerKey,
    color,
    label: <MemberLabel player={p} teams={match.teamMatch} online={connected.has(p.playerKey)} />,
  });
  const groups: FigureGroup[] = match.teamMatch
    ? [
        ...SEASONS.map((t) => ({
          key: t,
          title: (
            <>
              <SeasonIcon season={t} size="1.1rem" /> {teamName(t)}
            </>
          ),
          members: match.players.filter((p) => p.team === t).map((p) => member(p, seasonColor(t))),
        })),
        {
          key: 'none',
          title: 'No team yet',
          members: match.players.filter((p) => p.team === null).map((p) => member(p, null)),
        },
      ]
    : [{ key: 'all', title: null, members: match.players.map((p) => member(p, null)) }];
  return <FigureGroups groups={groups} testId="match-players" />;
}

// Whether the next round is set up, and who acts now (also ./NextRound's line).
export function stateText(match: MatchDetailsView): string {
  // A series starts its next round by itself after the pause (04 §4.8 rule 7).
  if (match.series?.nextAt != null) {
    return match.youHost
      ? 'The next round starts by itself. Change its settings in the Host menu.'
      : 'The next round starts by itself.';
  }
  if (match.round?.status === 'created') {
    return match.youHost
      ? 'The next round is set up. Start it from the Host menu.'
      : 'The next round is set up. The host starts it soon.';
  }
  return match.youHost
    ? 'Set up the next round from the Host menu.'
    : 'Waiting for the host to start the next round.';
}

// Before the round the area is the game's room (O213 M3); beside a result a frameless column.
const roomOf = (match: MatchDetailsView, after: boolean): string =>
  after ? '' : ` smg-room ${GAME_SCREENS[match.gameId]?.room ?? ''}`;

// A game's room that is dark in both themes tells the kit so (v0.67.2, K232); beside a result the
// area is a frameless column, not the room.
const darkGround = (match: MatchDetailsView, after: boolean): 'dark' | undefined =>
  !after && GAME_SCREENS[match.gameId]?.darkRoom === true ? 'dark' : undefined;

// What teams are for: to a player who picks now, and before the round to a watcher too.
const tellsTeams = (match: MatchDetailsView, after: boolean, choosing: boolean): boolean =>
  choosing || (match.teamMatch && !match.youPlayer && !after);

export function WaitingArea(p: Props): ReactElement {
  const { match } = p;
  // Where a part scrolls inside its column (./waiting.css), it is a Tab stop.
  // ... and says "More below" where its content continues.
  const attachMain = useScrollingBox();
  // The team is chosen once, before the player's first round (O26), in a team match (O34).
  const choosing = match.teamMatch && match.youPlayer && !match.teamLocked;
  const room = roomOf(match, p.after);
  return (
    <section
      className={`sk-panel sk-panel--bare smg-stack match-waiting${room}${p.area === true ? ' sk-list-area' : ''}`}
      aria-labelledby="waiting-title"
      data-testid="waiting-area"
      data-sk-ground={darkGround(match, p.after)}
    >
      {/* Beside a result "Leave match" or "Join match" ends the heading's row (O309). */}
      <div className="match-waiting-head">
        <h2 id="waiting-title">{p.after ? 'Next round' : 'Before the round'}</h2>
        {p.after ? <JoinLeave match={match} reload={p.reload} /> : null}
      </div>
      {/* Two parts a wide waiting page puts side by side (./waiting.css, O190); elsewhere they
          are transparent and the area is one column as before. */}
      <div ref={attachMain} className="match-waiting-main sk-scroll-box">
        <p data-testid="waiting-state">{stateText(match)}</p>
        <SeriesStatus match={match} />
        <GamePrefs match={match} />
        {/* One or two short lines (O213 M3). */}
        {tellsTeams(match, p.after, choosing) ? (
          <p className="match-team-why">
            Pick a season team: in shared rounds the winner’s team gets a point. You keep it all
            match; without a pick you join the smallest team.
          </p>
        ) : null}
        {choosing ? <Teams {...p} /> : null}
      </div>
      {/* A panel with a body that scrolls: "More below" as the box's border while figures lie below (O209). */}
      <RoomPanel
        className="match-waiting-panel"
        bodyClassName="match-waiting-players"
        label="Players"
        head={
          match.teamMatch ? (
            <h3 className="match-players-title">Players</h3>
          ) : (
            <h3 className="match-players-title">
              Players <span className="smg-group-count">{match.players.length}</span>
            </h3>
          )
        }
        rest={p.area}
        floor={p.area === true ? 1 : undefined}
      >
        {/* Over the team groups; a match without teams has one group, its title "Players". */}
        <Players {...p} />
      </RoomPanel>
    </section>
  );
}
