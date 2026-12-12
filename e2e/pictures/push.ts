/**
 * @file   e2e/pictures/push.ts
 * @module e2e/pictures
 * @brief  The run's pictures on a branch of their own, and only the latest run's kept.
 *
 * Responsibility: DECISIONS O231. `node --import=tsx ../../e2e/pictures/push.ts <night>` (from
 *                 `apps/server`) builds an orphan commit of `reports/pictures/` with git plumbing
 *                 (no checkout, no worktree), pushes it to `shots/<night>`, then deletes every
 *                 other `shots/*` branch on origin and locally, the older images under `reports/`
 *                 and every older version folder of `SeasonalCompare/mini-games`.
 * Depends on:     node:child_process, node:fs, node:os, node:path
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const PICTURES = join(ROOT, 'reports', 'pictures');
const COMPARE = join(homedir(), 'SeasonalCompare', 'mini-games');
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;

const git = (args: readonly string[], input?: string): string =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', input }).trim();

const night = process.argv[2] ?? '';
if (!/^\d{4}-\d{2}-\d{2}(-[a-z])?$/.test(night)) throw new Error('usage: push.ts YYYY-MM-DD[-x]');
const branch = `shots/${night}`;

function commitPictures(): string {
  const entries = readdirSync(PICTURES)
    .sort()
    .map(
      (name) =>
        `100644 blob ${git(['hash-object', '-w', join(PICTURES, name)])}\t${name.replaceAll('\t', ' ')}`,
    );
  if (entries.length === 0) throw new Error('reports/pictures is empty');
  const tree = git(['mktree'], `${entries.join('\n')}\n`);
  const head = git(['rev-parse', '--short', 'HEAD']);
  const message = [
    `shots: play-through pictures of ${head} (DECISIONS O230)`,
    '',
    'Each game played through once as host, against 29 bots, at 1279 x 663 (150 %) and on a',
    'phone; probe.txt has the kit probe of each moment. Only the latest run is kept (O231).',
    '',
    'Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>',
  ].join('\n');
  return git(['commit-tree', tree, '-m', message]);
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

// Older images under reports/ (not the latest run's), and older sk-compare versions.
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

const commit = commitPictures();
git(['push', 'origin', `${commit}:refs/heads/${branch}`]);
console.log('pushed', branch, commit);
dropOldBranches();
dropOldFiles();
