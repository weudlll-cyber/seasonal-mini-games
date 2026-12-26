/**
 * @file   scripts/review-pictures.mjs
 * @module scripts
 * @brief  The kit's review pictures: one command that makes named screens of this game as PNG files.
 *
 * Responsibility: `pnpm review:pictures --out <folder> --port <port> [--kit <path>] [--screens a,b|all]
 *                 [--windows 1280x630@1.5,...] [--names long|short]`, run in a fresh clone of the working branch
 *                 (docs/HOW-TO-CHECK.md §10). It installs (with `--kit`, the kit from that tarball or
 *                 folder instead of the version in package.json: the clone's pnpm-workspace.yaml gets
 *                 one `overrides` line, which is why it belongs in a scratch clone), then runs
 *                 e2e/review.config.ts: the preview in website mode on `--port` and the next one,
 *                 on its own throwaway database `smg_review_<port>`, the screens of e2e/review/screens.ts at
 *                 the windows (default: the owner's three), one `<screen>-<window>.png` each in
 *                 `--out`. The bots have the demo button's long names (`--names long`, the default) or the Quick
 *                 Test's short ones. It never reads or writes a `.env` file and never touches the development
 *                 database; everything it starts is stopped by its own run and the database dropped, and the
 *                 command ends only when the preview's two ports are quiet again (a run started at once after
 *                 another would find its database dropped by the one before).
 * Depends on:     node:child_process, node:fs, node:net, node:path, node:timers/promises, pnpm, Docker (the development PostgreSQL)
 * Used by:        package.json script `review:pictures`
 * Spec:           docs/HOW-TO-CHECK.md §10
 */
import { spawnSync } from 'node:child_process';
import { connect } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function args(argv) {
  const out = { screens: 'all', windows: '', names: 'long' };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (['--out', '--port', '--kit', '--screens', '--windows', '--names'].includes(flag)) {
      out[flag.slice(2)] = argv[(i += 1)];
    } else throw new Error(`unknown argument ${flag}`);
  }
  return out;
}

// On Windows, pnpm by name is a .cmd shim, which node refuses to start without a shell (EINVAL).
// No shell is wanted: the PATH is searched for `pnpm.exe`, or for a `pnpm.cmd` shim and what it
// starts (`node_modules/pnpm/pnpm.exe` beside it, or its `bin/pnpm.cjs` run by node).
function windowsPnpm() {
  for (const dir of (process.env['PATH'] ?? '').split(';').filter(Boolean)) {
    const exe = resolve(dir, 'pnpm.exe');
    if (existsSync(exe)) return [exe, []];
    if (!existsSync(resolve(dir, 'pnpm.cmd'))) continue;
    const shimmed = resolve(dir, 'node_modules', 'pnpm', 'pnpm.exe');
    if (existsSync(shimmed)) return [shimmed, []];
    const script = resolve(dir, 'node_modules', 'pnpm', 'bin', 'pnpm.cjs');
    if (existsSync(script)) return [process.execPath, [script]];
  }
  throw new Error('pnpm was not found on the PATH; start this script with `pnpm review:pictures`');
}

// pnpm, as the script was started (`npm_execpath`: its JS file run by node, or its own binary), else by
// name (on Windows its own binary or script, see above).
function pnpm(params, env = {}) {
  const exec = process.env['npm_execpath'];
  const named = exec === undefined || !/pnpm/.test(exec);
  const [file, head] = named
    ? process.platform === 'win32'
      ? windowsPnpm()
      : ['pnpm', []]
    : /\.[cm]?js$/.test(exec)
      ? [process.execPath, [exec]]
      : [exec, []];
  const run = spawnSync(file, [...head, ...params], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  return run.status ?? 1;
}

// A step that must succeed.
function need(params, env) {
  const status = pnpm(params, env);
  if (status !== 0) process.exit(status);
}

// Whether something still listens on the port.
const listening = (port) =>
  new Promise((answer) => {
    const probe = connect({ port, host: '127.0.0.1' });
    probe.once('connect', () => {
      probe.destroy();
      answer(true);
    });
    probe.once('error', () => answer(false));
  });

const QUIET_POLL_MS = 500; // between two looks at the preview's ports
const QUIET_LIMIT_MS = 60_000; // how long the ports may stay busy before the run goes on
const DROP_GRACE_MS = 3_000; // for the preview's last step, dropping its database

// The preview stops after the run and drops its database as it does: a run started at once would find
// its database dropped under it. Wait until both ports are quiet, then a moment for that last step.
async function untilStopped(site) {
  const end = Date.now() + QUIET_LIMIT_MS;
  while (Date.now() < end && ((await listening(site)) || (await listening(site + 1)))) {
    await sleep(QUIET_POLL_MS);
  }
  await sleep(DROP_GRACE_MS);
}

// The kit build to put in: a tarball (`file:`) or a folder (`link:`), by one `overrides` line.
function useKit(kit) {
  const path = resolve(kit).replaceAll('\\', '/');
  const spec = `${statSync(kit).isDirectory() ? 'link' : 'file'}:${path}`;
  const file = resolve(ROOT, 'pnpm-workspace.yaml');
  const text = readFileSync(file, 'utf8');
  const line = /^overrides:\r?\n/m;
  if (!line.test(text))
    throw new Error('pnpm-workspace.yaml has no `overrides:` key to put the kit in');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  writeFileSync(file, text.replace(line, `overrides:${eol}  '@seasonal/kit': '${spec}'${eol}`));
}

const given = args(process.argv.slice(2));
if (!given.out || !given.port) throw new Error('--out <folder> and --port <free port> are needed');
if (!['long', 'short'].includes(given.names)) throw new Error('--names is long or short');
if (given.kit) useKit(given.kit);
need(['install', given.kit ? '--no-frozen-lockfile' : '--frozen-lockfile', '--ignore-scripts']);
need(['exec', 'playwright', 'install', 'chromium']);
const tested = pnpm(['exec', 'playwright', 'test', '-c', 'e2e/review.config.ts'], {
  SMG_REVIEW_PORT: given.port,
  SMG_REVIEW_OUT: resolve(given.out),
  SMG_REVIEW_SCREENS: given.screens,
  // Left out, the review spec takes the owner's three windows (e2e/ownerWindows.ts).
  ...(given.windows ? { SMG_REVIEW_WINDOWS: given.windows } : {}),
  SMG_REVIEW_NAMES: given.names,
});
await untilStopped(Number(given.port));
process.exit(tested);
