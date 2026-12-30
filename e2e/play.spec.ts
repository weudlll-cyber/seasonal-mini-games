/**
 * @file   e2e/play.spec.ts
 * @module e2e
 * @brief  The proof of a screen: every game's demo match played through and watched (sk-play).
 *
 * Responsibility: `pnpm play` (./play.config): for each game, the kit's `playMatch` in the day's
 *                 windows (or `SK_PLAY_SET=night`'s), into a folder of its own; then one page that
 *                 links the five, one summary and one comparison (the play workflow's K317 reads
 *                 both), in this checkout's own folder (./play/folder);
 *                 `SMG_PLAY_GAMES` (comma separated) plays only those. sk-play itself refuses a
 *                 server of another game or commit (the kit's build stamp, K178). Reports every finding and
 *                 fails only where the kit's run comparison names a NEW one (or a match did not
 *                 run); each game's line says which.
 * Depends on:     node:fs, node:path, @playwright/test, @seasonal/kit/testing, ./play/folder, ./play/script, ./play/stage
 * Spec:           docs/spec/09-testing-strategy.md §7; DECISIONS O231, O237; docs/HOW-TO-CHECK.md §8
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { test, type Browser } from '@playwright/test';
import { playMatch } from '@seasonal/kit/testing';

import { OWNER_SIZES } from './ownerWindows.js';
import { PLAY_FOLDER as OUT } from './play/folder.js';
import { demoScript } from './play/script.js';
import { SCREENS } from './play/screens.js';
import { SITE } from './play/stage.js';
import { GAMES } from './review/screens.js';

const chosen = process.env['SMG_PLAY_GAMES']?.split(',');
const played = GAMES.filter((g) => chosen === undefined || chosen.includes(g));

// One game's own limit: what the kit's loop waits for the match's end (`timing.maxMs`, given to it
// below, so the loop and the test share the value; the kit's own default is the same 900 s) and the
// time to open the pages, probe the last phase and write the reports. The test's limit is this
// times the games in the run.
const MATCH_MS = 900_000;
const GAME_LIMIT_MS = MATCH_MS + 120_000;

async function playGame(browser: Browser, game: string): Promise<string> {
  // The host's own page, beside the watched ones; its cookies are its own too.
  const { width, height } = OWNER_SIZES[1];
  const context = await browser.newContext({ viewport: { width, height } });
  try {
    const driver = await context.newPage();
    const { findings } = await playMatch(browser, demoScript(game, driver), {
      context: { baseURL: SITE },
      out: join(OUT, game),
      screens: SCREENS,
      timing: { maxMs: MATCH_MS },
    });
    return `${String(findings.length)} findings`;
  } finally {
    await context.close();
  }
}

// The page is made of names and texts of a run: none may add markup. (e2e/host-page/server.ts is a
// script of its own, with the same one-liner.)
const escapeHtml = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => `&#${String(c.charCodeAt(0))};`);

// One page and one summary over the games' own.
function writeIndex(results: ReadonlyMap<string, string>): void {
  const lines = [...results].map(
    ([game, said]) =>
      `<li><a href="${escapeHtml(game)}/index.html">${escapeHtml(game)}</a>: ${escapeHtml(said)}</li>`,
  );
  writeFileSync(
    join(OUT, 'index.html'),
    `<!doctype html><meta charset="utf-8"><title>Mini Games: the played matches</title>` +
      `<h1>The played matches</h1><ul>${lines.join('')}</ul>`,
  );
  const summaries = [...results.keys()].map((game) => {
    const file = join(OUT, game, 'summary.md');
    return existsSync(file) ? readFileSync(file, 'utf8') : `# ${game}\n\nno report`;
  });
  writeFileSync(join(OUT, 'summary.md'), summaries.join('\n\n'));
  // The play workflow (K317) reads a `compare.md` in the folder as "the matches ran to their end": it is
  // written only when every played game wrote its own, so a finding in a finished match stays a warning.
  const compares = [...results.keys()].map((game) => join(OUT, game, 'compare.md'));
  if (compares.every((file) => existsSync(file))) {
    writeFileSync(
      join(OUT, 'compare.md'),
      compares.map((file) => readFileSync(file, 'utf8')).join('\n\n'),
    );
  }
}

test('the demo matches', async ({ browser }) => {
  test.setTimeout(GAME_LIMIT_MS * Math.max(played.length, 1));
  console.log('pictures in', OUT);
  mkdirSync(OUT, { recursive: true });
  rmSync(join(OUT, 'compare.md'), { force: true }); // an earlier run's must not stand for this one
  const results = new Map<string, string>();
  const failed: string[] = [];
  for (const game of played) {
    try {
      results.set(game, await playGame(browser, game));
    } catch (error) {
      // sk-play's own words: a NEW finding (its reports are written) or why the match did not run.
      const said = error instanceof Error ? error.message : String(error);
      results.set(game, said);
      failed.push(`${game}: ${said}`);
    }
    console.log(game, results.get(game));
    writeIndex(results);
  }
  if (failed.length > 0) throw new Error(failed.join('\n'));
});
