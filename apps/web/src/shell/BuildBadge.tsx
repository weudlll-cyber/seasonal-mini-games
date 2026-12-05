/**
 * @file   apps/web/src/shell/BuildBadge.tsx
 * @module web/shell
 * @brief  The build badge: which build this page is, in small text at the bottom right.
 *
 * Responsibility: show "Mini Games · <short commit> · <build date>" on every page of the app
 *                 shell, in every build; a development build adds "dev" and the branch
 *                 ("Mini Games · dev · <branch> · <commit> · <date>"), the branch cut to 24
 *                 characters with an ellipsis (its tooltip has the full name), so a long branch
 *                 name never makes the badge tall enough to reach a control (O201). The values come from the
 *                 Vite config (`__SMG_BUILD__`: git at the build or at the dev server's start;
 *                 a Docker build passes the commit in SMG_BUILD_COMMIT). It stands in the page's
 *                 flow after the main column, never over it (./buildBadge.css), so it covers no
 *                 chat, round view or button (owner, 2026-11-14; DECISIONS T346). It is the
 *                 page's footer, so it lies in a landmark of its own (journey 47).
 * Depends on:     react, ./buildBadge.css
 * Used by:        ./AppShell
 * Spec:           docs/spec/10-repository-structure.md §4
 */
import type { ReactElement } from 'react';

import './buildBadge.css';

interface BuildInfo {
  readonly commit: string;
  readonly date: string;
  // Only in a development build.
  readonly branch: string | null;
}

declare const __SMG_BUILD__: BuildInfo;

// A branch name longer than this is cut to it with an ellipsis, so the badge is one short line
// whatever the branch is called (the full name stays in the badge's tooltip).
export const BRANCH_MAX = 24;

const shortBranch = (branch: string): string =>
  branch.length > BRANCH_MAX ? `${branch.slice(0, BRANCH_MAX - 1)}…` : branch;

export function buildLabel(build: BuildInfo, dev: boolean, full = false): string {
  const branch = build.branch ?? 'no branch';
  const where = dev ? ['dev', full ? branch : shortBranch(branch)] : [];
  return ['Mini Games', ...where, build.commit, build.date].join(' · ');
}

export function BuildBadge(): ReactElement {
  return (
    <footer
      className="build-badge smg-muted"
      data-testid="build-badge"
      data-sk-volatile
      title={buildLabel(__SMG_BUILD__, import.meta.env.DEV, true)}
    >
      {buildLabel(__SMG_BUILD__, import.meta.env.DEV)}
    </footer>
  );
}
