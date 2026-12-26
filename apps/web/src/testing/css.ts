/**
 * @file   apps/web/src/testing/css.ts
 * @module web/testing
 * @brief  For the tests that read a stylesheet as text: one place that finds the file.
 *
 * Responsibility: `readCss(import.meta.url, 'roundRows.css')` is the text of a file beside the
 *                 test (or, with `..`, in a folder next to it). In jsdom `import.meta.url` is
 *                 no file URL, and on Windows its path starts with a slash before the drive
 *                 letter, so the folder is worked out from the path as noFixedColours.test.ts does.
 * Depends on:     node:fs, node:path
 * Used by:        ../round/rows.test, ../round/closest.test, ../round/longNames.test,
 *                 ../round/owner.test
 * Spec:           docs/spec/09-testing-strategy.md §2
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

export function readCss(testUrl: string, file: string): string {
  const here = path.dirname(new URL(testUrl).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  return readFileSync(path.join(here, file), 'utf8');
}
