/**
 * @file   e2e/play/trace.ts
 * @module e2e/play
 * @brief  The played match's page trace: what the server held against what the pages showed.
 *
 * Responsibility: writes `trace.txt` into the game's folder of the run (so it rides on the picture
 *                 pages' artifact): every load of the match and of a round (`/matches/`, `/rounds/`)
 *                 by the host's watched page and by the driver's page with its duration and status
 *                 (a load the page cut off at its time limit, `LIVE_LOAD_TIMEOUT_MS`, shows as
 *                 FAILED, a retry as the same load again), the page's `match`, `events` and `round`
 *                 socket frames, the moment the host page first shows a result or the match summary,
 *                 and every 5 s the server's state of the match (status, series, round) beside
 *                 what the host page shows and the machine's load.
 * Depends on:     node:fs, node:os, node:path, @playwright/test, ./folder, ./stage
 * Used by:        ./script, ../playTrace.check
 * Spec:           docs/spec/09-testing-strategy.md §7
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';

import type { Page, Request } from '@playwright/test';

import { PLAY_FOLDER } from './folder.js';
import { gameUrl } from './stage.js';

const TICK_MS = 5_000;
const LOADS = /\/api\/v1\/(matches|rounds)\//;
const FRAMES = /^42\["(match|events|round)/;
// The test ids that say where the page stands, and the round view's own status.
const STANDS = [
  'match-summary',
  'mind-result',
  'result',
  'start-card',
  'round-view',
  'waiting-area',
];

export interface ServerMatch {
  readonly status?: string;
  readonly ended?: unknown;
  readonly series?: {
    readonly played: number;
    readonly rounds: number;
    readonly nextAt?: number | null;
  } | null;
  readonly round?: { readonly id: string; readonly status: string } | null;
}

// One line of the file: seconds since the trace began, then the words.
export const line = (seconds: number, ...words: readonly string[]): string =>
  `${seconds.toFixed(1).padStart(7)} ${words.join(' ')}`;

// The server's state of the match in one line.
export function serverLine(m: ServerMatch): string {
  const s = m.series;
  const series = s
    ? `series ${String(s.played)}/${String(s.rounds)} nextAt=${String(s.nextAt ?? null)}`
    : 'series -';
  const round = m.round ? `${m.round.id.slice(0, 6)}:${m.round.status}` : '-';
  return `SERVER status=${m.status ?? '?'} ended=${String(m.ended !== null && m.ended !== undefined)} ${series} round=${round}`;
}

// One finished load of a page: its path after the API root, its answer and how long it took.
export function loadLine(method: string, url: string, answer: string, ms: number): string {
  return `${method} ${url.replace(/^.*\/api\/v1/, '')} ${answer} ${String(ms)}ms`;
}

function load(): { idle: number; total: number } {
  let idle = 0;
  let total = 0;
  for (const c of cpus()) {
    idle += c.times.idle;
    total += c.times.user + c.times.nice + c.times.sys + c.times.idle + c.times.irq;
  }
  return { idle, total };
}

// What the host page stands on now: the test ids above that exist, and the round view's status.
function standing(page: Page): Promise<string> {
  return page.evaluate((ids) => {
    const found = ids.filter((id) => document.querySelector(`[data-testid="${id}"]`) !== null);
    const status =
      document.querySelector('[data-testid="round-view"]')?.getAttribute('data-status') ?? '-';
    return `${found.join(',')} round-view=${status}`;
  }, STANDS);
}

// Starts the trace of one match: the host's watched page and the driver's page.
export function trace(host: Page, driver: Page, code: string, game: string): void {
  const dir = join(PLAY_FOLDER, game);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'trace.txt');
  writeFileSync(file, '');
  const begun = Date.now();
  const write = (...words: string[]): void => {
    appendFileSync(file, `${line((Date.now() - begun) / 1000, ...words)}\n`);
  };
  watchLoads(host, 'host', write);
  watchLoads(driver, 'driver', write);
  watchFrames(host, write);
  for (const id of ['mind-result', 'result', 'match-summary'])
    host
      .getByTestId(id)
      .first()
      .waitFor({ timeout: 0 })
      .then(() => {
        write('host page shows', id);
      })
      .catch(() => undefined);
  const api = `${gameUrl('').replace(/#\/$/, '')}api/v1`;
  let busy = false;
  let before = load();
  const tick = async (): Promise<void> => {
    if (busy) return;
    busy = true;
    const now = load();
    write(
      'CPU',
      `${String(Math.round((1 - (now.idle - before.idle) / (now.total - before.total)) * 100))} %`,
    );
    before = now;
    try {
      const asked = Date.now();
      const r = await driver.context().request.get(`${api}/matches/${code}`);
      const m = (await r.json()) as ServerMatch;
      write(serverLine(m), `answered in ${String(Date.now() - asked)}ms`);
      write('HOST PAGE', await standing(host));
    } catch (error) {
      write('tick failed', String(error).slice(0, 100));
    }
    busy = false;
  };
  setInterval(() => void tick(), TICK_MS).unref();
}

// The match's and the rounds' loads of a page: when each began, how it ended and how long it took.
function watchLoads(page: Page, name: string, write: (...words: string[]) => void): void {
  const began = new Map<Request, number>();
  page.on('request', (r) => {
    if (LOADS.test(r.url())) began.set(r, Date.now());
  });
  const ended = (r: Request, answer: string): void => {
    const at = began.get(r);
    if (at === undefined) return;
    began.delete(r);
    write(name, loadLine(r.method(), r.url(), answer, Date.now() - at));
  };
  page.on('requestfinished', (r) => {
    void r.response().then((res) => {
      ended(r, String(res?.status() ?? '?'));
    });
  });
  page.on('requestfailed', (r) => {
    ended(r, `FAILED ${r.failure()?.errorText ?? ''}`);
  });
}

// The socket frames that tell a page the match or a round changed.
function watchFrames(page: Page, write: (...words: string[]) => void): void {
  page.on('websocket', (ws) => {
    ws.on('framereceived', (f) => {
      const text = typeof f.payload === 'string' ? f.payload : '';
      if (FRAMES.test(text)) write('host frame', text.slice(0, 60));
    });
  });
}
