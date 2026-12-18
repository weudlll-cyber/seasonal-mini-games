/**
 * @file   apps/server/tools/previewWebsite.ts
 * @module server/tools
 * @brief  Development only: the game in website mode on this computer, behind the kit's local
 *         preview of the website (`pnpm preview:website`, kit K124).
 *
 * Responsibility: recreate the preview's own database (smg_preview, or the one SMG_PREVIEW_DB names; never
 *                 the dev database `smg`; SMG_PREVIEW_PORT and SMG_PREVIEW_SERVER_PORT move its two ports),
 *                 build the player client and the admin app as production does (the admin app
 *                 under /admin/, SMG_ADMIN_DIR), start a server in website mode on
 *                 127.0.0.1:3965 (refused where the port is taken) under /games/mini-games/ with a proxy secret made for this run
 *                 (never printed or written), and the kit's preview (`startPreview` of the testing entry,
 *                 K134) before it on 4410: it signs in four test members, a host, a player, a tester and a
 *                 watcher (each further one in a second or private window), and says the addresses itself,
 *                 and its
 *                 stand-in answers the account feed, so the server logs no failure of it. Ctrl+C,
 *                 or the server ending, stops both and drops the database; a run cut short leaves
 *                 it, and the next run replaces it.
 * Depends on:     node:child_process, node:crypto, node:fs, node:net, node:os, node:path,
 *                 node:url, ./database, @seasonal/kit/testing (startPreview), apps/web and apps/admin
 *                 (vite build),
 *                 docker
 * Used by:        apps/server/package.json script "preview:website", the root script of the name
 * Spec:           docs/spec/09-testing-strategy.md §1.1; docs/spec/07-integration.md §7;
 *                 docs/spec/10-repository-structure.md §4
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { DEFAULT_MEMBERS, startPreview, type Preview } from '@seasonal/kit/testing';

import {
  dropDatabase,
  localDatabase,
  migrateDatabase,
  recreateDatabase,
  startDevPostgres,
} from './database.js';

const SERVER_DIR = fileURLToPath(new URL('..', import.meta.url));
const WEB_DIR = fileURLToPath(new URL('../../web', import.meta.url));
const ADMIN_DIR = fileURLToPath(new URL('../../admin', import.meta.url));
// The owner's preview keeps these ports and its database; the review pictures' run (e2e/review.config)
// names its own three, so it never meets the owner's preview (docs/HOW-TO-CHECK.md §10).
const SERVER_PORT = Number(process.env['SMG_PREVIEW_SERVER_PORT'] ?? 3965);
// Not the kit's default 4400, which another game's preview on this computer may hold.
const SITE = `http://127.0.0.1:${process.env['SMG_PREVIEW_PORT'] ?? '4410'}`;
const DATABASE_NAME = process.env['SMG_PREVIEW_DB'] ?? 'smg_preview';
const SECRET_NAME = 'SMG_WEBSITE_PROXY_SECRET';

// The preview's database: the development PostgreSQL's, under a name of its own.
function previewDatabase() {
  if (process.env['NODE_ENV'] !== 'development' || process.env['SMG_DEV'] !== '1') {
    throw new Error('refused: run through `pnpm preview:website` (the development settings)');
  }
  const url = new URL(process.env['DATABASE_URL'] ?? '');
  url.pathname = `/${DATABASE_NAME}`;
  return localDatabase(url.toString());
}

// Another program on the port would answer /readyz in the preview server's place.
async function portFree(port: number): Promise<void> {
  await new Promise<void>((free, taken) => {
    const probe = createServer().once('error', taken);
    probe.listen(port, '127.0.0.1', () => {
      probe.close(() => {
        free();
      });
    });
  });
}

// One of the two clients (the player client, the admin app), built as the image builds it.
function buildClient(appDir: string, outDir: string): void {
  const vite = path.join(appDir, 'node_modules/vite/bin/vite.js');
  const args = [vite, 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'];
  // VITE_SMG_DEMO keeps the Quick Test and its demo match in the preview's build.
  const env = { ...process.env, NODE_ENV: 'production', VITE_SMG_DEMO: '1' };
  const built = spawnSync(process.execPath, args, { cwd: appDir, env, stdio: 'inherit' });
  if (built.status !== 0) throw new Error(`the client in ${appDir} did not build`);
}

// The server's settings in website mode (the kit's ADOPTION "The local preview").
function websiteEnv(databaseUrl: string, dir: string, secret: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    DATABASE_URL: databaseUrl,
    SMG_PORT: String(SERVER_PORT),
    SMG_LOG_LEVEL: 'warn',
    SMG_DATA_DIR: path.join(dir, 'data'),
    SMG_WEB_DIR: path.join(dir, 'web'),
    SMG_ADMIN_DIR: path.join(dir, 'admin'),
    SMG_AUTH_MODE: 'website',
    SMG_BASE_PATH: '/games/mini-games/',
    SMG_PUBLIC_URL: `${SITE}/games/mini-games/`,
    SMG_TRUSTED_PROXIES: '127.0.0.1',
    // The stand-in answers the feed (kit v0.46.0).
    SMG_WEBSITE_LOCAL_URL: SITE,
    SMG_WEBSITE_SYNC_TOKEN: randomBytes(32).toString('hex'),
    [SECRET_NAME]: secret,
  };
}

async function ready(server: ChildProcess): Promise<void> {
  const end = Date.now() + 90_000;
  while (Date.now() < end && server.exitCode === null) {
    const ok = await fetch(`http://127.0.0.1:${String(SERVER_PORT)}/readyz`).then(
      (r) => r.ok,
      () => false,
    );
    if (ok) return;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`the preview's server did not answer on ${String(SERVER_PORT)}`);
}

// The kit's preview in this process, with the kit's default members (`DEFAULT_MEMBERS`): a host,
// a player and a tester (K134, v0.50.0; the game does not read the tester's header yet, so that
// member is a player), and a fourth who only watches (the played match's spectator, `as=1004`).
function startSite(secret: string): Promise<Preview> {
  return startPreview({
    slug: 'mini-games',
    app: `http://127.0.0.1:${String(SERVER_PORT)}`,
    secretHeader: 'X-Smg-Proxy-Secret',
    secret,
    port: Number(new URL(SITE).port),
    members: [...DEFAULT_MEMBERS, { name: 'Preview Watcher', role: 'member', canHost: false }],
  });
}

const ended = (child: ChildProcess): Promise<unknown> =>
  child.exitCode === null ? new Promise((done) => child.once('exit', done)) : Promise.resolve();

// Until Ctrl+C or the server's end; then the preview and the server stop.
async function untilStopped(server: ChildProcess): Promise<void> {
  const signal = new Promise((done) => {
    for (const name of ['SIGINT', 'SIGTERM'] as const) process.once(name, done);
  });
  await Promise.race([signal, ended(server)]);
}

const db = previewDatabase();
await portFree(SERVER_PORT);
startDevPostgres();
await recreateDatabase(db);
await migrateDatabase(db);
const dir = mkdtempSync(path.join(tmpdir(), 'smg-preview-'));
let server: ChildProcess | null = null;
let preview: Preview | null = null;
try {
  buildClient(WEB_DIR, path.join(dir, 'web'));
  buildClient(ADMIN_DIR, path.join(dir, 'admin'));
  const secret = randomBytes(32).toString('hex');
  // The preview first: a page asked before the game answers gets the kit's wait page, and the
  // game's first read of the account feed finds the stand-in already there (no refused try).
  preview = await startSite(secret);
  server = spawn(process.execPath, ['--import=tsx', 'src/main.ts'], {
    cwd: SERVER_DIR,
    env: websiteEnv(db.url, dir, secret),
    stdio: 'inherit',
  });
  await ready(server);
  // The address and the members were said by the kit's startPreview as it started (v0.49.1).
  console.log(
    'The shared call is a stand-in: the real one is only on the website. Stop with Ctrl+C.',
  );
  await untilStopped(server);
} finally {
  await preview?.stop();
  server?.kill();
  await dropDatabase(db);
  rmSync(dir, { recursive: true, force: true });
}
