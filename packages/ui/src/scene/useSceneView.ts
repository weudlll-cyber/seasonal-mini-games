/**
 * @file   packages/ui/src/scene/useSceneView.ts
 * @module ui/scene
 * @brief  Whether a round scene is drawn as the desktop's one picture, and whether the text is large.
 *
 * Responsibility: the one rule a game's scene and the shared scene frame follow (O211 H1, H4): a
 *                 landscape window at least 900 px wide is a desktop (the platform's layout, the
 *                 kit's `useDockView`), and there, at a root font under 26 px (the 16 px and a
 *                 reader's 20 px), the scene is one picture scaled as a whole
 *                 (apps/web/src/round/useComposition). A phone, and a larger root font (the 32 px
 *                 of 200 % text, which the picture would scale back down), keep the scene's own
 *                 layout. Followed on resize, rotation and the kit's `sk-root-font`. No clock.
 * Depends on:     react
 * Used by:        ./SceneFrame, games/mind-games/web/useScene
 * Spec:           docs/spec/04-software-architecture.md §4.6; docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useState } from 'react';

// The first root font that is "large text": above the 20 px of a reader's 125 %, under the 32 px of
// 200 %.
const LARGE_ROOT_PX = 26;

export interface SceneView {
  // A desktop window at a root font under LARGE_ROOT_PX: the scene is one scaled picture.
  readonly picture: boolean;
  readonly large: boolean;
}

const rootPx = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

// The platform's desktop (the kit's useDockView): a landscape window at least 900 px wide.
const desktopNow = (): boolean =>
  window.innerWidth >= 900 && window.innerWidth >= window.innerHeight;

export function sceneViewNow(): SceneView {
  const large = rootPx() >= LARGE_ROOT_PX;
  return { picture: desktopNow() && !large, large };
}

export function useSceneView(): SceneView {
  const [view, setView] = useState(sceneViewNow);
  useEffect(() => {
    const again = (): void => {
      setView((was) => {
        const now = sceneViewNow();
        return was.picture === now.picture && was.large === now.large ? was : now;
      });
    };
    again();
    window.addEventListener('resize', again);
    document.addEventListener('sk-root-font', again);
    return () => {
      window.removeEventListener('resize', again);
      document.removeEventListener('sk-root-font', again);
    };
  }, []);
  return view;
}
