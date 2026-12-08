/**
 * @file   games/bomb-defusal/web/Stage.tsx
 * @module games/bomb-defusal/web
 * @brief  The result's podium in the bunker: the dark timer when defused, smoke and 0:00 when not.
 *
 * Responsibility: DECISIONS O213 M4. Someone defused it (the platform gives a podium): the bomb's
 *                 timer stands dark behind the podium. Nobody did (no podium): it exploded, so no
 *                 podium, the bunker in smoke and the timer at 0:00 in red. The headline says the
 *                 end in words; these are pictures only, decorative.
 * Depends on:     react, @smg/game-sdk (props), ./stage.css
 * Used by:        ./index
 * Spec:           docs/spec/02c-game-bomb-defusal.md §9
 */
import type { ResultPanelProps } from '@smg/game-sdk';
import type { ReactElement, ReactNode } from 'react';

import './stage.css';

export function Stage({ podium }: ResultPanelProps & { readonly podium: ReactNode }): ReactElement {
  const exploded = podium === null;
  return (
    <div className="bd-result-stage" data-exploded={exploded ? 'true' : 'false'}>
      {/* The digits are the picture's (stage.css draws them from `data-show`): the dark timer of
          a defused bomb is not text to read. */}
      <span
        className="bd-result-stage-timer"
        data-show={exploded ? '0:00' : '--:--'}
        aria-hidden="true"
      />
      {exploded ? (
        <span className="bd-result-stage-smoke" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      ) : (
        podium
      )}
    </div>
  );
}
