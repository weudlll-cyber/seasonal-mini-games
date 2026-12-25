/**
 * @file   apps/web/src/shell/BuildBadge.tsx
 * @module web/shell
 * @brief  The build badge: which build this page is, in small text at the bottom right.
 *
 * Responsibility: show "Mini Games · <short commit> · <build date>" on every page of the app
 *                 shell, in every build; a development build adds "dev" and the branch
 *                 ("Mini Games · dev · <branch> · <commit> · <date>"), the branch cut to 12
 *                 characters with an ellipsis (its tooltip has the full name), so a long branch
 *                 name never makes the badge tall enough to reach a control (O201); a commit whose
 *                 working tree had changes when the page was made carries a `*` ("with uncommitted
 *                 changes" in the tooltip). The values come from the page (`<meta name="smg-build">`,
 *                 ../../buildBadge: git at the build, in `vite dev` at each page load; a Docker
 *                 build passes the commit in SMG_BUILD_COMMIT). It stands in the page's
 *                 flow after the main column, never over it (./buildBadge.css), so it covers no
 *                 chat, round view or button (owner, 2026-11-14; DECISIONS T346). It is the
 *                 page's footer, so it lies in a landmark of its own (journey 47). Each part is
 *                 unbroken, so a narrow window wraps it between parts, never inside the date.
 * Depends on:     react, ./buildBadge.css
 * Used by:        ./AppShell
 * Spec:           docs/spec/10-repository-structure.md §4
 */
import type { ReactElement } from 'react';

import './buildBadge.css';

interface BuildInfo {
  readonly commit: string;
  // The working tree had changes the commit does not hold.
  readonly changed: boolean;
  readonly date: string;
  // Only in a development build.
  readonly branch: string | null;
}

const UNKNOWN: BuildInfo = { commit: 'unknown', changed: false, date: 'unknown', branch: null };

// The values the page was made with; a page without them, or with ones that do not parse (this
// badge also stands in the crash screen, which must not fail itself), says "unknown".
function pageBuild(): BuildInfo {
  const meta = document.querySelector('meta[name="smg-build"]')?.getAttribute('content');
  if (meta === null || meta === undefined) return UNKNOWN;
  try {
    return JSON.parse(meta) as BuildInfo;
  } catch {
    return UNKNOWN;
  }
}

// A branch name longer than this is cut to it with an ellipsis, so the badge is short
// whatever the branch is called (the full name stays in the badge's tooltip).
const BRANCH_MAX = 12;

const shortBranch = (branch: string): string =>
  branch.length > BRANCH_MAX ? `${branch.slice(0, BRANCH_MAX - 1)}…` : branch;

export function buildLabel(build: BuildInfo, dev: boolean, full = false): string {
  const branch = build.branch ?? 'no branch';
  const where = dev ? ['dev', full ? branch : shortBranch(branch)] : [];
  const changed = full ? ' with uncommitted changes' : '*';
  const commit = build.changed ? `${build.commit}${changed}` : build.commit;
  return ['Mini Games', ...where, commit, build.date].join(' · ');
}

export function BuildBadge(): ReactElement {
  const build = pageBuild();
  // Each part unbroken (./buildBadge.css): a narrow window wraps the badge between its parts, never
  // inside the date ("2026-12-" / "07").
  const parts = buildLabel(build, import.meta.env.DEV).split(' · ');
  return (
    <footer
      className="build-badge smg-muted"
      data-testid="build-badge"
      data-sk-volatile
      title={buildLabel(build, import.meta.env.DEV, true)}
    >
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 ? ' · ' : null}
          <span className="build-badge-part">{part}</span>
        </span>
      ))}
    </footer>
  );
}
