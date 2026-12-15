/**
 * @file   apps/web/src/round/FocusShell.tsx
 * @module web/round
 * @brief  The focus mode around a running round: the slim bar, the panels on demand, full screen.
 *
 * Responsibility: from the countdown until the round ends (O46) the round view is this one
 *                 container: the app's header is hidden (../shell/shell.css), the bar
 *                 (./FocusBar) on top and the round's content under it; Chat (kept mounted, so
 *                 it keeps its room and what was typed, 07 §2), Players with the teams, a phased
 *                 game's pre-picks for its player (O117) and, for the host, the host's controls
 *                 are panels on demand, one at a time (the kit's usePanels with ./panels' ids,
 *                 ./FocusPanel). The chat's unread badge counts the messages of others that
 *                 arrive while the chat panel is closed (../chat/chatArrivals
 *                 `useChatArrivals`) and clears when it opens; a host's embedded chat is told
 *                 whether its panel is open and gives its own count instead (`HostChatSight`,
 *                 DECISIONS T237).
 *                 Full screen applies to this container, so the bar and the panels stay
 *                 inside it (the kit's useFullscreen). The content gets the panels too,
 *                 for the whole list and the phone's game panel. The container carries the
 *                 layout, desktop or phone (`data-view`, T141), and the game's layout
 *                 (`data-layout`). A scene game's container on a phone says "More below" where it
 *                 scrolls inside itself (round 22; ./roundScene.css).
 * Depends on:     react, @smg/contracts, ../chat/chatArrivals, ./FocusBar, ./FocusPanel,
 *                 ./RoundSide, ./panels, @seasonal/kit/react (useFullscreen, usePanels, useScrollHint, useWholeRows,
 *                 DockView), ./focus.css
 * Used by:        ./RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/07-integration.md §2
 */
import {
  useFullscreen,
  usePanels,
  useScrollHint,
  useWholeRows,
  type DockView,
} from '@seasonal/kit/react';
import type { PlayerMark } from '@smg/game-sdk';
import type { RoundStateView, TeamName } from '@smg/contracts';
import { useRef, type CSSProperties, type ReactElement, type ReactNode } from 'react';

import { ChatArrivals, HostChatSight, useChatArrivals } from '../chat/chatArrivals.js';
import { FocusBar } from './FocusBar.js';
import { FocusPanel } from './FocusPanel.js';
import { PlayersPanelBody } from './RoundSide.js';
import type { PanelId, Panels } from './panels.js';
import '@seasonal/kit/scroll-box.css';
import './focus.css';

interface FocusShellProps {
  readonly state: RoundStateView;
  readonly now: number;
  readonly rule: string;
  // False in a game that shows no season: the bar has no season pill (O93).
  readonly season?: boolean;
  // False in a game without a secret: the bar names no secret mode (T347).
  readonly mode?: boolean;
  readonly view: DockView;
  readonly style: CSSProperties;
  readonly layout: string;
  // A scene game whose ranking follows under the first screen on a phone (./roundScene.css).
  readonly phoneRanking?: 'below' | undefined;
  readonly viewerKey: string | null;
  // A game with player tags: every player's marker and tag (O62).
  readonly marks?: Readonly<Record<string, PlayerMark>> | undefined;
  readonly teamPoints: readonly { readonly team: TeamName; readonly points: number }[];
  // The match chat, or null without one (the provider `none`).
  readonly chat: ReactNode;
  // The host's controls in their panel, given its close; null for everyone but the host.
  readonly host: ((close: () => void) => ReactNode) | null;
  // A phased game's pre-picks for the rounds after this one, for its player; else null (O117).
  readonly prefs?: ReactNode;
  readonly children: (panels: Panels) => ReactNode;
}

// The panels of the bar: the chat kept mounted, the players, a player's pre-picks, the host's
// controls.
function BarPanels(p: FocusShellProps & { readonly panels: Panels }): ReactElement {
  const { panels } = p;
  const opened = (id: PanelId) => panels.open === id;
  return (
    <>
      {p.chat === null ? null : (
        <FocusPanel
          title="Chat"
          open={opened('chat')}
          onClose={panels.close}
          keep
          testId="chat-drawer"
        >
          {p.chat}
        </FocusPanel>
      )}
      <FocusPanel
        title="Players"
        open={opened('players')}
        onClose={panels.close}
        testId="players-drawer"
      >
        <PlayersPanelBody
          state={p.state}
          points={p.teamPoints}
          viewerKey={p.viewerKey}
          marks={p.marks}
        />
      </FocusPanel>
      {(p.prefs ?? null) === null ? null : (
        <FocusPanel
          title="Pre-picks"
          open={opened('prefs')}
          onClose={panels.close}
          testId="prefs-drawer"
        >
          {p.prefs}
        </FocusPanel>
      )}
      {p.host === null ? null : (
        <FocusPanel title="Host" open={opened('host')} onClose={panels.close} testId="host-drawer">
          {p.host(panels.close)}
        </FocusPanel>
      )}
    </>
  );
}

export function FocusShell(p: FocusShellProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const fullscreen = useFullscreen(box);
  const panels = usePanels<PanelId>();
  // The chat's unread count: counted while its panel is closed, cleared on opening it; a host's
  // embedded chat counts itself and is told whether its panel is open (`sight`).
  const { unread, arrived, sight } = useChatArrivals(panels.open === 'chat');
  // A scene round on a phone scrolls inside itself where its floors do not fit: the kit's "More
  // below" (round 22), and above its strip whole rows only, so no ranking row is half shown there.
  // Elsewhere the container never scrolls and is not watched: a mark there would claim a sign it has not.
  const unwatched = useRef<HTMLDivElement>(null);
  const scrolls = p.view === 'phone' && p.layout === 'scene';
  useScrollHint(scrolls ? box : unwatched);
  useWholeRows(box, scrolls);
  return (
    <ChatArrivals.Provider value={arrived}>
      <HostChatSight.Provider value={sight}>
        <div
          ref={box}
          className={scrolls ? 'round-live sk-scroll-box' : 'round-live'}
          style={p.style}
          data-testid="round-view"
          data-layout={p.layout}
          data-ranking={p.phoneRanking}
          // Desktop or phone (the kit's useDockView, T141): ./round.css lays the round out by it.
          data-view={p.view}
          data-status={p.state.status}
          // The open panel: on a desktop its column pushes the game aside (./round.css, O48).
          data-panel={panels.open ?? undefined}
          onKeyDown={(e) => {
            // Escape from the bar closes the open panel too, not only from inside it.
            if (e.key === 'Escape' && panels.open !== null) panels.close();
          }}
        >
          <FocusBar
            state={p.state}
            now={p.now}
            rule={p.rule}
            season={p.season !== false}
            mode={p.mode !== false}
            phone={p.view === 'phone'}
            panels={panels}
            chat={p.chat !== null}
            unread={unread}
            host={p.host !== null}
            prefs={(p.prefs ?? null) !== null}
            fullscreen={fullscreen}
          />
          {p.children(panels)}
          <BarPanels {...p} panels={panels} />
        </div>
      </HostChatSight.Provider>
    </ChatArrivals.Provider>
  );
}
