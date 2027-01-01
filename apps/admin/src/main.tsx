/**
 * @file   apps/admin/src/main.tsx
 * @module admin
 * @brief  Entry point of the admin app: design system and the app.
 *
 * Responsibility: load the design system, then render the app. The kit's fonts, tokens, shell
 *                 parts (the focus ring), base components and plain look (captions, plain
 *                 lists) come first; then the game's tokens and base styles from @smg/ui and
 *                 its frameless.css (every panel frameless; no page zoom, O221). Development
 *                 builds offer the quick admin sign-in.
 * Depends on:     react-dom, @seasonal/kit (CSS), @smg/ui (CSS), ./App, ./bench/bench (development builds only)
 * Spec:           docs/spec/08-admin-settings.md §1
 */
// The kit's shared parts first; the game's own tokens and styles build on them.
import '@seasonal/kit/fonts.css';
import '@seasonal/kit/tokens.css';
import '@seasonal/kit/shell.css';
import '@seasonal/kit/components.css';
import '@seasonal/kit/plain.css';
import '@smg/ui/tokens.css';
import '@smg/ui/base.css';
// Every panel frameless, no white cards (O214 N8).
import '@smg/ui/frameless.css';
import './admin.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App.js';

const rootElement = document.getElementById('root');
if (rootElement === null) throw new Error('missing #root element');

// Development builds only (the branch is left out of a production build): `?bench=<area>` draws an area from its
// recording (./bench/bench), any other address offers the page's own reading to the test that records it.
async function start(root: HTMLElement): Promise<void> {
  if (import.meta.env.DEV) {
    const bench = await import('./bench/bench.js');
    const name = new URLSearchParams(window.location.search).get('bench');
    const refused = name === null ? (bench.probe(), null) : bench.mount(name);
    if (refused !== null) {
      root.textContent = refused;
      root.setAttribute('data-sk-bench-error', '');
      return;
    }
  }
  createRoot(root).render(
    <StrictMode>
      <App dev={import.meta.env.DEV} />
    </StrictMode>,
  );
}

void start(rootElement);
