/**
 * @file   e2e/play/compare.ts
 * @module e2e/play
 * @brief  A played run's findings kept as data, and compared with the run before it.
 *
 * Responsibility: DECISIONS O237, "a repair must not create a new fault". From `apps/server`:
 *                 `node --import=tsx ../../e2e/play/compare.ts keep <sha> [<git ref>]` writes the
 *                 run's findings (the play folder's, or a shots branch's) to `docs/runs/<sha>.json`;
 *                 `... table <earlier sha> <sha>` writes `docs/runs/<sha>-vs-<earlier>.md` with the
 *                 NEW, GONE and STAYED findings and their counts by kind. A finding is the same when
 *                 game, role, window, kind and words are, names and numbers left out. Faults
 *                 seen only in pictures are added by hand to the file's `seen` list. Goes when the
 *                 kit's sk-play does this itself (kit v0.63.0).
 * Depends on:     node:child_process, node:fs, node:os, node:path
 * Spec:           docs/HOW-TO-CHECK.md §8
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const PLAY = process.env['SK_PLAY_OUT'] || join(homedir(), 'SeasonalPlay', 'mini-games');
const RUNS = join(ROOT, 'docs', 'runs');
const GAMES = [
  'guess-the-number',
  'safecracker',
  'bomb-defusal',
  'seasonal-target',
  'mind-games',
] as const;
const KINDS = ['text size', 'overlap', 'cut', 'sign', 'other'] as const;

interface Raw {
  role: string;
  window: string;
  phase: string;
  at: number;
  kind: string;
  what: string;
}
interface Finding extends Raw {
  game: string;
}
interface Run {
  sha: string;
  findings: Finding[];
  // Faults seen in the pictures and not by the probe, by hand.
  seen: string[];
}

// The words without what chance changes: the quoted element text and every number.
const words = (what: string): string => what.replace(/"[^"]*"/g, '""').replace(/\d+(\.\d+)?/g, '#');
// The same fault is the same element: the phase is where the probe happened to sample it, and the
// kit's `sk-scroll-box` class on a box names no other box.
const keyOf = (f: Finding): string =>
  [f.game, f.role, f.window, f.kind, words(f.what).replaceAll('.sk-scroll-box', '')].join('|');

function kindOf(kind: string): (typeof KINDS)[number] {
  if (/^sign/i.test(kind)) return 'sign';
  if (/textSize|offScale/i.test(kind)) return 'text size';
  if (/overlap/i.test(kind)) return 'overlap';
  if (/clipped|collapsed|cut/i.test(kind)) return 'cut';
  return 'other';
}

// The findings file of one game, from the play folder or from a shots branch; none: not played.
function readGame(game: string, ref: string | undefined): Raw[] {
  if (ref !== undefined) {
    const text = execFileSync('git', ['show', `${ref}:${game}/findings.json`], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(text) as Raw[];
  }
  const file = join(PLAY, game, 'findings.json');
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Raw[]) : [];
}

const fileOf = (sha: string): string => join(RUNS, `${sha}.json`);
const load = (sha: string): Run => JSON.parse(readFileSync(fileOf(sha), 'utf8')) as Run;

// One entry a finding, at the first match time it showed.
function keep(sha: string, ref: string | undefined): void {
  const first = new Map<string, Finding>();
  for (const game of GAMES) {
    for (const r of [...readGame(game, ref)].sort((a, b) => a.at - b.at)) {
      const { role, window, phase, at, kind, what } = r;
      const f = { game, role, window, phase, at, kind, what: words(what).slice(0, 200) };
      if (!first.has(keyOf(f))) first.set(keyOf(f), f);
    }
  }
  const seen = existsSync(fileOf(sha)) ? load(sha).seen : [];
  const run: Run = { sha, findings: [...first.values()], seen };
  mkdirSync(RUNS, { recursive: true });
  writeFileSync(fileOf(sha), `${JSON.stringify(run, null, 2)}\n`);
  console.log('kept', run.findings.length, 'findings of', sha);
}

const clock = (ms: number): string => {
  const s = Math.round(ms / 1000);
  return `${String(Math.floor(s / 60))}m${String(s % 60).padStart(2, '0')}`;
};

// One row for the findings that differ only in role, window and time.
function rows(list: readonly Finding[]): string[] {
  const groups = new Map<string, Finding[]>();
  for (const f of list) {
    const key = [f.game, f.phase, f.kind, f.what].join('|');
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  return [...groups.values()].map((g) => {
    const [f] = g as [Finding, ...Finding[]];
    const where = g.map((x) => `${x.role} ${x.window} ${clock(x.at)}`).join(', ');
    const what = f.what.slice(0, 120).replaceAll('|', '/');
    return `| ${f.game} | ${f.phase} | ${f.kind} | ${what} | ${where} |`;
  });
}

function table(earlier: string, sha: string): void {
  const before = new Map(load(earlier).findings.map((f) => [keyOf(f), f]));
  const now = new Map(load(sha).findings.map((f) => [keyOf(f), f]));
  const parts = {
    NEW: [...now].filter(([k]) => !before.has(k)).map(([, f]) => f),
    GONE: [...before].filter(([k]) => !now.has(k)).map(([, f]) => f),
    STAYED: [...now].filter(([k]) => before.has(k)).map(([, f]) => f),
  };
  const counts = Object.entries(parts).map(([name, list]) => {
    const by = KINDS.map((k) => list.filter((f) => kindOf(f.kind) === k).length);
    return `| ${name} | ${by.join(' | ')} | ${String(list.length)} |`;
  });
  const head = `| | ${KINDS.join(' | ')} | all |\n| --- | ${'--- | '.repeat(KINDS.length + 1)}`;
  const sections = Object.entries(parts).map(
    ([name, list]) =>
      `## ${name}\n\n| Game | Phase | Kind | What | Role, window, match time |\n| --- | --- | --- | --- | --- |\n${rows(list).join('\n')}`,
  );
  const text = `# Played run ${sha} against ${earlier}\n\n${head}\n${counts.join('\n')}\n\n${sections.join('\n\n')}\n`;
  writeFileSync(join(RUNS, `${sha}-vs-${earlier}.md`), text);
  console.log(counts.join('\n'));
}

const [verb, a = '', b] = process.argv.slice(2);
if (verb === 'keep' && a !== '') keep(a, b);
else if (verb === 'table' && a !== '' && b !== undefined) table(a, b);
else throw new Error('usage: compare.ts keep <sha> [<git ref>] | table <earlier sha> <sha>');
