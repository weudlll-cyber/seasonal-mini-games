/**
 * @file   apps/web/src/match/MatchBody.tsx
 * @module web/match
 * @brief  What the match page shows for a match and its round: the waiting page, the round view or the result.
 *
 * Responsibility: given the match, the round's live state, the viewer's own part and the two things that are
 *                 the page's own (the match chat, the host's menu), chooses the phase (the round view while
 *                 it runs, "loading" while its view is on its way, the last result with the waiting area, or
 *                 the waiting page) and lays it out: alone in focus mode, or in the docked box of a game that
 *                 docks its chat (../match/DockedMatch), with the slim result bar over the result and the
 *                 next round's box beside or inside it. It holds no request and no socket, so the screen
 *                 bench (../bench/BenchPage) draws it from a recording like any other screen; the page
 *                 (./MatchPage) gives it what the hooks loaded.
 * Depends on:     react, @seasonal/kit/react, @smg-game/registry/web, @smg/contracts, ../bench/benchScreens,
 *                 ../live/*, ../lobby/games, ../round/RoundScreen, ./DockedMatch, ./GamePrefs, ./NextRound,
 *                 ./ResultBar, ./WaitingPage
 * Used by:        ./MatchPage, ../bench/BenchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §2, §4, §11; docs/spec/02e-game-mind-games.md §11
 */
import { ScrollBox, useFocusMode, useScrollTabStop } from '@seasonal/kit/react';
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { GameInfoView, MatchDetailsView } from '@smg/contracts';
import type { OwnMatchPart } from '@smg/game-sdk';
import type { ReactElement, ReactNode } from 'react';

import { useBenchMatch } from '../bench/benchScreens.js';
import type { RoundLive } from '../live/useRound.js';
import { gameLook, gameName, useGames } from '../lobby/games.js';
import { RoundScreen } from '../round/RoundScreen.js';
import { DockedMatch } from './DockedMatch.js';
import { roundPrefsOf } from './GamePrefs.js';
import { NextRound } from './NextRound.js';
import { ResultBar } from './ResultBar.js';
import { Side, WaitingPage, type LobbyProps } from './WaitingPage.js';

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

// The rounds a series has played (the one just ended, for the standings' title); null outside one.
const playedOf = (match: MatchDetailsView): number | null => match.series?.played ?? null;

// The docked page's next-round box under the result; its bar starts at the round's end.
const nextBox = (match: MatchDetailsView, live: RoundLive, reload: () => void) => (
  <NextRound match={match} since={live.state?.endedAt ?? null} reload={reload} />
);

// What a docked result holds at its right: Mind Games' next-round box (O97), or for a result room
// the waiting area that stood beside the result ("Next round", the players and their teams,
// joining or leaving; O214 N5), without the chat, which is docked.
function afterNext(lobby: LobbyProps, live: RoundLive): (area: boolean) => ReactElement {
  const { match, refresh } = lobby;
  // `area`: the result holds it as a docked column, ending with its list (the kit's list area).
  return (area) =>
    GAME_SCREENS[match.gameId]?.ownResult === true ? (
      nextBox(match, live, refresh)
    ) : (
      <Side {...lobby} after area={area} />
    );
}

// Where the chat sits in this phase. A game that docks its chat under the round (O97, O109) has
// one chat for the round and the result, with its phone bar's form; docked with a result of its
// own (Seasonal Mind Games) or a result room (O214 N5) the next round's box is in the result
// instead of the waiting area beside it, while the kit's result frame (O109) keeps the waiting
// area beside it, the chat docked under both.
function chatPlace(games: readonly GameInfoView[], gameId: string, phase: Phase) {
  const look = gameLook(games, gameId);
  const docked = look.chatDock && phase !== 'waiting';
  const screens = GAME_SCREENS[gameId];
  // A result room also holds the waiting area when the chat is not docked (no game today), so no part of the
  // result lies outside the room (round 15, rule e); its chat stays in that area.
  const room = screens?.room !== undefined;
  const ownAfter = docked ? screens?.ownResult === true || room : room && phase === 'after';
  return { docked, ownAfter, bar: look.chatBar };
}

export interface MatchBodyProps {
  readonly match: MatchDetailsView;
  readonly live: RoundLive;
  // A phased game's own part of the match (./GamePrefs `useOwnPart`).
  readonly own: OwnMatchPart | undefined;
  // The match chat, or null without one (the provider `none`).
  readonly chat: ReactElement | null;
  // The host's menu and console, or null for everyone else.
  readonly hostMenu: ReactElement | null;
  readonly host: ((close: () => void) => ReactNode) | null;
  readonly refresh: () => void;
}

// The round view alone while a round runs, else the lobby with the last result and the
// waiting area.
export function MatchBody(p: MatchBodyProps): ReactElement {
  const { match, live, own } = p;
  const phase = phaseOf(match, live.state?.status ?? null);
  const { docked, ownAfter, bar } = chatPlace(useGames(), match.gameId, phase);
  useBenchMatch({ match, live, own, phase });
  const lobby = {
    match,
    viewerKey: match.you,
    refresh: p.refresh,
    hostMenu: p.hostMenu,
    chat: docked ? null : p.chat,
  };
  // Mounted only by the phases that show a round (./PhaseBody: live and after).
  const round = (
    <RoundScreen
      live={live}
      gameId={match.gameId}
      viewerKey={match.you}
      host={p.host}
      teamPoints={match.teamStandings}
      standings={match.standings}
      // The chat is in the round view only while the round runs; after it, the waiting
      // area beside the result holds it (one room on the page at a time). Docked, it is
      // neither: ./DockedMatch holds it under both.
      chat={phase === 'live' && !docked ? p.chat : null}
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
    return <WaitingPage {...lobby} chat={p.chat} bar={bar} />;
  }
  const body = (
    <PhaseBody {...lobby} phase={phase} docked={docked} ownAfter={ownAfter} round={round} />
  );
  return docked ? (
    <DockedMatch phase={phase} chat={p.chat} bar={bar}>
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
  // Not docked: the page is its own box in focus mode and the app header is not drawn (O46, K326); docked,
  // `DockedMatch` does it.
  useFocusMode(!p.docked && p.phase !== 'loading', true);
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
