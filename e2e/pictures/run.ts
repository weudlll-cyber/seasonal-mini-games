/**
 * @file   e2e/pictures/run.ts
 * @module e2e/pictures
 * @brief  The play-through pictures: every game once, or the games named.
 *
 * Responsibility: the proof that screens are right (DECISIONS O230). Needs the local preview
 *                 (`pnpm preview:website`, fresh database) and runs from the repository root:
 *                 `pnpm --filter @smg/server exec node --import=tsx ../../e2e/pictures/run.ts`,
 *                 optionally followed by game ids. A full run empties `reports/pictures/` first; a
 *                 run of named games replaces only their pictures and their lines of `probe.txt`.
 * Depends on:     node:fs, @playwright/test, ./games, ./stage
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import { chromium } from '@playwright/test';

import { listGame, mindGame } from './games.js';
import { OUT, screens } from './stage.js';

const GAMES = [
  'guess-the-number',
  'safecracker',
  'bomb-defusal',
  'seasonal-target',
  'mind-games',
] as const;

const named = process.argv.slice(2);
const probe = new URL('probe.txt', OUT);
if (named.length === 0) {
  rmSync(OUT, { recursive: true, force: true });
} else if (existsSync(probe)) {
  const kept = readFileSync(probe, 'utf8')
    .split('\n')
    .filter((line) => !named.some((game) => line.startsWith(`${game}-`)));
  writeFileSync(probe, kept.join('\n'));
}
const browser = await chromium.launch();
try {
  for (const game of named.length === 0 ? GAMES : named) {
    const both = await screens(browser);
    await (game === 'mind-games' ? mindGame(both) : listGame(both, game));
    await both.desk.context().close();
    await both.phone.context().close();
  }
} finally {
  await browser.close();
}
