/**
 * @file   apps/web/src/chat/useRoomChat.tsx
 * @module web/chat
 * @brief  A room's chat panel for a screen that gives it its own place: the docked strip under
 *         a match (../match/DockedMatch) and under the lobby (../lobby/Lobby).
 *
 * Responsibility: loads the chat's configuration and returns the room's panel (it has no frame
 *                 and heading of its own, ./ChatPanel), or null while the configuration is loading and when the
 *                 provider is `none` (07 §2), so the screen builds no dock then.
 * Depends on:     react, ./ChatPanel, ./useChat
 * Used by:        ../match/MatchPage, ../lobby/Lobby
 * Spec:           docs/spec/07-integration.md §2
 */
import type { ReactElement } from 'react';

import { ChatPanel } from './ChatPanel.js';
import { useChatConfig, type ChatTarget } from './useChat.js';

export function useRoomChat(target: ChatTarget): ReactElement | null {
  const config = useChatConfig();
  if (config === null || config.provider === 'none') return null;
  return <ChatPanel target={target} config={config} />;
}
