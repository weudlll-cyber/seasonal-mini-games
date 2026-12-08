/**
 * @file   games/mind-games/web/useScene.ts
 * @module games/mind-games/web
 * @brief  Which scene the round is drawn as: the oval table or the phone's felt surface.
 *
 * Responsibility: 02e §11 (O202, O211). The oval table, one picture scaled as a whole, is the desktop
 *                 look at the 16 px and the 20 px root font; the phone (portrait or under 900 px
 *                 wide, the platform's layout) and a larger root font (the 32 px of 200 % text,
 *                 where the picture would scale the text back down) get the phone scene. The rule
 *                 is the shared scene's (@smg/ui useSceneView), followed on resize, rotation and the
 *                 kit's `sk-root-font`. No clock.
 * Depends on:     @smg/ui (sceneViewNow, useSceneView)
 * Used by:        ./Scene, ./Table, ./FlightBand
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { sceneViewNow, useSceneView, type SceneView } from '@smg/ui';

export type SceneKind = 'oval' | 'phone';

const kindOf = (view: SceneView): SceneKind => (view.picture ? 'oval' : 'phone');

export const sceneNow = (): SceneKind => kindOf(sceneViewNow());

// The scene, and whether the text is large (then the phone scene drops what only decorates, the seats
// and the pills, so the cards and the countdown keep their room).
export function useScene(): { readonly scene: SceneKind; readonly large: boolean } {
  const view = useSceneView();
  return { scene: kindOf(view), large: view.large };
}
