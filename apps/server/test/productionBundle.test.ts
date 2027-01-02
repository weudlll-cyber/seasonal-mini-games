/**
 * @file   apps/server/test/productionBundle.test.ts
 * @module server/test
 * @brief  The production builds of server, player client and admin app carry no development
 *         code and no developer comments.
 *
 * Responsibility: build the server bundle (build.mjs), the player client and the admin app
 *                 (vite build) into temporary folders and fail when any shipped file (source maps
 *                 aside: they quote the sources, comments included) contains a marker of
 *                 development code: the Quick Test route or page, the dev sign-in menu,
 *                 or the development server address (the client is built without VITE_SMG_DEMO,
 *                 so the one Quick Test flag, web/src/shell/quickTestBuilt, is false); and the server bundle imports no
 *                 workspace package (@smg/*, @smg-game/*) and not the shared kit (@seasonal/kit,
 *                 a dev dependency), which the image does not ship.
 *                 The pages and the kit's early theme script, which Vite and the kit's
 *                 themeInit() would ship as they are, hold no comment (owner decision O128,
 *                 ../../web/productionFiles).
 * Depends on:     vitest, @seasonal/kit/devtools (devMarkersIn, KIT_DEV_MARKERS),
 *                 node:child_process, node:fs
 * Spec:           Bingo 09 §1; Bingo 03 §13
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { devMarkersIn, KIT_DEV_MARKERS } from '@seasonal/kit/devtools';
import { afterAll, describe, expect, it } from 'vitest';

// 'data-sk-bench-error' is the screen bench's page (web/src/bench), 'window.__game' its recorder's probe.
const DEV_MARKERS = [
  'dev/quicktest',
  'dev-sign-in',
  'Quick Test',
  '127.0.0.1:3910',
  'data-sk-bench-error',
  '__game',
];
const SERVER_DIR = path.resolve(import.meta.dirname, '..');
const WEB_DIR = path.resolve(SERVER_DIR, '../web');
const ADMIN_DIR = path.resolve(SERVER_DIR, '../admin');
// A developer comment in HTML, CSS or JavaScript.
const COMMENT = /<!--|\/\*|^\s*\/\//m;
const out = mkdtempSync(path.join(tmpdir(), 'smg-bundle-'));

afterAll(() => {
  rmSync(out, { recursive: true, force: true });
});

// As the Dockerfile builds: Vitest's NODE_ENV=test would make Vite build in development mode.
function run(cwd: string, args: readonly string[]): void {
  // VITE_SMG_DEMO of the caller's shell is dropped: it would keep the Quick Test in the client.
  const { VITE_SMG_DEMO: _demo, ...inherited } = process.env;
  const env = { ...inherited, NODE_ENV: 'production' };
  const result = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8' });
  expect(result.status, result.stderr).toBe(0);
}

// An app's production build into <out>/<name>; its folder.
function viteBuild(appDir: string, name: string): string {
  const dir = path.join(out, name);
  const vite = path.join(appDir, 'node_modules/vite/bin/vite.js');
  run(appDir, [vite, 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error']);
  expect(readdirSync(dir)).toContain('index.html');
  return dir;
}

const text = (dir: string, file: string) => readFileSync(path.join(dir, file), 'utf8');

// "file: marker" for every shipped file below <dir> that holds a marker: the kit's scan, with
// its markers (its dev menu, its dev sign-in check) and the game's.
const markersIn = (dir: string): readonly string[] =>
  devMarkersIn(dir, [...KIT_DEV_MARKERS, ...DEV_MARKERS]);

describe('production bundles', () => {
  it('leave the development modules out of the server bundle', () => {
    const dir = path.join(out, 'server');
    run(SERVER_DIR, ['build.mjs', dir]);
    expect(readdirSync(dir)).toContain('main.js');
    expect(markersIn(dir)).toEqual([]);
    // The image ships no workspace package and not the kit: each must be inside the bundle (a
    // game's sources are TypeScript, which Node refuses to load from node_modules; found by the
    // installer test; the kit is a dev dependency, its git-hosted install needs git).
    for (const entry of ['main.js', 'cli.js']) {
      const text = readFileSync(path.join(dir, entry), 'utf8');
      expect(text, entry).not.toMatch(/from\s*["'](@smg(-game)?\/|@seasonal\/kit)/);
    }
  }, 60_000);

  it('leave Quick Test, the dev sign-in and the dev server address out of the client', () => {
    const dir = viteBuild(WEB_DIR, 'web');
    expect(markersIn(dir)).toEqual([]);
    expect(text(dir, 'index.html')).not.toMatch(COMMENT);
    expect(text(dir, 'theme-init.js')).not.toMatch(COMMENT);
    // Still the theme script: minified, not emptied.
    expect(text(dir, 'theme-init.js')).toContain('data-theme');
  }, 120_000);

  it('ship the admin page without its comments', () => {
    const dir = viteBuild(ADMIN_DIR, 'admin');
    expect(text(dir, 'index.html')).not.toMatch(COMMENT);
    // The admin app's screen bench (admin/src/bench: `window.__admin`, the recordings' hand-over) is left out.
    expect(devMarkersIn(dir, ['__admin', '__benchRecordings', 'data-sk-bench-error'])).toEqual([]);
  }, 120_000);
});
