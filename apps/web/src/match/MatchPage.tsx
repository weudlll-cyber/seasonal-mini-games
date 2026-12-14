/**
 * @file   apps/web/src/match/MatchPage.tsx
 * @module web/match
 * @brief  One match: its players and teams, joining and leaving, the host's console and the round.
 *
 * Responsibility: from the countdown to the end, the round view alone in focus mode, filling
 *                 the screen without the app header (O46; O16: the host gets the same view and
 *                 plays along; the host's controls and the match chat are panels from its bar,
 *                 ../round/FocusShell). The result keeps the app header hidden: the slim
 *                 result bar (./ResultBar) over the result, the next round's box and the chat
 *                 beside it on a desktop and under it on a phone (T145, replacing T128), one
 *                 screen whose area under the bar scrolls, never the page (O111), with the
 *                 kit's "More below" since its scrollbar shows only under the pointer (O213 M2). A game
 *                 that docks its chat (O97, O109) has it under the round and the result instead
 *                 (./DockedMatch); with a result of its own (Seasonal Mind Games) the next
 *                 round's box is in that result, else the waiting area stays beside it.
 *                 Otherwise
 *                 the waiting page of 02 §2 (./WaitingPage): title, the match's game (O41), code
 *                 and status with the host menu; join or leave; the waiting area with the team
 *                 picker and the players (./WaitingArea, O23), with the chat docked under the page
 *                 for every game, as under the lobby (O189), also while the next round is only
 *                 set up; beside the last result of a game that does not dock its chat the waiting
 *                 area stays beside it with the chat as a panel of its own (07 §2, T116). A player who joins during a round
 *                 watches it and plays from the next one. The host's last round settings are
 *                 kept here, so the next round's form is prefilled whichever layout made them;
 *                 without them, the last round's season and halving (T209) and its inactivity
 *                 limit and warning (O75, `keptOf`).
 *                 A closed or aborted match shows its summary (./MatchSummary, O27).
 * Depends on:     react, @seasonal/kit/react, @smg/contracts, ../chat/*, ../live/*, ../shell/*, ./HostMenu,
 *                 ./MatchSummary, ./ResultBar, ./WaitingArea, ../round/RoundChat, ../round/RoundScreen,
 *                 ../round/roundText, ../lobby/games, ./match.css, ./matchWaiting.css
 * Used by:        ../shell/AppShell
 * Spec:           docs/spec/02-game-guess-the-number.md §2, §4, §11; docs/spec/03-seasonal-specials.md §5
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { GameInfoView, MatchDetailsView } from '@smg/contracts';
import { useState, type ReactElement } from 'react';

import { useRoomChat } from '../chat/useRoomChat.js';
import { useMatch } from '../live/useMatch.js';
import { useRound, type RoundLive } from '../live/useRound.js';
import { chatBarOf, docksChat, gameName, useGameList, useGames } from '../lobby/games.js';
import { RoundScreen } from '../round/RoundScreen.js';
import { DockedMatch } from './DockedMatch.js';
import { HostConsole, HostMenu, hosts, type Values } from './HostMenu.js';
import { roundPrefsOf, useOwnPart } from './GamePrefs.js';
import { MatchSummary } from './MatchSummary.js';
import { NextRound } from './NextRound.js';
import { ResultBar } from './ResultBar.js';
import { Side, WaitingPage, type LobbyProps } from './WaitingPage.js';
import { keptOf } from './roundFields.js';
import './match.css';
import './matchWaiting.css';
import './waiting.css';

// The round view takes the page from the countdown; a round only set up waits in the lobby.
const LIVE = new Set(['countdown', 'open']);
// A finished round's result stays above (or beside) the waiting area until the next one.
const DONE = new Set(['ended', 'aborted']);

type Phase = 'live' | 'loading' | 'after' | 'waiting';

// What the match page shows: the round view, "loading" while a round's view is on its way
// (no waiting area meanwhile), the last result with the waiting area, or the waiting area.
function phaseOf(match: MatchDetailsView, status: string | null): Phase {
  if (status === null) return match.round === null ? 'waiting' : 'loading';
  if (LIVE.has(status)) return 'live';
  return DONE.has(status) ? 'after' : 'waiting';
}

export function MatchPage({ code }: { readonly code: string }): ReactElement {
  const { match, missing, reload } = useMatch(code);
  const live = useRound(match?.round?.id ?? null);
  // Whether the game docks its chat decides the page's layout: shown only once that is known, so
  // the round view is not built a second time under a finger.
  const { settled } = useGameList();
  if (missing)
    return (
      <section className="sk-panel">
        <h1>No such match</h1>
        <p>Check the code and try again.</p>
      </section>
    );
  if (match === null || !settled) return <p className="smg-muted">Loading the match…</p>;
  // An ended match stays readable at its address as its summary (O27).
  if (match.ended !== null) return <MatchSummary match={match} viewerKey={match.you} />;
  return <MatchView match={match} live={live} reload={reload} />;
}

// The next round's form values: the host's last ones; before the host's form made a round here
// (a Quick Test's first round), the last round's (T209, O75).
const keptValues = (last: Values | null, live: RoundLive, gameId: string): Values | null =>
  last ?? (live.state === null ? null : keptOf(live.state, GAME_SCREENS[gameId]));

// The next round's form values the host menu holds: the host's last ones, else the last round's.
function useKept(live: RoundLive, gameId: string) {
  const [last, setLast] = useState<Values | null>(null);
  return { last: keptValues(last, live, gameId), setLast };
}

// The rounds a series has played (the one just ended, for the standings' title); null outside one.
const playedOf = (match: MatchDetailsView): number | null => match.series?.played ?? null;

// The docked page's next-round box under the result; its bar starts at the round's end.
const nextBox = (match: MatchDetailsView, live: RoundLive, reload: () => void) => (
  <NextRound match={match} since={live.state?.endedAt ?? null} reload={reload} />
);

// What a docked result holds at its right: Mind Games' next-round box (O97), or for a result room
// the waiting area that stood beside the result ("Next round", the players and their teams,
// joining or leaving; O214 N5), without the chat, which is docked.
function afterNext(lobby: LobbyProps, live: RoundLive): ReactElement {
  const { match, refresh } = lobby;
  return GAME_SCREENS[match.gameId]?.ownResult === true ? (
    nextBox(match, live, refresh)
  ) : (
    <Side {...lobby} after />
  );
}

// Where the chat sits in this phase. A game that docks its chat under the round (O97, O109) has
// one chat for the round and the result, with its phone bar's form; docked with a result of its
// own (Seasonal Mind Games) or a result room (O214 N5) the next round's box is in the result
// instead of the waiting area beside it, while the kit's result frame (O109) keeps the waiting
// area beside it, the chat docked under both.
function chatPlace(games: readonly GameInfoView[], gameId: string, phase: Phase) {
  const docked = docksChat(games, gameId) && phase !== 'waiting';
  const screens = GAME_SCREENS[gameId];
  // A result room also holds the waiting area when the chat is not docked (Seasonal Target), so no part of the
  // result lies outside the room (round 15, rule e); its chat stays in that area.
  const room = screens?.room !== undefined;
  const ownAfter = docked ? screens?.ownResult === true || room : room && phase === 'after';
  return { docked, ownAfter, bar: chatBarOf(games, gameId) };
}

// A result shows standings only from a match loaded after its round ended: the round's state
// arrives before the match's, whose standings would be the ones from before the round.
function standingsShown(
  match: MatchDetailsView,
  phase: ReturnType<typeof phaseOf>,
): MatchDetailsView['standings'] {
  return phase !== 'after' || DONE.has(match.round?.status ?? '') ? match.standings : [];
}

// The round view alone while a round runs, else the lobby with the last result and the
// waiting area.
function MatchView(p: {
  readonly match: MatchDetailsView;
  readonly live: RoundLive;
  readonly reload: () => Promise<void>;
}): ReactElement {
  const { match, live } = p;
  const refresh = (): void => {
    void p.reload();
    void live.reload();
  };
  const status = live.state?.status ?? null;
  const chat = useRoomChat({ kind: 'match', code: match.code });
  const own = useOwnPart(match, p.reload);
  const menu = { match, roundStatus: status, reload: refresh, ...useKept(live, match.gameId) };
  const hostMenu = <HostMenu {...menu} />;
  const phase = phaseOf(match, status);
  const { docked, ownAfter, bar } = chatPlace(useGames(), match.gameId, phase);
  const lobby = {
    match,
    viewerKey: match.you,
    refresh,
    hostMenu,
    chat: docked ? null : chat,
  };
  // Mounted only by the phases that show a round (./PhaseBody: live and after).
  const round = (
    <RoundScreen
      live={live}
      gameId={match.gameId}
      viewerKey={match.you}
      host={hosts(match) ? (close) => <HostConsole {...menu} close={close} /> : null}
      teamPoints={match.teamStandings}
      standings={standingsShown(match, phase)}
      // The chat is in the round view only while the round runs; after it, the waiting
      // area beside the result holds it (one room on the page at a time). Docked, it is
      // neither: ./DockedMatch holds it under both.
      chat={phase === 'live' && !docked ? chat : null}
      own={own}
      // A player's pre-picks for the later rounds, from the round bar (O117).
      prefs={roundPrefsOf(match, own)}
      // Docked with its own result, the next round's box goes beside the standings (O97); a
      // result room holds the waiting area at its right (O214 N5).
      next={ownAfter ? afterNext(lobby, live) : undefined}
      roundNo={playedOf(match)}
    />
  );
  if (phase === 'waiting') {
    return <WaitingPage {...lobby} chat={chat} bar={bar} />;
  }
  const body = (
    <PhaseBody {...lobby} phase={phase} docked={docked} ownAfter={ownAfter} round={round} />
  );
  return docked ? (
    <DockedMatch phase={phase} chat={chat} bar={bar}>
      {body}
    </DockedMatch>
  ) : (
    body
  );
}

// The page in a phase other than waiting. The page's one test id and the focus mode's class
// go on its outermost box, ./DockedMatch's when docked (the loading line is in no focus mode).
function PhaseBody(
  p: LobbyProps & {
    readonly phase: 'live' | 'loading' | 'after';
    readonly docked: boolean;
    readonly ownAfter: boolean;
    readonly round: ReactElement;
  },
): ReactElement {
  const outer = (className: string, focus = true) =>
    p.docked
      ? { className }
      : { className: focus ? `${className} focus-mode` : className, 'data-testid': 'match' };
  // A running round in focus mode: one screen, no app header (O46, T128).
  if (p.phase === 'live') {
    return <div {...outer(p.docked ? 'match-live' : 'match-live one-screen')}>{p.round}</div>;
  }
  if (p.phase === 'loading') return <p {...outer('smg-muted', false)}>Loading the round…</p>;
  // The result is one screen too (O111): the page never scrolls, its area under the bar does.
  return (
    <AfterView
      {...p}
      outer={outer(p.docked ? 'match-result-page' : 'match-result-page one-screen')}
    />
  );
}

// A finished round: the slim bar instead of the app header (T145), the result's first part
// on one screen, the next round's box and the chat beside it on a desktop, under it on a
// phone, where the page scrolls.
function AfterView(
  p: LobbyProps & {
    readonly round: ReactElement | null;
    // The box's class and, outside the docked page, the page's test id.
    readonly outer: { readonly className: string };
    // Docked with the game's own result (O97): no column beside it; its next-round box is in
    // the result. Otherwise the waiting area beside it, without the chat when it is docked.
    readonly ownAfter: boolean;
  },
): ReactElement {
  const games = useGames();
  // The area under the bar scrolls on a desktop (./docked.css); its scrollbar shows only under
  // the pointer (O213 M2), so it is the kit's box with "More below" and a Tab stop while it does.
  const scrolls = useScrollTabStop(undefined, 'Round result');
  return (
    <div {...p.outer}>
      <ResultBar
        title={p.match.title}
        game={gameName(games, p.match.gameId)}
        code={p.match.code}
        host={p.hostMenu}
      />
      <ScrollBox
        boxRef={scrolls}
        className={p.ownAfter ? 'match-after match-after--docked' : 'match-after'}
      >
        {p.round}
        {p.ownAfter ? null : <Side {...p} after />}
      </ScrollBox>
    </div>
  );
}
