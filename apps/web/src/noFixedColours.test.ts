/**
 * @file   apps/web/src/noFixedColours.test.ts
 * @module web
 * @brief  No component, game screen or shared part hard-codes a colour: every screen works in the
 *         light and dark theme.
 *
 * Responsibility: the kit's `findFixedColours` over the client, every game's web folder and the
 *                 shared UI package finds no hex colour in a .tsx, .ts or .css file, and no
 *                 `rgb()`/`rgba()` stands in them either; colours come from the tokens
 *                 (`packages/ui/src/tokens.css` is the one place that holds literals).
 * Depends on:     vitest, node:fs, node:path, node:url, @seasonal/kit/testing
 * Spec:           Bingo 01 §13; DECISIONS O301 (the audit of 2026-12-23, A2)
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { findFixedColours } from '@seasonal/kit/testing';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const WEB_FOLDERS = [
  join(ROOT, 'apps/web/src'),
  join(ROOT, 'packages/ui/src'),
  ...readdirSync(join(ROOT, 'games'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'registry')
    .map((entry) => join(ROOT, 'games', entry.name, 'web')),
];
const TOKENS = /tokens\.css$/;
const EXTENSIONS = ['.tsx', '.ts', '.css'];

// Every non-test file of a folder with a wanted ending (the kit's own walker is not exported).
function sourcesIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourcesIn(full);
    const wanted = EXTENSIONS.some((e) => entry.name.endsWith(e)) && !entry.name.includes('.test.');
    return wanted && !TOKENS.test(entry.name) ? [full] : [];
  });
}

describe('theme-safe components', () => {
  it('uses tokens, never a fixed hex colour, in the client, the games and the shared UI', () => {
    const found = findFixedColours(WEB_FOLDERS, { extensions: EXTENSIONS });
    expect(found.filter((line) => !/tokens\.css:\d+ /.test(line))).toEqual([]);
  });

  it('uses tokens, never rgb() or rgba(), outside the token file', () => {
    const found = WEB_FOLDERS.flatMap(sourcesIn).filter((file) =>
      /\brgba?\(/.test(readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')),
    );
    expect(found).toEqual([]);
  });
});
