// @vitest-environment jsdom
/**
 * @file   apps/web/src/shell/rootErrorBoundary.test.tsx
 * @module web/shell
 * @brief  A crash while a screen renders shows a message, never a blank page (DECISIONS O219).
 *
 * Responsibility: a child that throws while rendering is replaced by "Something went wrong", a
 *                 Reload button and the build badge, and the error is recorded; a child that does
 *                 not throw renders as it is; an error from a browser extension's script is told
 *                 apart from the page's own; `watchPageErrors` records script errors and
 *                 rejected promises.
 * Depends on:     vitest, @testing-library/react, ./RootErrorBoundary, ./pageErrorLog
 * Spec:           docs/DECISIONS.md O219
 */
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fromExtension, watchPageErrors } from './pageErrorLog.js';
import { RootErrorBoundary } from './RootErrorBoundary.js';

afterEach(cleanup);

function Broken(): ReactElement {
  throw new Error('scene exploded');
}

describe('the root error boundary (O219)', () => {
  beforeEach(() => {
    // React and the record both write the error to the console; keep the test output quiet.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows the message, a reload button and the build badge instead of a blank page', () => {
    render(
      <RootErrorBoundary>
        <Broken />
      </RootErrorBoundary>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Something went wrong');
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
    expect(screen.getByTestId('build-badge')).toBeTruthy();
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('[page error] render/page: scene exploded'),
      expect.any(Error),
    );
  });

  it('renders a healthy child as it is', () => {
    render(
      <RootErrorBoundary>
        <p>fine</p>
      </RootErrorBoundary>,
    );
    expect(screen.getByText('fine')).toBeTruthy();
    expect(screen.queryByTestId('crash-screen')).toBeNull();
  });

  it('tells a browser extension from the page', () => {
    expect(fromExtension('Error\n    at chrome-extension://abc/inline/injected.js:3:1')).toBe(true);
    expect(fromExtension('Error\n    at http://127.0.0.1:4410/assets/index.js:3:1')).toBe(false);
  });

  it('records script errors and rejected promises that no boundary sees', () => {
    watchPageErrors(window);
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('in a timer') }));
    const rejection = new Event('unhandledrejection');
    Object.assign(rejection, { reason: new Error('in a promise') });
    window.dispatchEvent(rejection);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('script/page: in a timer'),
      expect.any(Error),
    );
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('promise/page: in a promise'),
      expect.any(Error),
    );
  });
});
