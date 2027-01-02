/**
 * @file   apps/web/src/main.tsx
 * @module web
 * @brief  Entry point of the player client: design system, session, app shell or embed frame.
 *
 * Responsibility: load the design system (the kit's fonts, shared tokens, win glow with the
 *                 reduced-motion rule, shell parts, fit floors, frames, the phase strip's bar
 *                 styles, the base components and the plain look (captions, plain lists), then
 *                 the game's tokens and base styles from
 *                 @smg/ui, and every panel frameless, @smg/ui frameless.css, O213 M2; no page zoom: a
 *                 screen scales only through the kit's fit, O221), redeem a
 *                 handoff landing (`?handoff#token=…`), then render the app shell, or, for a page opened at
 *                 `#/embed/…` inside a host page, the embed frame, inside the session provider and
 *                 the kit's crash boundary (a crash shows "Something went wrong", never a blank
 *                 page, with the build badge under the button; page errors are recorded, O219).
 *                 Development-only parts (quick sign-in, Quick Test, bots) follow Vite's DEV
 *                 flag, so production builds leave them out; the local preview's build sets
 *                 VITE_SMG_DEMO=1 to keep the Quick Test with its demo match (kit K171).
 * Depends on:     react-dom, @seasonal/kit (CSS, CrashBoundary), @smg/ui (CSS), ./shell/* (quickTestBuilt),
 *                 ./embed/EmbedShell, ./shell/BuildBadge, ./shell/pageErrorLog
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
// Every panel frameless, no white cards (O213 M2).
import '@smg/ui/frameless.css';

import { CrashBoundary } from '@seasonal/kit/react';
import { StrictMode, Suspense, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

import { BenchPage, benchNameOf } from './bench/benchBuilt.js';
import { EmbedShell } from './embed/EmbedShell.js';
import { AppShell } from './shell/AppShell.js';
import { redeemHandoffLanding } from './shell/handoffLanding.js';
import { parseRoute } from './shell/router.js';
import { BuildBadge } from './shell/BuildBadge.js';
import { reportPageError, watchPageErrors } from './shell/pageErrorLog.js';
import { QUICK_TEST_BUILT } from './shell/quickTestBuilt.js';
import { SessionProvider } from './shell/session.js';

const rootElement = document.getElementById('root');
if (rootElement === null) throw new Error('missing #root element');
const root = rootElement;

// A page opened at an embed route stays the embed frame for its whole life.
const first = parseRoute(window.location.hash);
// The screen bench (development and preview builds only): a recording drawn, outside the shell.
const bench = BenchPage === null ? null : benchNameOf(window.location.hash);

// What the page holds: the bench's recording, the embed frame or the app.
function screen(): ReactElement {
  if (BenchPage !== null && bench !== null) {
    return (
      <Suspense>
        <BenchPage name={bench} />
      </Suspense>
    );
  }
  return first.name === 'embed' ? (
    <EmbedShell first={first} />
  ) : (
    <AppShell dev={QUICK_TEST_BUILT} />
  );
}

// Errors no boundary sees (a handler, a timer, a promise) are recorded too (O219).
watchPageErrors(window);

void redeemHandoffLanding().finally(() => {
  createRoot(root).render(
    <StrictMode>
      <CrashBoundary
        onError={(error) => {
          reportPageError('render', error);
        }}
        foot={<BuildBadge />}
      >
        <SessionProvider>{screen()}</SessionProvider>
      </CrashBoundary>
    </StrictMode>,
  );
});
