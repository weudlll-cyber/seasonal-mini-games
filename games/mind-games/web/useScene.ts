/**
 * @file   games/mind-games/web/useScene.ts
 * @module games/mind-games/web
 * @brief  Which scene the round is drawn as: the oval table or the phone's felt surface.
 *
 * Responsibility: 02e §11 (O202, O211, N1). The oval table, one picture, is the desktop look at every
 *                 root font (a larger one is the same picture); the phone (portrait or under 900 px
 *                 wide, the platform's one switch) gets the phone scene. The rule is the shared
 *                 scene's (@smg/ui useSceneView), followed on resize and rotation. No clock.
 * Depends on:     @smg/ui (sceneViewNow, useSceneView)
 * Used by:        ./Scene, ./Table, ./FlightBand
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { sceneViewNow, useSceneView, type SceneView } from '@smg/ui';

export type SceneKind = 'oval' | 'phone';

const kindOf = (view: SceneView): SceneKind => (view.picture ? 'oval' : 'phone');

export const sceneNow = (): SceneKind => kindOf(sceneViewNow());

// The scene now, followed on resize and rotation.
export function useScene(): SceneKind {
  return kindOf(useSceneView());
}
