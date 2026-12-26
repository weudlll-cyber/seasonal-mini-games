/**
 * @file   e2e/play/push.ts
 * @module e2e/play
 * @brief  The played matches' pictures on a branch of their own, and only the latest run's kept.
 *
 * Responsibility: DECISIONS O231, O233. `node --import=tsx ../../e2e/play/push.ts <night>` (from
 *                 `apps/server`) writes each picture of the run's pages into `reports/play/`
 *                 (git-ignored) with each game's summary, findings, comparison and history and a
 *                 `play-through.txt`, builds an orphan commit of it with git plumbing (no checkout, no worktree), pushes it to `shots/<night>`,
 *                 then deletes every other `shots/*` branch on origin and locally, the older images
 *                 under `reports/` and every older version folder of `SeasonalCompare/mini-games`.
 *                 The commit message lists the owner's windows from ../ownerWindows; a
 *                 `Co-Authored-By` line is added only when SMG_SHOTS_TRAILER holds one.
 * Depends on:     node:child_process, node:fs, node:os, node:path, ../ownerWindows, ./folder, ./pages
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

import { OWNER_SIZES } from '../ownerWindows.js';
import { PLAY_FOLDER as PLAY, ROOT } from './folder.js';
import { extract } from './pages.js';

const PICTURES = join(ROOT, 'reports', 'play');
const COMPARE = join(homedir(), 'SeasonalCompare', 'mini-games');
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;

const git = (args: readonly string[], input?: string): string =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', input }).trim();

const night = process.argv[2] ?? '';
if (!/^\d{4}-\d{2}-\d{2}(-[a-z])?$/.test(night)) throw new Error('usage: push.ts YYYY-MM-DD[-x]');
const branch = `shots/${night}`;

// The run's folder as files: each game's pictures, summary, findings, comparison and history, and
// one text of what was played (`play-through.txt`).
function collect(): number {
  rmSync(PICTURES, { recursive: true, force: true });
  let count = 0;
  const played: string[] = [];
  for (const e of readdirSync(PLAY, { withFileTypes: true })) {
    const page = join(PLAY, e.name, 'index.html');
    if (!e.isDirectory() || !existsSync(page)) continue;
    const into = join(PICTURES, e.name);
    mkdirSync(into, { recursive: true });
    const pictures = extract(page, into);
    count += pictures;
    for (const file of ['summary.md', 'findings.json', 'compare.md']) {
      copyFileSync(join(PLAY, e.name, file), join(into, file));
    }
    cpSync(join(PLAY, e.name, 'history'), join(into, 'history'), { recursive: true });
    const summary = readFileSync(join(PLAY, e.name, 'summary.md'), 'utf8');
    played.push(`${e.name}: ${String(pictures)} pictures\n\n${summary}`);
  }
  if (count === 0) throw new Error(`no pictures in ${PLAY}`);
  const head = `Played matches of ${git(['rev-parse', '--short', 'HEAD'])}, from ${basename(PLAY)}`;
  writeFileSync(join(PICTURES, 'play-through.txt'), `${head}\n\n${played.join('\n')}`);
  return count;
}

// The git tree of a folder.
function treeOf(dir: string): string {
  const entries = readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map((e) => {
      const path = join(dir, e.name);
      return e.isDirectory()
        ? `040000 tree ${treeOf(path)}\t${e.name}`
        : `100644 blob ${git(['hash-object', '-w', path])}\t${e.name}`;
    });
  return git(['mktree'], `${entries.join('\n')}\n`);
}

function commitPictures(): string {
  const head = git(['rev-parse', '--short', 'HEAD']);
  const windows = OWNER_SIZES.map((s) => `${String(s.width)} x ${String(s.height)}`).join(', ');
  const trailer = process.env['SMG_SHOTS_TRAILER'];
  const message = [
    `shots: the played matches of ${head} (DECISIONS O233)`,
    '',
    `Each game's demo match watched as host, player, player out and spectator at ${windows}`,
    "(the owner's windows); findings.json holds the kit probe's findings. Only the latest run is",
    'kept (O231).',
    ...(trailer ? ['', trailer] : []),
  ].join('\n');
  return git(['commit-tree', treeOf(PICTURES), '-m', message]);
}

function dropOldBranches(): void {
  const names = (out: string, prefix: string) =>
    out
      .split('\n')
      .filter((line) => line.includes(prefix))
      .map((line) => line.slice(line.indexOf(prefix) + prefix.length).trim())
      .filter((name) => name !== '' && `shots/${name}` !== branch);
  for (const name of names(
    git(['ls-remote', '--heads', 'origin', 'shots/*']),
    'refs/heads/shots/',
  )) {
    git(['push', 'origin', '--delete', `shots/${name}`]);
    console.log('deleted on origin', `shots/${name}`);
  }
  const local = git(['for-each-ref', '--format=%(refname)', 'refs/heads/shots']);
  for (const name of names(local, 'refs/heads/shots/')) {
    git(['branch', '-D', `shots/${name}`]);
    console.log('deleted locally', `shots/${name}`);
  }
}

// Older images under reports/ (not this run's), and older sk-compare versions.
function dropOldFiles(): void {
  const walk = (dir: string): number => {
    let removed = 0;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (path === PICTURES) continue;
      if (e.isDirectory()) removed += walk(path);
      else if (IMAGE.test(e.name)) {
        rmSync(path);
        removed += 1;
      }
    }
    return removed;
  };
  console.log('old images deleted under reports/:', walk(join(ROOT, 'reports')));
  if (!existsSync(COMPARE)) return;
  const order = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });
  for (const version of readdirSync(COMPARE).sort(order).slice(0, -1)) {
    rmSync(join(COMPARE, version), { recursive: true, force: true });
    console.log('deleted compare folder', version);
  }
}

console.log('pictures', collect());
const commit = commitPictures();
git(['push', 'origin', `${commit}:refs/heads/${branch}`]);
console.log('pushed', branch, commit);
dropOldBranches();
dropOldFiles();
