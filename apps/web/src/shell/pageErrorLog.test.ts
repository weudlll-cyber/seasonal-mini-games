// @vitest-environment jsdom
/**
 * @file   apps/web/src/shell/pageErrorLog.test.ts
 * @module web/shell
 * @brief  The record of a page error (DECISIONS O219).
 *
 * Responsibility: a render error handed to `reportPageError` (what main.tsx's kit CrashBoundary does
 *                 with `onError`) is written to the console; an error from a browser extension's
 *                 script is told apart from the page's own; `watchPageErrors` records script errors
 *                 and rejected promises. The crash screen itself is the kit's (its own tests).
 * Depends on:     vitest, ./pageErrorLog
 * Spec:           docs/DECISIONS.md O219
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fromExtension, reportPageError, watchPageErrors } from './pageErrorLog.js';

describe('the page error record (O219)', () => {
  beforeEach(() => {
    // The record writes the error to the console; keep the test output quiet.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('writes a render error to the console', () => {
    reportPageError('render', new Error('scene exploded'));
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('[page error] render/page: scene exploded'),
      expect.any(Error),
    );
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
