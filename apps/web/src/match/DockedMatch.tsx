/**
 * @file   apps/web/src/match/DockedMatch.tsx
 * @module web/match
 * @brief  The match page of a game that docks its chat (`meta.chatDock` 'below', O97): the
 *         round view, the result or the waiting page above, the chat under it.
 *
 * Responsibility: kit step B. The running round (`phase` 'live', 'loading') is one screen in focus mode (the app
 *                 header hidden, ../round/focus.css): the round view on top, taking the height the chat leaves.
 *                 Every other page, the waiting page (`phase` 'waiting', O189, with the app header, the page box
 *                 `.page-docked`) and the result with the pause (`phase` 'after', in focus mode), is a normal
 *                 page (`otherPage`): as high as its content, the window scrolls, the chat's strip sticks at the
 *                 window's foot. The chat stays one mounted room from the waiting page into the round. The
 *                 docked chat under the page is: the kit's `DockedScreen` (its strip on a
 *                 desktop; on a phone its bar with the sheet, the page the visible viewport's
 *                 height, `--sk-visible-height`, so the bar stays above the on-screen keyboard,
 *                 MG-N8, T364). The chat keeps its place in this box whatever is above it, so it
 *                 is mounted once and keeps its room and what was typed between the round and
 *                 the result (07 §2); what is above it keeps its state when the chat arrives. The bar's form is the game's (`meta.chatBar`): in the form
 *                 'field' the room's own field with Send (../chat/ChatRoom `Writer`, offered
 *                 through `ChatComposerSlot`, T363) sits under the bar. On a phone the content
 *                 scrolls alone above the chat bar; a scene game's running round is exactly
 *                 the height above it (O235; ./docked.css). Without a chat
 *                 (the provider `none`) there is no dock: the kit's `withoutChat`. In website mode
 *                 the dock's call place holds the website's one shared call while it is live (the
 *                 kit's `onSharedCall`, K77; its id to ./ResultBar through ./sharedCall);
 *                 standalone nothing is framed.
 * Depends on:     react, @seasonal/kit/react (DockedScreen), @seasonal/kit (dock.css, call.css), ../embed/hostFrame,
 *                 ../chat/chatArrivals (ChatComposerSlot), ../chat/ChatRoom (Writer),
 *                 ../shell/session (useWebsiteMode), ./sharedCall, ./docked.css
 * Used by:        ./MatchPage
 * Spec:           docs/spec/02e-game-mind-games.md §11; docs/spec/02-game-guess-the-number.md §12;
 *                 docs/spec/07-integration.md §2
 */
import { DockedScreen, useFocusMode } from '@seasonal/kit/react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { ChatComposerSlot, type ChatComposer } from '../chat/chatArrivals.js';
import { Writer } from '../chat/ChatRoom.js';
import { useInHostFrame } from '../embed/hostFrame.js';
import { useWebsiteMode } from '../shell/session.js';
import { SharedCallContext } from './sharedCall.js';
import '@seasonal/kit/dock.css';
import '@seasonal/kit/call.css';
import './docked.css';

// The waiting page keeps the app header: the page box of the lobby, not the focus mode. The result has the slim
// bar instead of it and is as high as its content; the round is one screen.
function pageClass(phase: 'live' | 'loading' | 'after' | 'waiting'): string {
  if (phase === 'waiting') return 'page-docked';
  return phase === 'after' ? 'match-docked focus-mode' : 'match-docked one-screen focus-mode';
}

export function DockedMatch(p: {
  readonly phase: 'live' | 'loading' | 'after' | 'waiting';
  // The match chat, or null without one (the provider `none`).
  readonly chat: ReactNode;
  // The phone bar's form, the game's (O109).
  readonly bar: 'field' | 'line';
  readonly children: ReactNode;
}): ReactElement {
  // The room's writing part, for the phone bar's own field (T363).
  const [composer, setComposer] = useState<ChatComposer | null>(null);
  // The app header is not drawn while the round or its result is shown (O46): the kit's own mark, set before the first
  // paint (K326, K367); the waiting page keeps the header.
  useFocusMode(p.phase !== 'waiting', true);
  // A host's frame has no app shell, so its page stays as high as its content and is not sized (K325).
  const inHostFrame = useInHostFrame();
  // The website's shared call, if one is live (website mode only: standalone there is no
  // website to frame).
  const website = useWebsiteMode();
  const [call, setCall] = useState<number | null>(null);
  const field =
    composer?.send == null ? null : (
      <Writer room={composer.room} send={composer.send} placeholder="Write a message…" />
    );
  // Without a chat there is no dock, but the page still follows the on-screen keyboard (T416).
  const dock =
    p.chat === null
      ? { withoutChat: true as const }
      : {
          chat: p.chat,
          bar: p.bar,
          field,
          callId: null,
          onSharedCall: website ? setCall : undefined,
        };
  // Only the form 'field' has a field in its bar, so only then the room offers its writer (and
  // hides its own in the open sheet, ../chat/ChatRoom).
  const offers = p.chat !== null && p.bar === 'field';
  // Every page but the running round is a normal page that scrolls as a whole (step B): the window scrolls, the chat's
  // strip is held at its foot, nothing inside is fitted or scrolls of its own.
  const other = p.phase === 'waiting' || p.phase === 'after';
  // One tree with and without a chat: what is shown above keeps its state (an open panel) when
  // the chat's settings arrive after it.
  return (
    <div className={pageClass(p.phase)} data-testid="match" data-phase={p.phase}>
      <ChatComposerSlot.Provider value={offers ? setComposer : null}>
        <DockedScreen {...dock} markPage={!inHostFrame} otherPage={other}>
          <SharedCallContext.Provider value={call}>{p.children}</SharedCallContext.Provider>
        </DockedScreen>
      </ChatComposerSlot.Provider>
    </div>
  );
}
