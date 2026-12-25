/**
 * @file   e2e/play/folder.ts
 * @module e2e/play
 * @brief  Where the played runs lie: the game's own folder from the root package.json.
 *
 * Responsibility: `SK_PLAY_OUT`, else the `folder` of package.json's "seasonalKit" entry, in the
 *                 home folder (the temp folder where there is no Windows), as sk-play resolves it
 *                 (kit K178: a game has its own preview port and folder; a second session works in
 *                 a clone with its own entry). Each branch's comparison history lies inside.
 * Depends on:     node:fs, node:os, node:path, node:url
 * Used by:        ../play.spec, ./push
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { readFileSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));

const { seasonalKit } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  seasonalKit: { folder: string };
};

export const PLAY_FOLDER = resolve(
  process.env['SK_PLAY_OUT'] ||
    resolve(platform() === 'win32' ? homedir() : tmpdir(), seasonalKit.folder),
);
