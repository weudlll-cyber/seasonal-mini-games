/**
 * @file   apps/admin/src/main.tsx
 * @module admin
 * @brief  Entry point of the admin app: design system and the app.
 *
 * Responsibility: load the design system (the kit's fonts, shared tokens, shell parts (the
 *                 focus ring), base components and the plain look (captions, plain lists), then
 *                 the game's tokens and base styles from @smg/ui, and every panel frameless,
 *                 @smg/ui frameless.css, N8), scale every desktop screen as one picture (@smg/ui
 *                 startScreenScale, N1, N8), then render the app. Development builds offer the quick admin
 *                 sign-in.
 * Depends on:     react-dom, @seasonal/kit (CSS), @smg/ui (CSS), ./App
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
// Every desktop screen one picture, scaled as a whole (N1, N8).
import '@smg/ui/screenScale.css';
// Every panel frameless, no white cards (O214 N8).
import '@smg/ui/frameless.css';
import './admin.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startScreenScale } from '@smg/ui';

import { App } from './App.js';

const rootElement = document.getElementById('root');
if (rootElement === null) throw new Error('missing #root element');
startScreenScale(window);
createRoot(rootElement).render(
  <StrictMode>
    <App dev={import.meta.env.DEV} />
  </StrictMode>,
);
