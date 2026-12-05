// @vitest-environment jsdom
/**
 * @file   apps/web/src/shell/websiteWay.test.tsx
 * @module web/shell
 * @brief  The way back to the website while the session is unknown or its load failed.
 *
 * Responsibility: under the website's address (/games/mini-games/) the page is in website mode
 *                 before the session answers and where its first load fails, so the bar still
 *                 starts with the kit's BackLink to /games (GAME-INTEGRATION §8); a session of
 *                 local mode (a standalone server, even under that address) keeps none, and a
 *                 screen rendered with no provider is standalone.
 * Depends on:     vitest, @testing-library/react, ./session
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §8; DECISIONS O181
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionProvider, useWebsiteMode } from './session.js';

vi.mock('./http.js', async (original) => ({
  ...(await original<typeof import('./http.js')>()),
  BASE_PATH: '/games/mini-games/',
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Probe(): React.ReactElement {
  return <p data-testid="mode">{useWebsiteMode() ? 'website' : 'standalone'}</p>;
}

async function settle(): Promise<void> {
  for (let i = 0; i < 4; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

const answer = (authMode: 'website' | 'local', kind: string | null) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            signedIn: false,
            kind,
            account: null,
            permissions: [],
            csrfToken: null,
            authMode,
            signInPath: null,
          }),
        ),
      ),
    ),
  );

describe('website mode under the website address', () => {
  it('holds before the session answers and where its first load fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('down'))),
    );
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    expect(screen.getByTestId('mode').textContent).toBe('website');
    await settle();
    expect(screen.getByTestId('mode').textContent).toBe('website');
  });

  it("follows the server's answer once the session is known", async () => {
    answer('local', 'guest');
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    await settle();
    expect(screen.getByTestId('mode').textContent).toBe('standalone');
    cleanup();
    answer('website', 'guest');
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    await settle();
    expect(screen.getByTestId('mode').textContent).toBe('website');
  });

  it('is standalone with no provider', () => {
    render(<Probe />);
    expect(screen.getByTestId('mode').textContent).toBe('standalone');
  });
});
