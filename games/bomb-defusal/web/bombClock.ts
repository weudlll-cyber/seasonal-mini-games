/**
 * @file   games/bomb-defusal/web/bombClock.ts
 * @module games/bomb-defusal/web
 * @brief  The drawn timer's reading: the round's time left as m:ss, or "--:--" without an end.
 *
 * Responsibility: the same time as the round bar's "9:51 left" (the platform's `barTime`, the kit's
 *                 `clockText`: whole seconds down, never below 0:00), from the round's end and the
 *                 server's clock as the platform hands them over (corrected by the measured offset,
 *                 06 §4.1); it counts nothing of the game. Without an end (no time limit, or a
 *                 platform that does not pass it) the display reads "--:--".
 * Depends on:     react
 * Used by:        ./BombArt
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1
 */
import { useEffect, useState } from 'react';

// The round's end and the server's time, as the platform gives them to the panels.
export interface RoundClock {
  readonly endsAt: number;
  readonly now: () => number;
}

export const NO_TIME = '--:--';

// The kit's `clockText` format (the round bar's): minutes, then two-digit seconds, rounded down.
export function timerText(clock: RoundClock | null): string {
  if (clock === null) return NO_TIME;
  const left = Math.max(0, clock.endsAt - clock.now());
  const secs = Math.floor((left % 60_000) / 1_000);
  return `${String(Math.floor(left / 60_000))}:${String(secs).padStart(2, '0')}`;
}

// The reading, renewed four times a second so a new second shows within a quarter of it; React
// keeps the same text without drawing again. A new clock object with the same end and the same
// time source keeps the running interval.
export function useTimerText(clock: RoundClock | null): string {
  const [text, setText] = useState(() => timerText(clock));
  const endsAt = clock?.endsAt ?? null;
  const now = clock?.now ?? null;
  useEffect(() => {
    const read = () => {
      setText(timerText(endsAt === null || now === null ? null : { endsAt, now }));
    };
    read();
    if (endsAt === null) return undefined;
    const id = setInterval(read, 250);
    return () => {
      clearInterval(id);
    };
  }, [endsAt, now]);
  return text;
}
