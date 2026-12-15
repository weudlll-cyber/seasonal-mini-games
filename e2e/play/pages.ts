/**
 * @file   e2e/play/pages.ts
 * @module e2e/play
 * @brief  The pictures of a played match's picture page, each as a file of its own.
 *
 * Responsibility: reads sk-play's `index.html` (self-contained, the kit's `playPage`) and writes
 *                 every picture of its phase sections into a folder, named by phase, match time,
 *                 role, window and moment, so that each can be opened alone. The findings' own
 *                 pictures repeat a moment and are left out; `findings.json` says what was found.
 * Depends on:     node:fs, node:path
 * Used by:        ./push
 * Spec:           docs/spec/09-testing-strategy.md §7; docs/HOW-TO-CHECK.md §8
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PART =
  /<h2>([^<]*)<\/h2>|<h3>([^<]*)<\/h3>|<figcaption>([^<]*)<\/figcaption>|<img [^>]*src="data:image\/jpeg;base64,([^"]+)">/g;

interface At {
  phase: string;
  role: string;
  moment: string;
  // The picture's number under one caption: a frame sequence has several.
  frame: number;
}

// "1279x663 @1.5 · change · 0:14" as "0m14-<role>-1279x663-change".
function nameOf(role: string, caption: string): string {
  const [window = '', when = '', time = ''] = caption.split(' · ');
  return `${time.replace(':', 'm')}-${role}-${window.split(' ')[0] ?? ''}-${when}`;
}

// Writes the page's phase pictures into `into/<phase>/`; how many there were.
export function extract(page: string, into: string): number {
  const at: At = { phase: '', role: '', moment: '', frame: 0 };
  let count = 0;
  for (const [, h2, h3, caption, data] of readFileSync(page, 'utf8').matchAll(PART)) {
    if (h2 !== undefined) at.phase = h2.startsWith('Findings') ? '' : h2;
    else if (h3 !== undefined) at.role = h3;
    else if (caption !== undefined) {
      at.moment = nameOf(at.role, caption);
      at.frame = 0;
    } else if (data !== undefined && at.phase !== '') {
      at.frame += 1;
      count += 1;
      const dir = join(into, at.phase);
      mkdirSync(dir, { recursive: true });
      const suffix = at.moment.endsWith('-motion') ? `-${String(at.frame)}` : '';
      writeFileSync(join(dir, `${at.moment}${suffix}.jpg`), Buffer.from(data, 'base64'));
    }
  }
  return count;
}
