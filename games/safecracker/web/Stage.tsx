/**
 * @file   games/safecracker/web/Stage.tsx
 * @module games/safecracker/web
 * @brief  The result's podium in the vault: the safe door standing open behind it.
 *
 * Responsibility: DECISIONS O213 M4. Behind the platform's podium the vault's round door stands
 *                 open, swung to the right, the lit safe behind it; nobody placed: the door shut.
 *                 Pictures only, decorative.
 * Depends on:     react, @smg/game-sdk (props), ./stage.css
 * Used by:        ./index
 * Spec:           docs/spec/02b-game-safecracker.md §9
 */
import type { ResultPanelProps } from '@smg/game-sdk';
import type { ReactElement, ReactNode } from 'react';

import './stage.css';

export function Stage({ podium }: ResultPanelProps & { readonly podium: ReactNode }): ReactElement {
  const open = podium !== null;
  return (
    <div className="sc-stage" data-open={open ? 'true' : 'false'}>
      <span className="sc-stage-safe" aria-hidden="true" />
      <span className="sc-stage-door" aria-hidden="true" />
      {podium}
    </div>
  );
}
