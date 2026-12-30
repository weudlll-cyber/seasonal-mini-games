/**
 * @file   .dependency-cruiser.cjs
 * @brief  Mini Games' dependency rules for dependency-cruiser (the gate and the nightly stock, kit K165, K300).
 *         Copied from the kit's docs/templates/dependency-cruiser.cjs.
 *
 * Responsibility: the rules every game wants, all `warn` so the nightly run stays green:
 *                 - no-circular: no import cycle;
 *                 - no-test-import: a source file imports no test file;
 *                 - web-not-server: the web app imports nothing from the server's folder, and the
 *                   server nothing from the web app's (they share only a shared package).
 * A game changes: the two folder patterns of web-not-server (`apps/web`, `apps/server`) to its own;
 *                 add a rule only with the decision that makes it.
 * Source:         seasonal-kit docs/templates/dependency-cruiser.cjs (v0.58.0)
 */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'warn',
      comment: 'An import cycle makes load order matter.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-test-import',
      severity: 'warn',
      comment: 'A source file never imports a test file.',
      from: { pathNot: '\\.(test|spec)\\.tsx?$|^e2e/|^tests/' },
      to: { path: '\\.(test|spec)\\.tsx?$' },
    },
    {
      name: 'web-not-server',
      severity: 'warn',
      comment: 'The web app and the server share a package, never each other’s code.',
      from: { path: '^(apps/web|apps/admin)/src/', pathNot: '\\.(test|spec)\\.tsx?$' },
      to: { path: '^apps/server/src/' },
    },
    {
      name: 'server-not-web',
      severity: 'warn',
      comment: 'The server never imports the web app.',
      from: { path: '^apps/server/src/', pathNot: '\\.(test|spec)\\.tsx?$' },
      to: { path: '^(apps/web|apps/admin)/src/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: '(^|/)dist/' },
  },
};
