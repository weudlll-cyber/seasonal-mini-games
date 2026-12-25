// @file   docs/audit/check-ledger.mjs
// @module audit
// @brief  Builds LEDGER-2026-12-25.md from the slice result files and compares it with git ls-files.
//
// Responsibility: merge `path | read | findings` lines of docs/audit/parts/*.result.md into the ledger;
//                 print files missing from the ledger, files still open, and unknown ledger paths.
// Usage:          node docs/audit/check-ledger.mjs   (from the repository root)
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Always work in the repository this script lives in, whatever the caller's directory is.
process.chdir(fileURLToPath(new URL('../..', import.meta.url)));

const skip =
  /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$|(^|\/)dist\/|^docs\/archive\/|^docs\/audit\/|\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|mp3|ogg|wav|mp4|webm|zip|gz|svg|avif)$/i;
const tracked = execSync('git ls-files', { maxBuffer: 1e8 })
  .toString()
  .split('\n')
  .filter((f) => f && !skip.test(f))
  .filter((f) => !readFileSync(f).includes(0));

const done = new Map();
for (const name of readdirSync('docs/audit/parts').filter((n) => n.endsWith('.result.md'))) {
  const ledger = readFileSync(`docs/audit/parts/${name}`, 'utf8').split('## FINDINGS')[0];
  for (const line of ledger.split('\n')) {
    const m = /^(\S.*?) \| read \| (.*)$/.exec(line.trim());
    if (m) done.set(m[1].replace(/\\/g, '/'), m[2].trim());
  }
}

const rows = tracked.map((f) => {
  const lines = readFileSync(f, 'utf8').split('\n').length;
  const r = done.get(f);
  return `${f} | ${lines} | ${r === undefined ? 'open' : 'read'} | ${r ?? ''}`;
});
writeFileSync(
  'docs/audit/LEDGER-2026-12-25.md',
  `# Audit ledger 2026-12-25\n\nOne line per file: path | lines | status | findings. From git ls-files (no lockfiles, dist/, images and binaries, docs/archive/).\n\n${rows.join('\n')}\n`,
);

const set = new Set(tracked);
const missing = tracked.filter((f) => !done.has(f));
const unknown = [...done.keys()].filter((f) => !set.has(f));
const open = rows.filter((r) => r.includes(' | open | ')).length;
console.log(`files in git ls-files (filtered): ${tracked.length}`);
console.log(`ledger lines marked read:         ${tracked.length - open}`);
console.log(`files missing from the ledger:    ${missing.length}`);
console.log(`files still open:                 ${open}`);
console.log(`ledger paths not in git ls-files: ${unknown.length}`);
for (const f of [...missing, ...unknown].slice(0, 40)) console.log(`  ${f}`);
