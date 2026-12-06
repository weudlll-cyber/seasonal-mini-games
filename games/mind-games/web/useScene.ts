/**
 * @file   games/mind-games/web/useScene.ts
 * @module games/mind-games/web
 * @brief  Which scene the round is drawn as: the oval table or the phone's felt surface.
 *
 * Responsibility: 02e §11 (O202). The oval table is the desktop look at every desktop window and at
 *                 the 16 px and the 20 px root font; the phone (portrait or under 900 px wide, the
 *                 platform's query) and a larger root font (the 32 px of 200 % text, where an oval
 *                 with its seats has no room whatever the window) get the phone scene. Followed on
 *                 resize, rotation and the kit's `sk-root-font`; where the window is short the oval
 *                 scene scales (the kit's useFitScale, ./Scene), it never switches. No clock.
 * Depends on:     react
 * Used by:        ./Scene
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useState } from 'react';

export type SceneKind = 'oval' | 'phone';

// The platform's phone layout (./mind.css), and the first root font that is "large text": above
// the 20 px of a reader's 125 %, under the 32 px of 200 %.
const PHONE = '(max-width: 899px), (orientation: portrait)';
const LARGE_ROOT_PX = 26;

const rootPx = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

const largeNow = (): boolean => rootPx() >= LARGE_ROOT_PX;

export function sceneNow(): SceneKind {
  const phone = typeof window.matchMedia === 'function' && window.matchMedia(PHONE).matches;
  return phone || largeNow() ? 'phone' : 'oval';
}

// The scene, and whether the text is large (then the phone scene drops what only decorates, the seats
// and the pills, so the cards and the countdown keep their room).
export function useScene(): { readonly scene: SceneKind; readonly large: boolean } {
  const [state, setState] = useState({ scene: sceneNow(), large: largeNow() });
  useEffect(() => {
    const again = (): void => {
      setState((was) => {
        const now = { scene: sceneNow(), large: largeNow() };
        return was.scene === now.scene && was.large === now.large ? was : now;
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
  return state;
}
