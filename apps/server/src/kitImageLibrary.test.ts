/**
 * @file   apps/server/src/kitImageLibrary.test.ts
 * @module server
 * @brief  The repository's copy of the kit's image script is the pinned kit's, byte for byte.
 *
 * Responsibility: the installer verifies the release image before it has any image to take the
 *                 kit's scripts from, so ops/kit/ops/lib/image.sh lies in the repository; a kit
 *                 move that leaves the copy behind fails here (T454).
 * Depends on:     node:fs, node:module, vitest, @seasonal/kit (the installed package's ops folder)
 * Spec:           docs/spec/10-repository-structure.md §6
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('the copy of the kit’s image script', () => {
  it('is the installed kit’s file', () => {
    expect(read('../../../ops/kit/ops/lib/image.sh')).toBe(
      read('../node_modules/@seasonal/kit/ops/lib/image.sh'),
    );
  });
});
