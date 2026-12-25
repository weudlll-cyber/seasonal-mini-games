// @vitest-environment jsdom
/**
 * @file   apps/web/src/shell/buildBadge.test.tsx
 * @module web/shell
 * @brief  The build badge's words in a production and a development build (DECISIONS T346).
 *
 * Responsibility: a production build shows the app, the short commit and the build date; a
 *                 development build also "dev" and the branch; a commit with uncommitted changes
 *                 is marked; the badge renders the values of the page's `smg-build` meta tag
 *                 (written by ../../buildBadge), as one line of muted text.
 * Depends on:     vitest, @testing-library/react, ./BuildBadge
 * Spec:           docs/spec/10-repository-structure.md §4
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BuildBadge, buildLabel } from './BuildBadge.js';

afterEach(cleanup);

const build = { commit: '1a2b3c4', changed: false, date: '2026-11-14', branch: 'feat/short' };

describe('the build badge (T346)', () => {
  it('names the app, the commit and the date; a dev build also dev and the branch', () => {
    expect(buildLabel({ ...build, branch: null }, false)).toBe('Mini Games · 1a2b3c4 · 2026-11-14');
    expect(buildLabel(build, true)).toBe('Mini Games · dev · feat/short · 1a2b3c4 · 2026-11-14');
  });

  it('marks a commit whose working tree had changes, spelled out in the tooltip', () => {
    const changed = { ...build, changed: true };
    expect(buildLabel(changed, true)).toBe('Mini Games · dev · feat/short · 1a2b3c4* · 2026-11-14');
    expect(buildLabel(changed, true, true)).toContain('1a2b3c4 with uncommitted changes');
  });

  it('cuts a long branch name to one short label, the full name in the tooltip (O201)', () => {
    const long = { ...build, branch: 'feat/a-very-long-branch-name-for-a-small-screen' };
    const label = buildLabel(long, true);
    expect(label).toBe('Mini Games · dev · feat/a-very… · 1a2b3c4 · 2026-11-14');
    expect(label.length).toBeLessThan(60);
    expect(buildLabel(long, true, true)).toContain(long.branch);
    // Production builds never show a branch.
    expect(buildLabel(long, false)).toBe('Mini Games · 1a2b3c4 · 2026-11-14');
  });

  it('renders the values the page was made with in muted text', () => {
    const meta = document.createElement('meta');
    meta.name = 'smg-build';
    meta.content = JSON.stringify(build);
    document.head.append(meta);
    render(<BuildBadge />);
    const badge = screen.getByTestId('build-badge');
    expect(badge.textContent).toBe('Mini Games · dev · feat/short · 1a2b3c4 · 2026-11-14');
    expect(badge.className).toContain('smg-muted');
    meta.remove();
  });

  it('says unknown, and does not throw, when the page values do not parse (audit S10-10)', () => {
    const meta = document.createElement('meta');
    meta.name = 'smg-build';
    meta.content = '{not json';
    document.head.append(meta);
    render(<BuildBadge />);
    expect(screen.getByTestId('build-badge').textContent).toContain('unknown · unknown');
    meta.remove();
  });
});
