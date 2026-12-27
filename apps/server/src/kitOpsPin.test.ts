/**
 * @file   apps/server/src/kitOpsPin.test.ts
 * @module server
 * @brief  The installer's pin of the kit's ops bundle is the installed kit's.
 *
 * Responsibility: ops/lib/kitops.sh pins one tag and one SHA-256; a kit move that leaves them
 *                 behind fails here, in `pnpm verify`, as the byte-for-byte copy test of the
 *                 kit's image script did before the bundle (T475): the tag is the installed
 *                 kit's version, and the checksum is that of the bundle built from the installed
 *                 kit's `ops/lib/image.sh`, built by the kit's own scripts/ops-bundle.sh from the
 *                 installed package (shipped since v0.49.1; its modes are its own, so the bytes
 *                 are the same on every checkout, ADOPTION "Checking the ops bundle's pin").
 *                 While the kit is a release candidate the tag stays the last release's (below).
 *                 The installer's own lines are tested by ops/test/kitops.test.sh.
 * Depends on:     node:child_process, node:fs, node:os, node:path, vitest, @seasonal/kit (the
 *                 installed package, with its scripts/ops-bundle.sh)
 * Spec:           docs/spec/10-repository-structure.md §6
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const path = (rel: string): string => fileURLToPath(new URL(rel, import.meta.url));
const pin = (name: string): string =>
  new RegExp(`^${name}=(\\S+)$`, 'm').exec(
    readFileSync(path('../../../ops/lib/kitops.sh'), 'utf8'),
  )?.[1] ?? '';

// The kit is pinned at a release-candidate commit of v0.68.0, but the ops bundle is published only
// per tag, so the installer still pins the last tagged release. With the v0.68.0 tag this constant
// goes: SK_OPS_TAG and SK_OPS_SHA256 move, and both tests compare with the installed kit again
// (BACKLOG, Kit: "with the v0.68.0 tag").
const OPS_TAG_UNTIL_KIT_TAG = 'v0.67.6';

describe('the pin of the kit’s ops bundle', () => {
  const kit = path('../node_modules/@seasonal/kit');

  it('names the last tagged release while the kit is pinned at a candidate', () => {
    expect(pin('SK_OPS_TAG')).toBe(OPS_TAG_UNTIL_KIT_TAG);
  });

  it('is a checksum, and the installed kit can build its bundle', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kitops-'));
    try {
      const tag = pin('SK_OPS_TAG');
      const built = spawnSync(
        'bash',
        [`${kit}/scripts/ops-bundle.sh`.replaceAll('\\', '/'), tag, dir.replaceAll('\\', '/')],
        { encoding: 'utf8' },
      );
      expect(built.status, built.stderr).toBe(0);
      // Not equal to the installed kit's bundle until the tag (its image script has changed).
      expect(pin('SK_OPS_SHA256')).toMatch(/^[0-9a-f]{64}$/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
