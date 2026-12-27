/**
 * @file   apps/web/src/chat/ChatPanel.tsx
 * @module web/chat
 * @brief  The ChatPanel component boundary: which chat a screen shows, by the provider in force.
 *
 * Responsibility: 07 §2: with `none` no panel at all; with `builtin` the platform's room (the
 *                 lobby room or the match's room, ./ChatRoom); with `hostEmbed` the host's one
 *                 room in a sandboxed frame titled "Chat" from the host chat's address (the
 *                 server's CSP admits it as frame-src; in website mode by default the
 *                 website's `/embed/chat?room=mini-games`, O66) with `theme=light|dark`
 *                 following the game's theme (the kit's `chatEmbedUrl` for the website's room;
 *                 the first load has it in its address, a change goes as the kit's `theme`
 *                 message and never reloads the frame). Behind the round bar's Chat button and inside the
 *                 kit's dock (O97) the frame is told whether it is in sight and its unread count
 *                 goes to the badge or the dock's bar (./useHostChatFrame, the kit's
 *                 `useDockSight`, DECISIONS T237, T416). The frame's request carries this site's origin as its
 *                 referrer (`strict-origin`; the page itself sends none), which the embed needs
 *                 in Firefox to know its parent (T242). In website mode a visitor who is not
 *                 signed in also gets "Log in": the website's sign-in for this page
 *                 (../account/SignIn, DECISIONS T238); the frame shows the website's own guest
 *                 view. The panel has no frame and heading of its own: the screen gives the
 *                 chat its place and heading (the round view's right column ../round/RoundChat,
 *                 the match's waiting area, the kit's docked strip of the lobby and a match). A screen that already loaded the config passes it,
 *                 else the panel loads it.
 * Depends on:     react, @seasonal/kit (chatEmbedUrl), @seasonal/kit/react (useShownTheme),
 *                 @smg/contracts (ChatConfigView),
 *                 ../account/SignIn, ../shell/session, ./ChatRoom, ./useChat,
 *                 ./useHostChatFrame, ./chat.css
 * Used by:        ./useRoomChat
 * Spec:           docs/spec/07-integration.md §2; Bingo 07 §6; Seasonal Entertainment docs/EMBED.md
 */
import { chatEmbedUrl, type EmbedTheme } from '@seasonal/kit';
import { useShownTheme } from '@seasonal/kit/react';
import type { ChatConfigView } from '@smg/contracts';
import { useRef, useState, type ReactElement } from 'react';

import { SignInLink } from '../account/SignIn.js';
import { useSession } from '../shell/session.js';
import { ChatRoom } from './ChatRoom.js';
import { useChatConfig, type ChatTarget } from './useChat.js';
import { useHostChatFrame } from './useHostChatFrame.js';
import './chat.css';

interface ChatPanelProps {
  readonly target: ChatTarget;
  readonly config?: ChatConfigView | null;
}

function Body({
  config,
  target,
}: {
  readonly config: ChatConfigView;
  readonly target: ChatTarget;
}): ReactElement | null {
  if (config.provider === 'builtin') return <ChatRoom target={target} />;
  if (config.provider !== 'hostEmbed') return null;
  if (config.hostChatUrl === null) return <p className="smg-muted">The chat is not set up yet.</p>;
  return <HostChat key={config.hostChatUrl} url={config.hostChatUrl} />;
}

// The host chat's address with the game's theme: the website's own room (a path on this site)
// by the kit's embed address, a host chat on another origin its own address with `theme` set.
function withTheme(url: string, theme: EmbedTheme): string {
  const at = new URL(url, window.location.origin);
  if (url.startsWith('/'))
    return chatEmbedUrl(at.searchParams.get('room') ?? '', theme, at.pathname);
  at.searchParams.set('theme', theme);
  return at.href;
}

// The host chat's frame and its link (./useHostChatFrame): behind the round bar's Chat button,
// in the kit's dock, in the lobby, whichever origin the chat is on.
function OwnFrame({ url }: { readonly url: string }): ReactElement {
  const theme = useShownTheme();
  const frame = useRef<HTMLIFrameElement>(null);
  useHostChatFrame(frame, url, theme);
  // The first load carries the theme in its address; a later change goes as the kit's theme
  // message (./useHostChatFrame), so the frame is never reloaded for it.
  const [src] = useState(() => withTheme(url, theme));
  return (
    <iframe
      ref={frame}
      className="chat-frame"
      title="Chat"
      src={src}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      referrerPolicy="strict-origin"
      data-testid="chat-frame"
    />
  );
}

function HostChat({ url }: { readonly url: string }): ReactElement {
  const session = useSession().session;
  const guest = session?.authMode === 'website' && session.account === null;
  return (
    <>
      {guest ? (
        <p className="chat-log-in">
          <SignInLink testId="chat-log-in">Log in</SignInLink> with your Seasonal Entertainment
          account.
        </p>
      ) : null}
      <OwnFrame url={url} />
    </>
  );
}

// Loads the config when the screen did not pass it.
function Loaded(p: ChatPanelProps): ReactElement | null {
  const config = useChatConfig();
  return <Panel {...p} config={config} />;
}

function Panel({ target, config }: ChatPanelProps): ReactElement | null {
  if (config === undefined || config === null || config.provider === 'none') return null;
  return (
    <div className="chat-panel" data-testid="chat-panel">
      <Body config={config} target={target} />
    </div>
  );
}

export function ChatPanel(p: ChatPanelProps): ReactElement | null {
  return p.config === undefined ? <Loaded {...p} /> : <Panel {...p} />;
}
