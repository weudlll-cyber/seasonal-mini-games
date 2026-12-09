/**
 * @file   apps/web/src/main.tsx
 * @module web
 * @brief  Entry point of the player client: design system, session, app shell or embed frame.
 *
 * Responsibility: load the design system (the kit's fonts, shared tokens, win glow with the
 *                 reduced-motion rule, shell parts, fit floors, frames, the phase strip's bar
 *                 styles, the base components and the plain look (captions, plain lists), then
 *                 the game's tokens and base styles from
 *                 @smg/ui, and every panel frameless, @smg/ui frameless.css, O213 M2), scale
 *                 every desktop screen as one picture (@smg/ui startScreenScale, N1), redeem a
 *                 handoff landing (`?handoff#token=…`), then render the app shell, or, for a page opened at
 *                 `#/embed/…` inside a host page, the embed frame, inside the session provider and
 *                 the root error boundary (a crash shows "Something went wrong", never a blank
 *                 page; page errors are recorded, O219).
 *                 Development-only parts (quick sign-in, Quick Test, bots) follow Vite's DEV
 *                 flag, so production builds leave them out.
 * Depends on:     react-dom, @seasonal/kit (CSS), @smg/ui (CSS), ./shell/*, ./embed/EmbedShell,
 *                 ./shell/RootErrorBoundary, ./shell/pageErrorLog
 * Spec:           Bingo 01 §13; Bingo 15 WP-12; docs/spec/07-integration.md §1
 */
// The kit's shared parts first; the game's own tokens and styles build on them.
import '@seasonal/kit/fonts.css';
import '@seasonal/kit/tokens.css';
import '@seasonal/kit/motion.css';
import '@seasonal/kit/shell.css';
import '@seasonal/kit/fit.css';
import '@seasonal/kit/frames.css';
import '@seasonal/kit/bar.css';
import '@seasonal/kit/steps.css';
import '@seasonal/kit/components.css';
import '@seasonal/kit/seasons.css';
import '@seasonal/kit/plain.css';
import '@smg/ui/tokens.css';
import '@smg/ui/base.css';
// Every desktop screen one picture, scaled as a whole (N1).
import '@smg/ui/screenScale.css';
// Every panel frameless, no white cards (O213 M2).
import '@smg/ui/frameless.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startScreenScale } from '@smg/ui';

import { EmbedShell } from './embed/EmbedShell.js';
import { AppShell } from './shell/AppShell.js';
import { redeemHandoffLanding } from './shell/handoffLanding.js';
import { parseRoute } from './shell/router.js';
import { watchPageErrors } from './shell/pageErrorLog.js';
import { RootErrorBoundary } from './shell/RootErrorBoundary.js';
import { SessionProvider } from './shell/session.js';
// After the parts' own style sheets: the one-screen pages with the docked chat.
import './shell/pageFits.css';

const rootElement = document.getElementById('root');
if (rootElement === null) throw new Error('missing #root element');
const root = rootElement;

// A page opened at an embed route stays the embed frame for its whole life.
const first = parseRoute(window.location.hash);

// Errors no boundary sees (a handler, a timer, a promise) are recorded too (O219).
watchPageErrors(window);

// The app's desktop screens are scaled as a whole (N1); a host's frame keeps its own size.
if (first.name !== 'embed') startScreenScale(window);

void redeemHandoffLanding().finally(() => {
  createRoot(root).render(
    <StrictMode>
      <RootErrorBoundary>
        <SessionProvider>
          {first.name === 'embed' ? (
            <EmbedShell first={first} />
          ) : (
            <AppShell dev={import.meta.env.DEV} />
          )}
        </SessionProvider>
      </RootErrorBoundary>
    </StrictMode>,
  );
});
