/**
 * @file   apps/web/src/shell/quickTestBuilt.ts
 * @module web/shell
 * @brief  Whether this build of the client carries the Quick Test, and its two lazy parts.
 *
 * Responsibility: the one flag for it: development builds (Vite's DEV) and the local preview's
 *                 build (VITE_SMG_DEMO=1, for its demo match) carry the Quick Test, a production
 *                 build does not. The two lazy parts (the page and the lobby's link) are built
 *                 here, from the flag, in this one module: the bundler folds the flag within a
 *                 module only, so in a production build both are `null` and the code behind
 *                 them is left out of the bundle; apps/server/test/productionBundle.test.ts
 *                 proves it on a real build. The dev sign-in and the error posting test
 *                 `import.meta.env.DEV` alone: they are development builds only, not the
 *                 preview's.
 * Depends on:     react, Vite's import.meta.env, ./QuickTest and ./DevTools (lazy)
 * Used by:        ../main, ./AppShell, ../lobby/Lobby
 * Spec:           docs/spec/07-integration.md §1
 */
import { lazy, type ComponentType } from 'react';

export const QUICK_TEST_BUILT: boolean =
  import.meta.env.DEV || import.meta.env.VITE_SMG_DEMO === '1';

export const QuickTest: ComponentType | null = QUICK_TEST_BUILT
  ? lazy(() => import('./QuickTest.js').then((m) => ({ default: m.QuickTest })))
  : null;

export const QuickTestLink: ComponentType | null = QUICK_TEST_BUILT
  ? lazy(() => import('./DevTools.js').then((m) => ({ default: m.QuickTestLink })))
  : null;
