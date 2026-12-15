/**
 * @file   packages/ui/src/scene/useSceneView.ts
 * @module ui/scene
 * @brief  Whether a round scene is drawn as the desktop's one picture.
 *
 * Responsibility: the one rule a game's scene and the shared scene frame follow (O211 H1, O221): the
 *                 kit's view (`useDockView`, its marks on <html>, in root-font steps since v0.59.0) is
 *                 the platform's only layout switch; on a desktop the scene is one picture
 *                 (`data-composition`) that the platform's fit scales
 *                 (apps/web/src/round/useComposition). A phone keeps the scene's own layout. No
 *                 clock, no window size of its own.
 * Depends on:     @seasonal/kit/react (useDockView)
 * Used by:        ./SceneFrame, games/mind-games/web/useScene
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02e-game-mind-games.md §11
 */
import { useDockView } from '@seasonal/kit/react';

export interface SceneView {
  // A desktop window: the scene is one picture.
  readonly picture: boolean;
}

// The view now, for code outside a component (a flight's wave): the kit's mark on <html>, a desktop
// where the page has none yet.
export function sceneViewNow(): SceneView {
  return {
    picture: (document.documentElement.getAttribute('data-sk-view') ?? 'desktop') === 'desktop',
  };
}

export function useSceneView(): SceneView {
  return { picture: useDockView() === 'desktop' };
}
