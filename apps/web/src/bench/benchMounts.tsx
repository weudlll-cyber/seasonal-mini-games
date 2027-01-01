/**
 * @file   apps/web/src/bench/benchMounts.tsx
 * @module web/bench
 * @brief  The mounts of the screens around a match (K319): a recording in, the screen's element out.
 *
 * Responsibility: the kit's `ScreenMount` for each screen the played match records besides the round
 *                 (./benchScreens): `waiting`, `pause`, `result-room`, `result-own` and `result` are the match page's
 *                 body (../match/MatchBody) and `match-over` its summary, each in the shell's own frame (header, main
 *                 box, build badge) with the stores it reads seeded from the recording (the games list, the viewer's
 *                 session) and no request, no socket and no chat: the page is told there is none, as the live proof
 *                 does (e2e/bench.spec).
 * Depends on:     react, @smg/contracts, ./benchScreens (BenchMatchProps), ./redaction, ../lobby/games,
 *                 ../match/MatchBody, ../match/MatchSummary, ../shell/*
 * Used by:        ./BenchPage
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { ReactElement } from 'react';

import { AccountPage } from '../account/AccountPage.js';
import { LobbyView } from '../lobby/Lobby.js';
import { seedClockOffset } from '../live/socket.js';
import { seedGames } from '../lobby/games.js';
import { MatchBody } from '../match/MatchBody.js';
import { MatchSummary } from '../match/MatchSummary.js';
import { ShellFrame } from '../shell/AppShell.js';
import { StaticSession, type SessionInfo } from '../shell/session.js';
import { QUICK_TEST_BUILT } from '../shell/quickTestBuilt.js';
import { boardsScreen, profileScreen } from './benchBoards.js';
import { accountDeletedScreen, registerScreen, signInScreen, verifyScreen } from './benchPages.js';
import type { BenchAccountProps, BenchLobbyProps, BenchMatchProps } from './benchScreens.js';
import { restored, unscrubbed } from './redaction.js';

export interface Recording {
  readonly version: number;
  readonly screen: string;
  readonly props: unknown;
  readonly state: { readonly now: number };
}

export type Mount = (recording: Recording) => ReactElement;

export function problem(text: string): ReactElement {
  return <p data-sk-bench-error="">{text}</p>;
}

// Nobody is signed in where the recording holds no session.
const SIGNED_OUT: SessionInfo = {
  signedIn: false,
  kind: null,
  account: null,
  permissions: [],
  csrfToken: null,
  authMode: 'local',
  signInPath: null,
};

// The match page's body, as `useBenchMatch` published it, in the shell's frame.
function matchScreen(recording: Recording, summary: boolean): ReactElement {
  const p = unscrubbed(recording.props) as BenchMatchProps;
  // The games list is read from a store the page fills once; the recording's list is what it holds.
  seedGames(p.games);
  // The countdowns show nothing until the page has measured the server's clock. The recording's `now` is the server's
  // time already (`serverNow`, ./benchProbe) and the bench page's clock stands at it, so the measure that was added
  // to the page's time then is none now: the offset is 0 where the recording holds one (adding it again set the
  // countdown as far ahead as the live page's offset, as much as seconds), and none where it holds none.
  seedClockOffset(p.clockOffset == null ? null : 0);
  const state = p.state === null ? null : restored(p.state);
  const none = (): void => undefined;
  return (
    <StaticSession session={p.session ?? SIGNED_OUT}>
      <ShellFrame route={{ name: 'match', code: p.match.code }} dev={QUICK_TEST_BUILT}>
        {summary ? (
          <MatchSummary match={p.match} viewerKey={p.match.you} />
        ) : (
          <MatchBody
            match={p.match}
            live={{ state, feed: p.feed, reload: () => Promise.resolve() }}
            own={
              p.own === null ? undefined : { ...p.own, save: () => Promise.resolve({ ok: true }) }
            }
            chat={null}
            hostMenu={null}
            host={null}
            refresh={none}
          />
        )}
      </ShellFrame>
    </StaticSession>
  );
}

// The lobby (for a host with the form that opens a match) and the account page, as published, in the shell's frame.
function lobbyScreen(recording: Recording): ReactElement {
  const p = unscrubbed(recording.props) as BenchLobbyProps;
  seedGames(p.games);
  return (
    <StaticSession session={p.session ?? SIGNED_OUT}>
      <ShellFrame route={{ name: 'lobby' }} dev={QUICK_TEST_BUILT}>
        <LobbyView dev={p.dev} matches={p.matches} chat={null} />
      </ShellFrame>
    </StaticSession>
  );
}

function accountScreen(recording: Recording): ReactElement {
  const p = unscrubbed(recording.props) as BenchAccountProps;
  return (
    <StaticSession session={p.session ?? SIGNED_OUT}>
      <ShellFrame route={{ name: 'account' }} dev={QUICK_TEST_BUILT}>
        <AccountPage />
      </ShellFrame>
    </StaticSession>
  );
}

export const MATCH_MOUNTS: Readonly<Record<string, Mount>> = {
  lobby: lobbyScreen,
  start: lobbyScreen,
  account: accountScreen,
  boards: boardsScreen,
  profile: profileScreen,
  'sign-in': signInScreen,
  register: registerScreen,
  'account-deleted': accountDeletedScreen,
  verify: verifyScreen,
  waiting: (recording) => matchScreen(recording, false),
  pause: (recording) => matchScreen(recording, false),
  'result-room': (recording) => matchScreen(recording, false),
  'result-own': (recording) => matchScreen(recording, false),
  result: (recording) => matchScreen(recording, false),
  'match-over': (recording) => matchScreen(recording, true),
};
