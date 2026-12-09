/**
 * @file   apps/web/buildBadge.ts
 * @module web
 * @brief  The build badge's values, written into the page as `<meta name="smg-build">`.
 *
 * Responsibility: the short commit, whether the working tree has changes that commit does not hold,
 *                 the day, and in `vite dev` the branch (DECISIONS T346), for src/shell/BuildBadge.
 *                 They are asked of git each time the page is made: once by `vite build`, on every
 *                 page load by `vite dev`, so a dev server (or a browser test's) that runs on while
 *                 commits are made or the branch changes names what it serves now, not what was
 *                 checked out at its start. A tree with changes to tracked files is marked: pictures
 *                 taken before their work was committed named the commit before it, as if they
 *                 showed that one (the fix round's item 1). A Docker build has no .git: the release
 *                 passes the commit in SMG_BUILD_COMMIT and the tree counts as unchanged.
 * Depends on:     vite, node:child_process, git
 * Used by:        ./vite.config.ts
 * Spec:           docs/spec/10-repository-structure.md §4
 */
import { execFileSync } from 'node:child_process';

import type { Plugin } from 'vite';

// One git answer, or null without git.
function git(args: readonly string[]): string | null {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

// The badge's values. Files git does not track (a throw-away spec) are no change of the build.
function buildInfo(dev: boolean) {
  const given = process.env['SMG_BUILD_COMMIT'];
  // A release passes the full commit; the badge names its first seven digits.
  const commit = given ?? git(['rev-parse', '--short', 'HEAD']);
  const changes = given === undefined ? git(['status', '--porcelain', '--untracked-files=no']) : '';
  return {
    commit: commit === null || commit === '' ? 'unknown' : commit.slice(0, 7),
    changed: changes !== null && changes !== '',
    date: process.env['SMG_BUILD_DATE'] ?? new Date().toISOString().slice(0, 10),
    // A checkout without a branch (CI's pull-request merge) says so.
    branch: dev ? git(['branch', '--show-current']) || 'detached HEAD' : null,
  };
}

export function buildBadge(dev: boolean): Plugin {
  return {
    name: 'smg-build-badge',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { name: 'smg-build', content: JSON.stringify(buildInfo(dev)) },
        injectTo: 'head',
      },
    ],
  };
}
