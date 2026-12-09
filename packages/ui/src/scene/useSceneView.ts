/**
 * @file   packages/ui/src/scene/useSceneView.ts
 * @module ui/scene
 * @brief  Whether a round scene is drawn as the desktop's one picture.
 *
 * Responsibility: the one rule a game's scene and the shared scene frame follow (O211 H1, N1): a
 *                 landscape window at least 900 px wide is a desktop (the platform's only layout
 *                 switch, ../screenScale `isDesktop`), and there the scene is one picture
 *                 (apps/web/src/round/useComposition) inside the page's one scale. A larger root
 *                 font is the same picture (N1): it does not change the view. A phone keeps the
 *                 scene's own layout. Followed on resize and rotation. No clock.
 * Depends on:     react, ../screenScale
 * Used by:        ./SceneFrame, games/mind-games/web/useScene
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useState } from 'react';

import { isDesktop } from '../screenScale.js';

export interface SceneView {
  // A desktop window: the scene is one picture.
  readonly picture: boolean;
}

export function sceneViewNow(): SceneView {
  return { picture: isDesktop(window.innerWidth, window.innerHeight) };
}

export function useSceneView(): SceneView {
  const [view, setView] = useState(sceneViewNow);
  useEffect(() => {
    const again = (): void => {
      setView((was) => {
        const now = sceneViewNow();
        return was.picture === now.picture ? was : now;
      });
    };
    again();
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('resize', again);
    };
  }, []);
  return view;
}
