/**
 * @file   apps/web/src/live/useTimerSlot.ts
 * @module web/live
 * @brief  One pending timer a component owns: start it, replace it, cancel it.
 *
 * Responsibility: a slot holds at most one timeout. `keep` starts it unless one is pending
 *                 (the first wins: a debounce, a retry), `restart` replaces a pending one (the
 *                 last wins), `cancel` drops it; the slot's timeout is cancelled when the
 *                 component goes. The timers of the live loads (./useRound, ./retry) are
 *                 each one slot, so no timer is kept in a ref by hand.
 * Depends on:     react
 * Used by:        ./retry, ./useRound
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';

export interface TimerSlot {
  readonly keep: (ms: number, run: () => void) => void;
  readonly restart: (ms: number, run: () => void) => void;
  readonly cancel: () => void;
}

export function useTimerSlot(): TimerSlot {
  const timer = useRef<number | null>(null);
  const cancel = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const restart = useCallback(
    (ms: number, run: () => void) => {
      cancel();
      timer.current = window.setTimeout(() => {
        timer.current = null;
        run();
      }, ms);
    },
    [cancel],
  );
  const keep = useCallback(
    (ms: number, run: () => void) => {
      if (timer.current === null) restart(ms, run);
    },
    [restart],
  );
  useEffect(() => cancel, [cancel]);
  return useMemo(() => ({ keep, restart, cancel }), [keep, restart, cancel]);
}
