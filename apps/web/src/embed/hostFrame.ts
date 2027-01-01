/**
 * @file   apps/web/src/embed/hostFrame.ts
 * @module web/embed
 * @brief  Whether the client runs inside a host page's frame.
 *
 * Responsibility: a host's frame has no app shell (`.shell-main`, ./embed.css), so the page stays as high as its
 *                 content and a docked screen must not size it. `EmbedShell` says so here; a docked screen asks
 *                 (`markPage={!useInHostFrame()}` of the kit's `DockedScreen`, K325). Nothing is measured or read
 *                 from the page.
 * Depends on:     react
 * Used by:        ./EmbedShell, ../match/DockedMatch, ../lobby/Lobby
 * Spec:           docs/spec/07-integration.md §1; docs/spec/09-testing-strategy.md §4 (journey 48)
 */
import { createContext, useContext } from 'react';

export const HostFrame = createContext(false);

export function useInHostFrame(): boolean {
  return useContext(HostFrame);
}
