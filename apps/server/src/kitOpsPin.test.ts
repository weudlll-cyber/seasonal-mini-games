/**
 * @file   apps/server/src/kitOpsPin.test.ts
 * @module server
 * @brief  The installer's pin of the kit's ops bundle is the installed kit's.
 *
 * Responsibility: ops/lib/kitops.sh pins one tag and one SHA-256; a kit move that leaves them
 *                 behind fails here, in `pnpm verify`, as the byte-for-byte copy test of the
 *                 kit's image script did before the bundle (T475): the tag is the installed
 *                 kit's version, and the checksum is that of the bundle built from the installed
 *                 kit's `ops/lib/image.sh` the way the kit's scripts/ops-bundle.sh builds it, with the file's mode fixed to the
 *                 release asset's (rwxr-xr-x): the kit's script keeps the checkout's own mode, which
 *                 is 644 in git and in a Linux install, so the bytes would differ by machine.
 *                 The installer's own lines are tested by ops/test/kitops.test.sh.
 * Depends on:     node:child_process, node:fs, vitest, @seasonal/kit (the installed package)
 * Spec:           docs/spec/10-repository-structure.md §6
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const path = (rel: string): string => fileURLToPath(new URL(rel, import.meta.url));
const pin = (name: string): string =>
  new RegExp(`^${name}=(\\S+)$`, 'm').exec(
    readFileSync(path('../../../ops/lib/kitops.sh'), 'utf8'),
  )?.[1] ?? '';

describe('the pin of the kit’s ops bundle', () => {
  const kit = path('../node_modules/@seasonal/kit');

  it('names the installed kit’s version', () => {
    const { version } = JSON.parse(readFileSync(`${kit}/package.json`, 'utf8')) as {
      version: string;
    };
    expect(pin('SK_OPS_TAG')).toBe(`v${version}`);
  });

  it('is the checksum of the installed kit’s bundle', () => {
    const built = spawnSync(
      'bash',
      [
        '-c',
        `tar --sort=name --mtime='2000-01-01 00:00:00 UTC' --owner=0 --group=0 --numeric-owner --mode='u=rwx,go=rx' -C "$1" -cf - ops/lib/image.sh | gzip -n -9 | sha256sum`,
        '_',
        kit.replaceAll('\\', '/'),
      ],
      { encoding: 'utf8' },
    );
    expect(built.stdout.split(' ')[0]).toBe(pin('SK_OPS_SHA256'));
  });
});
