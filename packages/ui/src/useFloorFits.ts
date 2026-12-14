/**
 * @file   packages/ui/src/useFloorFits.ts
 * @module ui
 * @brief  How often a screen's lists moved their floors, for the screen's fit to run again.
 *
 * Responsibility: a screen with lists that state their floor in rows (./useRowsFloor) is fitted with the
 *                 floors as they were measured at the scale before. The count this returns goes into the
 *                 fit's signature (the kit's useFitScale), so a floor that moved has the screen fitted
 *                 again with the new one; the floors then stay and the count stops. Once for all the
 *                 lists that moved in a frame, and at most `MOST` times for one window size, so two
 *                 scales that answer each other never loop.
 * Depends on:     react, ./useRowsFloor
 * Used by:        apps/web/src/round/RoomResult, apps/web/src/round/ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useCallback, useState, type RefCallback } from 'react';

import { FLOOR_EVENT } from './useRowsFloor.js';

const MOST = 6;

export function useFloorFits(): [number, RefCallback<HTMLElement>] {
  const [count, setCount] = useState(0);
  const watch = useCallback((screen: HTMLElement | null) => {
    if (screen === null) return undefined;
    let left = MOST;
    let frame = 0;
    // One fit for all the lists that moved in a frame.
    const moved = (): void => {
      if (left === 0 || frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        left -= 1;
        setCount((n) => n + 1);
      });
    };
    // Another window is another screen to fit.
    const resized = (): void => {
      left = MOST;
    };
    screen.addEventListener(FLOOR_EVENT, moved);
    window.addEventListener('resize', resized);
    return () => {
      cancelAnimationFrame(frame);
      screen.removeEventListener(FLOOR_EVENT, moved);
      window.removeEventListener('resize', resized);
    };
  }, []);
  return [count, watch];
}
