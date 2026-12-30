/**
 * @file   apps/web/src/bench/benchBuilt.ts
 * @module web/bench
 * @brief  Whether this build of the client carries the screen bench's page, and the page lazily.
 *
 * Responsibility: the Quick Test's flag (../shell/quickTestBuilt): development builds and the
 *                 local preview's build carry the bench page, a production build does not. The lazy
 *                 page is built here, from the flag, in this one module, so in a production build it
 *                 is `null` and the page, its recordings and the code behind them are left out of the
 *                 bundle (apps/server/test/productionBundle.test.ts proves it on a real build).
 * Depends on:     react, Vite's import.meta.env, ./BenchPage (lazy)
 * Used by:        ../main
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import { lazy, type ComponentType } from 'react';

// The flag is written out here, not imported: the bundler folds it within a module only.
export const BenchPage: ComponentType<{ readonly name: string }> | null =
  import.meta.env.DEV || import.meta.env.VITE_SMG_DEMO === '1'
    ? lazy(() => import('./BenchPage.js').then((m) => ({ default: m.BenchPage })))
    : null;

// The recording's name in `#/bench/<name>`, or null for any other page.
export function benchNameOf(hash: string): string | null {
  const match = /^#\/bench\/([\w@.-]+)$/.exec(hash);
  return match?.[1] ?? null;
}
