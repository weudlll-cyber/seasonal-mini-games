/**
 * @file   apps/web/src/lobby/Lobby.tsx
 * @module web/lobby
 * @brief  The lobby: open matches, a match by its code, opening a match, and the Quick Test.
 *
 * Responsibility: the public matches in the lobby or running (06 §3.1 `GET /matches`), a field
 *                 to go to a match by its code, each match with its game (O41), for hosts
 *                 (`match.create`) the form that opens a match (./OpenMatch), and in
 *                 development builds the way to the Quick Test, also for hosts only (the
 *                 greeting offers opening a match to them alone), and the lobby's chat room
 *                 (07 §2): the same docked strip as under a match (the kit's `DockedScreen`, the
 *                 low strip in a window under 760 px, the phone's bar with its sheet), so the
 *                 width a third column took goes to the lobby's own columns (O182). The welcome
 *                 box is small (the kit's tokens, no empty space) so the list under it shows a
 *                 match whole in every window (O183); the page is a normal page (kit step B, `otherPage`): as
 *                 high as its content, the window scrolls, no box scrolls inside itself. Signed-out visitors are asked to sign in or register; in
 *                 website mode only to sign in, through the website (O66, ../account/SignIn
 *                 SignInLink).
 * Depends on:     react, @seasonal/kit/react, @smg/contracts, ../account/SignIn,
 *                 ../chat/useRoomChat, ../shell/*, ./OpenMatch, ./games, ./lobby.css
 * Used by:        ../shell/AppShell
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { DockedScreen, LoadState, Panel, useApiGet } from '@seasonal/kit/react';
import type { MatchSummaryView } from '@smg/contracts';
import { Suspense, useState, type ReactElement } from 'react';

import { SignInLink } from '../account/SignIn.js';
import { useRoomChat } from '../chat/useRoomChat.js';
import { useBenchLobby } from '../bench/benchScreens.js';
import { useInHostFrame } from '../embed/hostFrame.js';
import { api } from '../shell/http.js';
import { QuickTestLink } from '../shell/quickTestBuilt.js';
import { hrefOf, navigate } from '../shell/router.js';
import { useSession } from '../shell/session.js';
import { gameName, useGames } from './games.js';
import { OpenMatch } from './OpenMatch.js';
import '@seasonal/kit/dock.css';
import './lobby.css';

const LOBBY = { kind: 'lobby' } as const;

function ByCode(): ReactElement {
  const [code, setCode] = useState('');
  return (
    <form
      className="smg-row"
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ name: 'match', code: code.trim().toUpperCase() });
      }}
    >
      <label htmlFor="match-code">Match code</label>
      <input
        id="match-code"
        className="sk-input"
        maxLength={16}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
        }}
      />
      <button type="submit" className="sk-btn" disabled={code.trim() === ''}>
        Go
      </button>
    </form>
  );
}

// Signed out: how to play. The website has its own registration, so website mode asks only
// for the sign-in.
function SignInLine({ website }: { readonly website: boolean }): ReactElement {
  return website ? (
    <p>
      <SignInLink>Sign in</SignInLink> to play. You can watch any match.
    </p>
  ) : (
    <p>
      <SignInLink>Sign in</SignInLink> or <a href={hrefOf({ name: 'register' })}>register</a> to
      play. You can watch any match.
    </p>
  );
}

// Signed out: the way in; signed in: the welcome, offering to open a match to hosts only.
function Greeting(p: {
  readonly name: string | null;
  readonly host: boolean;
  readonly website: boolean;
}) {
  if (p.name === null) return <SignInLine website={p.website} />;
  return (
    <p>
      Welcome, {p.name}. Join a match below{p.host ? ', or open one' : ''}.
    </p>
  );
}

// The open matches: the kit's Panel, as high as its list (the page scrolls).
function Matches({
  matches,
}: {
  readonly matches: readonly MatchSummaryView[] | null;
}): ReactElement {
  const games = useGames();
  return (
    <Panel className="lobby-matches" title="Matches" level={2} titleId="matches-title">
      {matches === null ? (
        <LoadState status="loading" />
      ) : matches.length === 0 ? (
        <p className="smg-muted">No match is open right now.</p>
      ) : (
        <ul className="smg-stack" data-testid="matches" data-sk-volatile>
          {matches.map((m) => (
            <li key={m.code}>
              <a href={hrefOf({ name: 'match', code: m.code })}>{m.title}</a>{' '}
              <span className="smg-muted" data-testid="match-game-name">
                · {gameName(games, m.gameId)} · {m.status} · up to {m.maxPlayers} players
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// The welcome box, the kit's Panel at level 1 (O183). The Quick Test's link, development builds and hosts only.
function Intro({ dev, host }: { readonly dev: boolean; readonly host: boolean }): ReactElement {
  const { session } = useSession();
  return (
    <Panel className="lobby-intro" title="Seasonal Mini Games" level={1}>
      <div className="lobby-intro-body">
        <Greeting
          name={session?.account?.displayName ?? null}
          host={host}
          website={session?.authMode === 'website'}
        />
        <ByCode />
        {dev && host && QuickTestLink !== null ? (
          <Suspense fallback={null}>
            <QuickTestLink />
          </Suspense>
        ) : null}
      </div>
    </Panel>
  );
}

// The page: what its hooks load (the open matches, the lobby's chat) given to the screen (./LobbyView).
export function Lobby({ dev }: { readonly dev: boolean }): ReactElement {
  const chat = useRoomChat(LOBBY);
  const loaded = useApiGet<{ matches: MatchSummaryView[] }>(api, '/matches');
  // null while loading; a refused load shows the empty list.
  const matches =
    loaded.kind === 'ready' ? loaded.value.matches : loaded.kind === 'failed' ? [] : null;
  return <LobbyView dev={dev} matches={matches} chat={chat} />;
}

// The screen: the welcome box, the open matches and, for a host, the form that opens a match. It holds no request
// and no socket, so the screen bench draws it from a recording (../bench/benchMounts).
export function LobbyView(p: {
  readonly dev: boolean;
  // null while the list loads.
  readonly matches: readonly MatchSummaryView[] | null;
  readonly chat: ReactElement | null;
}): ReactElement {
  const { can } = useSession();
  const { dev, chat } = p;
  // A host's frame has no app shell: its page stays as high as its content and is not sized (K325).
  const inHostFrame = useInHostFrame();
  // Opening a match, and the Quick Test that opens one, are for hosts (`match.create`).
  const host = can('match.create');
  useBenchLobby({ matches: p.matches, dev, host });
  // Without a chat (the provider `none`) there is no dock; the page still follows the keyboard.
  const dock =
    chat === null ? { withoutChat: true as const } : { chat, bar: 'line' as const, callId: null };
  return (
    <div className="page-docked" data-testid="lobby">
      <DockedScreen {...dock} markPage={!inHostFrame} otherPage>
        <div className={host ? 'lobby-page lobby-page--host' : 'lobby-page'}>
          <div className="lobby-column">
            <Intro dev={dev} host={host} />
            <Matches matches={p.matches} />
          </div>
          {host ? <OpenMatch /> : null}
        </div>
      </DockedScreen>
    </div>
  );
}
