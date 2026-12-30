/**
 * @file   apps/web/src/shell/pageErrorLog.ts
 * @module web/shell
 * @brief  The record of a page error: the browser console always, the server's log in development.
 *
 * Responsibility: `reportPageError(kind, error)` writes one line to the browser console and, in a
 *                 development build (Vite's DEV; a production build leaves the call out), sends the
 *                 kind, message, stack, address and build to `POST /dev/client-error`, so a blank
 *                 page the owner saw leaves its stack in the preview's log (O219). `watchPageErrors`
 *                 reports the errors no React boundary sees (`error`, `unhandledrejection`), so an
 *                 error in an event handler or a timer is recorded too. Errors thrown by a browser
 *                 extension (a script from a `*-extension://` address) are tagged `extension`, so
 *                 they are told apart from the page's own. The record never throws.
 * Depends on:     ./http (api)
 * Used by:        ../main (the kit CrashBoundary's onError)
 * Spec:           docs/DECISIONS.md O219
 */
import { api } from './http.js';

export type PageErrorKind = 'render' | 'script' | 'promise';

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
const stackOf = (error: unknown): string => (error instanceof Error ? (error.stack ?? '') : '');

// A script of a browser extension runs on the page too; its stack names the extension's address.
export const fromExtension = (stack: string): boolean => /-extension:\/\//.test(stack);

export function reportPageError(kind: PageErrorKind, error: unknown): void {
  const stack = stackOf(error);
  const source = fromExtension(stack) ? 'extension' : 'page';
  console.error(`[page error] ${kind}/${source}: ${messageOf(error)}`, error);
  if (!import.meta.env.DEV) return;
  const body = {
    kind,
    source,
    message: messageOf(error).slice(0, 500),
    stack: stack.slice(0, 4000),
    url: window.location.href.slice(0, 300),
    build: document.querySelector('meta[name="smg-build"]')?.getAttribute('content') ?? 'unknown',
  };
  // A failed record is not an error of its own.
  api('/dev/client-error', { method: 'POST', body }).catch(() => undefined);
}

export function watchPageErrors(target: Window): void {
  target.addEventListener('error', (e) => {
    reportPageError('script', e.error ?? e.message);
  });
  target.addEventListener('unhandledrejection', (e) => {
    reportPageError('promise', e.reason);
  });
}
