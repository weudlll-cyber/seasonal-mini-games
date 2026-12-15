/**
 * @file   apps/web/src/shell/RootErrorBoundary.tsx
 * @module web/shell
 * @brief  The one error boundary at the app root: a crash shows a message, never a blank page.
 *
 * Responsibility: catch an error thrown while any screen renders, record it
 *                 (./pageErrorLog reportPageError) and show, in place of the screen, "Something
 *                 went wrong", a "Reload" button and the build badge, so the owner can say which
 *                 build it was. The same screen serves the app shell and the embed frame; no game
 *                 has a variant of its own (O219). Without this, React unmounts the whole tree
 *                 on an uncaught render error and the page stays white. The kit offers no
 *                 boundary, so this one is the game's.
 * Depends on:     react, ./BuildBadge, ./pageErrorLog, ./crashScreen.css
 * Used by:        ../main
 * Spec:           docs/DECISIONS.md O219
 */
import { Component, type ReactElement, type ReactNode } from 'react';

import { BuildBadge } from './BuildBadge.js';
import './crashScreen.css';
import { reportPageError } from './pageErrorLog.js';

interface State {
  readonly failed: boolean;
}

export class RootErrorBoundary extends Component<{ readonly children: ReactNode }, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error): void {
    reportPageError('render', error);
  }

  override render(): ReactElement {
    if (!this.state.failed) return <>{this.props.children}</>;
    return (
      <div className="crash-screen" role="alert" data-testid="crash-screen">
        <h1>Something went wrong</h1>
        <p>The page hit an error. Reloading usually fixes it.</p>
        <button
          type="button"
          onClick={() => {
            window.location.reload();
          }}
        >
          Reload
        </button>
        <BuildBadge />
      </div>
    );
  }
}
