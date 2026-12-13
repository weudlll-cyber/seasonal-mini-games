/**
 * @file   e2e/play/badge.ts
 * @module e2e/play
 * @brief  Is the server that answers the one of this checkout's head?
 *
 * Responsibility: before every played run and every measurement by hand, the build badge of the
 *                 page on 127.0.0.1:4410 must name this checkout's commit; a server of another
 *                 checkout on the same port is never measured (round 22). `play.spec` calls it
 *                 before its first game; by hand, from `apps/server`:
 *                 `node --import=tsx ../../e2e/play/badge.ts`. It only reads the page.
 * Depends on:     node:child_process, node:url, ./folder, ./stage
 * Used by:        ../play.spec
 * Spec:           docs/HOW-TO-CHECK.md §2, §8
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { ROOT } from './folder.js';
import { gameUrl } from './stage.js';

const META = /<meta name="smg-build" content="([^"]*)"/;

// Throws where the answering server was built from another commit; answers the badge's commit.
export async function checkBadge(): Promise<string> {
  const head = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim();
  const page = await (await fetch(gameUrl(''))).text();
  const meta = META.exec(page)?.[1]?.replaceAll('&quot;', '"');
  const built =
    meta === undefined ? null : (JSON.parse(meta) as { commit: string; changed: boolean });
  if (built?.commit !== head) {
    throw new Error(
      `the server on the preview's port serves ${built?.commit ?? 'no build badge'}, this checkout is at ${head}`,
    );
  }
  return `${built.commit}${built.changed ? '*' : ''}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log(await checkBadge());
