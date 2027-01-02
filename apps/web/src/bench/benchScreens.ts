/**
 * @file   apps/web/src/bench/benchScreens.ts
 * @module web/bench
 * @brief  The screens of a match and of the pages around it, as the bench reads them from the page (K319).
 *
 * Responsibility: one hook for each family of screens publishes what the screen is given and the stores it reads
 *                 (the games list, the viewer's session) under the screen's name (./benchProbe `useBenchScreen`):
 *                 the match page's `waiting`, `pause`, `result-room`, `result-own` and `result` (the round view
 *                 itself is `round`, ./benchProbe `useBenchRound`). The viewer's session goes in as who they are
 *                 and what they may do (never the account's id or the CSRF token). Nothing is published in a
 *                 production build.
 * Depends on:     @smg-game/registry/web, @smg/contracts, @smg/game-sdk (types), ./benchProbe, ./redaction,
 *                 ../live/useRound (types), ../lobby/games, ../shell/session
 * Used by:        ../match/MatchBody, ./BenchPage
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { GameInfoView, MatchDetailsView, MatchSummaryView } from '@smg/contracts';
import type { OwnMatchPart } from '@smg/game-sdk';

import { useClockOffset } from '../live/socket.js';
import type { RoundLive } from '../live/useRound.js';
import { useGames } from '../lobby/games.js';
import { useSessionOrNull, type SessionInfo } from '../shell/session.js';
import { useBenchScreen } from './benchProbe.js';
import { redacted, type BenchState } from './redaction.js';

// What a recording of a match screen holds: the match, its round (a running or an ended one, in the page's
// own shape), the viewer's own part and the two stores the screen reads.
export interface BenchMatchProps {
  readonly match: MatchDetailsView;
  readonly state: BenchState | null;
  readonly feed: RoundLive['feed'];
  readonly own: Omit<OwnMatchPart, 'save'> | null;
  readonly games: readonly GameInfoView[];
  readonly session: SessionInfo | null;
  readonly phase: 'live' | 'loading' | 'after' | 'waiting';
  // The page's measure of the server's clock (ms), which its countdowns wait for.
  readonly clockOffset?: number | null;
}

// The viewer as a recording holds them: who they are and what they may do. The account's id and the CSRF token stay.
function benchSession(session: SessionInfo | null): SessionInfo | null {
  if (session === null) return null;
  return {
    signedIn: session.signedIn,
    kind: session.kind,
    account:
      session.account === null
        ? null
        : {
            id: 'account',
            displayName: session.account.displayName,
            hasPassword: session.account.hasPassword,
          },
    permissions: session.permissions,
    csrfToken: null,
    authMode: session.authMode,
    signInPath: session.signInPath,
  };
}

// Which screen a match page shows now: its waiting page, a result (the game's own, a room's) or the series' pause
// between two rounds; null for a round that runs (that is `round`) and for what is on its way.
function nameOf(p: BenchMatchProps): string | null {
  if (p.phase === 'waiting') return 'waiting';
  if (p.phase !== 'after' || p.state?.status !== 'ended') return null;
  if (p.match.series?.nextAt != null) return 'pause';
  const game = GAME_SCREENS[p.match.gameId];
  if (game?.ownResult === true) return 'result-own';
  return game?.room === undefined ? 'result' : 'result-room';
}

// The names the screen shows: the match's players, then the standings'.
function namesOf(p: BenchMatchProps): string[] {
  const names = [
    ...p.match.players.map((row) => row.name),
    ...p.match.standings.map((row) => row.name),
    ...Object.values(p.state?.names ?? {}),
    p.session?.account?.displayName ?? '',
  ];
  return [...new Set(names.filter((name) => name !== ''))];
}

// Publishes the match page's screen while it is shown. A host's form values (`nextRoundDefaults`) are the
// host's own console and not the screen (the bench draws the screen as a viewer sees it).
export function useBenchMatch(given: {
  readonly match: MatchDetailsView;
  readonly live: RoundLive;
  readonly own: OwnMatchPart | undefined;
  readonly phase: BenchMatchProps['phase'];
}): void {
  const games = useGames();
  const clockOffset = useClockOffset();
  const session = benchSession(useSessionOrNull());
  const { match, live, own } = given;
  const props: BenchMatchProps = {
    match: { ...match, nextRoundDefaults: null },
    state: live.state === null ? null : redacted(live.state),
    feed: live.feed,
    own:
      own === undefined
        ? null
        : { roundIndex: own.roundIndex, prefs: own.prefs, refusedPrePick: own.refusedPrePick },
    games,
    session,
    phase: given.phase,
    clockOffset,
  };
  const name = nameOf(props);
  useBenchScreen(name, props, name === null ? [] : namesOf(props));
}

// The summary of a match that has ended (`match-over`): the match alone, drawn in the same frame.
export function useBenchSummary(match: MatchDetailsView): void {
  const games = useGames();
  const props: BenchMatchProps = {
    match: { ...match, nextRoundDefaults: null },
    state: null,
    feed: [],
    own: null,
    games,
    session: benchSession(useSessionOrNull()),
    phase: 'after',
  };
  useBenchScreen('match-over', props, namesOf(props));
}

// What a recording of the lobby holds: the open matches (null while they load), whether this build offers the Quick
// Test, whether the viewer may open a match, and the two stores the screen reads.
export interface BenchLobbyProps {
  readonly matches: readonly MatchSummaryView[] | null;
  readonly dev: boolean;
  readonly host: boolean;
  readonly games: readonly GameInfoView[];
  readonly session: SessionInfo | null;
}

const namesOfSession = (session: SessionInfo | null): string[] =>
  session?.account == null ? [] : [session.account.displayName];

// Publishes the lobby while it is shown: `start` for a host (the form that opens a match is on it), else `lobby`.
export function useBenchLobby(given: {
  readonly matches: readonly MatchSummaryView[] | null;
  readonly dev: boolean;
  readonly host: boolean;
}): void {
  const games = useGames();
  const session = benchSession(useSessionOrNull());
  const props: BenchLobbyProps = { ...given, games, session };
  useBenchScreen(given.host ? 'start' : 'lobby', props, namesOfSession(session));
}

// What a recording of the account page holds: the viewer.
export interface BenchAccountProps {
  readonly session: SessionInfo | null;
}

// Publishes the account page while it is shown.
export function useBenchAccount(): void {
  const session = benchSession(useSessionOrNull());
  useBenchScreen('account', { session } satisfies BenchAccountProps, namesOfSession(session));
}

// Nobody is signed in where a recording holds no session.
export const SIGNED_OUT: SessionInfo = {
  signedIn: false,
  kind: null,
  account: null,
  permissions: [],
  csrfToken: null,
  authMode: 'local',
  signInPath: null,
};

// What a recording of the verification page holds: the viewer, the round under its stand-in (`round`) and the page's two
// answers under the paths it asks, after /api/v1 (the proof, and the result for the players' names).
export interface BenchVerifyProps {
  readonly session: SessionInfo | null;
  readonly roundId: string;
  readonly calls: readonly { readonly path: string; readonly body: unknown }[];
}

// Publishes the verification page once its proof has come. The proof's seed and commitment stay as the page holds them,
// for the recorder to stand in for (./redaction).
export function useBenchVerify(given: {
  readonly proof: unknown;
  readonly names: Readonly<Record<string, string>>;
}): void {
  const session = benchSession(useSessionOrNull());
  const props: BenchVerifyProps = {
    session,
    roundId: 'round',
    calls: [
      { path: 'rounds/round/verify', body: given.proof },
      { path: 'rounds/round/result', body: { names: given.names } },
    ],
  };
  useBenchScreen(given.proof === null ? null : 'verify', props, [
    ...Object.values(given.names),
    ...namesOfSession(session),
  ]);
}
