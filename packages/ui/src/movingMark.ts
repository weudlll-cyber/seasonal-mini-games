/**
 * @file   packages/ui/src/movingMark.ts
 * @module ui
 * @brief  The mark on a part while it moves (`data-sk-motion`, kit K171): the played match takes
 *         a frame sequence when it appears.
 *
 * Responsibility: the handlers that set the mark while a part's CSS transition runs, and the one
 *                 that takes it off when an animation of the part ends (the part carries the mark
 *                 from its start). The mark changes no look.
 * Depends on:     react (types)
 * Used by:        ./scene/SeatRing, ./scene/CheerRow, games/safecracker/web/Dial
 * Spec:           kit HANDBOOK "The played match"
 */
import type { SyntheticEvent } from 'react';

const set = (e: SyntheticEvent): void => {
  e.currentTarget.setAttribute('data-sk-motion', '');
};

const unset = (e: SyntheticEvent): void => {
  e.currentTarget.removeAttribute('data-sk-motion');
};

// For a part a CSS transition moves.
export const movingOnTransition = {
  onTransitionRun: set,
  onTransitionEnd: unset,
  onTransitionCancel: unset,
};

// For a part that enters with `data-sk-motion=""` and stops when its animation ends.
export const stillAfterAnimation = { onAnimationEnd: unset };
