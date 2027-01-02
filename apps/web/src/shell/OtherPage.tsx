/**
 * @file   apps/web/src/shell/OtherPage.tsx
 * @module web/shell
 * @brief  A normal page that scrolls as a whole: the account, the leaderboard and a profile (kit step B).
 *
 * Responsibility: the kit's `DockedScreen` in its `otherPage` form without a chat: the page is as high as its
 *                 content, the window is its one scroller, and a kit `Panel` or `Ranking` inside is a plain box (no
 *                 box of its own that scrolls, no least rows, no held own row). In a host's frame (no app shell) the
 *                 page is not sized (K325).
 * Depends on:     react, @seasonal/kit/react (DockedScreen), ../embed/hostFrame
 * Used by:        ./AppShell
 * Spec:           docs/spec/10-repository-structure.md §3
 */
import { DockedScreen } from '@seasonal/kit/react';
import type { ReactElement, ReactNode } from 'react';

import { useInHostFrame } from '../embed/hostFrame.js';

export function OtherPage({ children }: { readonly children: ReactNode }): ReactElement {
  const inHostFrame = useInHostFrame();
  return (
    <DockedScreen withoutChat markPage={!inHostFrame} otherPage>
      {children}
    </DockedScreen>
  );
}
