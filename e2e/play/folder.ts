/**
 * @file   e2e/play/folder.ts
 * @module e2e/play
 * @brief  Where this checkout's played runs lie: a folder that names the repository and the branch.
 *
 * Responsibility: two sessions on one machine never write the same pictures (round 22: another
 *                 checkout overwrote a run's). `SK_PLAY_OUT`, else
 *                 `SeasonalPlay/<checkout folder>-<branch>` in the home folder.
 * Depends on:     node:child_process, node:os, node:path, git
 * Used by:        ../play.spec, ./push
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';

export const ROOT = resolve(new URL('../../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));

const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
  cwd: ROOT,
  encoding: 'utf8',
}).trim();

export const PLAY_FOLDER = resolve(
  process.env['SK_PLAY_OUT'] ||
    join(homedir(), 'SeasonalPlay', `${basename(ROOT)}-${branch.replace(/[^A-Za-z0-9._-]/g, '-')}`),
);
