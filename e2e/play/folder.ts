/**
 * @file   e2e/play/folder.ts
 * @module e2e/play
 * @brief  Where the played runs lie: the kit's folder rule, asked from this checkout's root.
 *
 * Responsibility: `playOutFolder` of the kit (K315) answers `SK_PLAY_OUT`, else the `folder` of
 *                 package.json's "seasonalKit" entry; the rule is the kit's alone, this file only
 *                 hands it the root's entry, because the kit reads the entry of the working folder
 *                 (`pnpm play` runs at the root, `push.ts` from apps/server). Each branch's
 *                 comparison history lies inside the folder.
 * Depends on:     node:fs, node:path, node:url, @seasonal/kit/testing
 * Used by:        ../play.spec, ./push
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { playOutFolder } from '@seasonal/kit/testing';

export const ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));

// The kit's own override of the entry's source (JSON); an own one is kept.
const { seasonalKit } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  seasonalKit: unknown;
};
process.env['SK_GAME_CONFIG'] ||= JSON.stringify(seasonalKit);

export const PLAY_FOLDER = playOutFolder();
