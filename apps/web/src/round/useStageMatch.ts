/**
 * @file   apps/web/src/round/useStageMatch.ts
 * @module web/round
 * @brief  The result stage's object scales up to the podium's height (O218 2), for every game alike.
 *
 * Responsibility: on a desktop the game's object beside the podium follows the screen's fit
 *                 (`zoom: var(--fit)`, ./resultStage.css) and so can be much shorter than the podium
 *                 (1024 x 600: Guess's number panel 94 x 55 px, text of 7 px). One measurement, the
 *                 same in every game: the object's natural size (its rectangle over the factor it
 *                 has now) against the podium's height and the width the stage has left beside the
 *                 podium. The object takes the larger factor that fits both, never under 1, written
 *                 as `--stage-match` on the stage (`zoom: calc(var(--fit) * var(--stage-match))`).
 *                 The stage's height is the podium's, so nothing else moves: the fit's count of the
 *                 fixed parts' reach does not change. The factor is written on the element (no
 *                 render), and it settles: the natural size does not depend on the factor.
 * Depends on:     react
 * Used by:        ./ResultStage
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useLayoutEffect, useRef, type RefObject } from 'react';

// No larger than this, so a very small object never becomes a poster.
export const MAX_MATCH = 3;

// The factor for an object of the given natural size: the podium's height, and the free width, never
// under 1 (a taller object keeps its size) and never over MAX_MATCH. Sizes are in one unit.
export function matchFactor(
  podiumHeight: number,
  freeWidth: number,
  natural: { readonly width: number; readonly height: number },
): number {
  if (podiumHeight <= 0 || natural.height <= 0 || natural.width <= 0) return 1;
  const byHeight = podiumHeight / natural.height;
  const byWidth = freeWidth / natural.width;
  return Math.min(MAX_MATCH, Math.max(1, Math.min(byHeight, byWidth)));
}

const DESKTOP = '(min-width: 900px) and (orientation: landscape)';

// Measure once: the factor now (read from the stage), the natural size, the new factor.
function measure(stage: HTMLElement): void {
  const podium = stage.querySelector<HTMLElement>('.result-stage-podium');
  const reveal = stage.querySelector<HTMLElement>('.result-stage-reveal');
  if (reveal === null) return;
  const now = Number.parseFloat(stage.style.getPropertyValue('--stage-match')) || 1;
  let next = 1;
  if (podium !== null && window.matchMedia(DESKTOP).matches) {
    const p = podium.getBoundingClientRect();
    const r = reveal.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const gap = Math.max(0, r.left - p.right);
    next = matchFactor(p.height, s.width - p.width - gap, {
      width: r.width / now,
      height: r.height / now,
    });
  }
  if (Math.abs(next - now) > 0.01) stage.style.setProperty('--stage-match', next.toFixed(3));
}

export function useStageMatch<T extends HTMLElement>(signature: string): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  useLayoutEffect(() => {
    const stage = ref.current;
    if (stage === null || typeof ResizeObserver === 'undefined') return undefined;
    const again = (): void => {
      measure(stage);
    };
    again();
    const watch = new ResizeObserver(again);
    watch.observe(stage);
    for (const part of stage.children) watch.observe(part);
    document.addEventListener('sk-root-font', again);
    void document.fonts.ready.then(again);
    return () => {
      watch.disconnect();
      document.removeEventListener('sk-root-font', again);
    };
  }, [signature]);
  return ref;
}
