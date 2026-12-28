/**
 * @file   e2e/play/pageTrace.ts
 * @module e2e/play
 * @brief  What a driven page itself received, kept for the moment its result does not come.
 *
 * Responsibility: listens on one page from the start: its sockets (opened, frames received with the time
 *                 of the last, closed), its refused or failed requests and its console errors. `report`
 *                 says them in one line, so a page that stays on the open round after the server ended
 *                 it can be told from one that never heard of it (played match, standalone mode).
 * Depends on:     @playwright/test
 * Used by:        ./driver
 * Spec:           docs/spec/09-testing-strategy.md §7
 */
import type { Page } from '@playwright/test';

export interface PageTrace {
  readonly report: () => string;
}

// Listens on the page until it is closed; nothing else of the page is touched.
export function tracePage(page: Page): PageTrace {
  const started = Date.now();
  const at = (): string => `${String(Math.round((Date.now() - started) / 1000))}s`;
  const sockets: { url: string; opened: string; frames: number; last: string; closed: string }[] =
    [];
  const refused: string[] = [];
  const consoleErrors: string[] = [];
  page.on('websocket', (ws) => {
    const s = { url: ws.url(), opened: at(), frames: 0, last: '-', closed: '-' };
    sockets.push(s);
    ws.on('framereceived', () => {
      s.frames += 1;
      s.last = at();
    });
    ws.on('close', () => {
      s.closed = at();
    });
  });
  page.on('response', (r) => {
    if (r.status() >= 400)
      refused.push(`${at()} ${String(r.status())} ${r.url().split('?')[0] ?? ''}`);
  });
  page.on('requestfailed', (r) => refused.push(`${at()} failed ${r.url().split('?')[0] ?? ''}`));
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(`${at()} ${m.text().slice(0, 120)}`);
  });
  return {
    report: () => {
      const socketText = sockets
        .map(
          (s) =>
            `${s.url} opened ${s.opened}, ${String(s.frames)} frames, last ${s.last}, closed ${s.closed}`,
        )
        .join(' | ');
      return [
        `sockets: ${socketText || 'none'}`,
        `refused: ${refused.slice(-8).join(' | ') || 'none'}`,
        `console errors: ${consoleErrors.slice(-5).join(' | ') || 'none'}`,
      ].join('; ');
    },
  };
}
