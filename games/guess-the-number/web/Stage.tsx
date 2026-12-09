/**
 * @file   games/guess-the-number/web/Stage.tsx
 * @module games/guess-the-number/web
 * @brief  The result's podium in the studio: the spotlights on the winner.
 *
 * Responsibility: DECISIONS O213 M4. The platform's podium of the placed players stands on the
 *                 studio's floor with two spotlights falling on its middle, the winner's step;
 *                 nobody placed: the empty floor, no lights. Pictures only, decorative.
 * Depends on:     react, @smg/game-sdk (props), ./stage.css
 * Used by:        games/registry/web
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { ResultPanelProps } from '@smg/game-sdk';
import type { ReactElement, ReactNode } from 'react';

import './stage.css';

export function Stage({ podium }: ResultPanelProps & { readonly podium: ReactNode }): ReactElement {
  return (
    <div className="gtn-stage-floor">
      {podium === null ? null : (
        <>
          <span className="gtn-spot" data-side="left" aria-hidden="true" />
          <span className="gtn-spot" data-side="right" aria-hidden="true" />
        </>
      )}
      {podium}
    </div>
  );
}
