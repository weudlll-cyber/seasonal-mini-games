/**
 * @file   packages/ui/src/scene/PictureBox.tsx
 * @module ui/scene
 * @brief  The fixed part of a desktop picture's fit: the picture's own box, nothing inside it.
 *
 * Responsibility: O221. A desktop scene is one picture (`data-composition`) in a frame that is a
 *                 fitted root of the kit (`useFitScale`, `self`); the kit scales it so its fixed parts
 *                 fit the frame. A fixed part also counts what a scrolling box inside it holds beyond
 *                 its own height, so the picture itself marked fixed would shrink to the kit's floor
 *                 for a long list (30 players) that is meant to scroll in its box. This part is as big
 *                 as the picture (its box, laid over it, empty and invisible), so the kit fits exactly
 *                 the picture's size and the lists inside it scroll by design. The picture must be a
 *                 positioned box (./composition.css, apps/web).
 * Used by:        ./SceneFrame, games/mind-games/web/Scene
 * Spec:           docs/spec/04-software-architecture.md §4.6
 */
import type { ReactElement } from 'react';

export function PictureBox(): ReactElement {
  return (
    <span
      data-sk-fit-fixed=""
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', visibility: 'hidden' }}
    />
  );
}
