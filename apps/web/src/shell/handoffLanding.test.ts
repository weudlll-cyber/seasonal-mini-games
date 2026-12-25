// @vitest-environment jsdom
/**
 * @file   apps/web/src/shell/handoffLanding.test.ts
 * @module web/shell
 * @brief  The handoff landing ignores a token it cannot use, as it ignores a refused one.
 *
 * Responsibility: a good token is posted decoded; a refused token and a malformed one (a lone `%`)
 *                 end quietly with the address cleared and nothing thrown (audit S10-15).
 * Depends on:     vitest, ./handoffLanding, ./http
 * Spec:           docs/spec/07-integration.md §1
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { redeemHandoffLanding } from './handoffLanding.js';
import { api } from './http.js';

vi.mock('./http.js', () => ({ api: vi.fn() }));

function landOn(hash: string): void {
  window.history.replaceState(null, '', `/play/?handoff#token=${hash}`);
  window.location.hash = `#token=${hash}`;
}

afterEach(() => {
  vi.mocked(api).mockReset();
});

describe('redeemHandoffLanding', () => {
  it('posts the decoded token and clears the address', async () => {
    vi.mocked(api).mockResolvedValue(undefined);
    landOn('a%2Bb');
    await redeemHandoffLanding();
    expect(api).toHaveBeenCalledWith('/auth/handoff', { method: 'POST', body: { token: 'a+b' } });
    expect(window.location.hash).toBe('#/');
  });

  it('ignores a refused token', async () => {
    vi.mocked(api).mockRejectedValue(new Error('refused'));
    landOn('abc');
    await expect(redeemHandoffLanding()).resolves.toBeUndefined();
  });

  it('ignores a malformed token without posting it', async () => {
    landOn('100%');
    await expect(redeemHandoffLanding()).resolves.toBeUndefined();
    expect(api).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('#/');
  });
});
