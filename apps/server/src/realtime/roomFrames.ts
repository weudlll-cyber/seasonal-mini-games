/**
 * @file   apps/server/src/realtime/roomFrames.ts
 * @module server/realtime
 * @brief  A round's room frames, merged: at most one broadcast per window, the first at once.
 *
 * Responsibility: every committed batch makes one room frame `{ roundId, s, events }`. With
 *                 500 players a batch commits every 20 ms, and each frame is one socket write
 *                 per watcher; the load check found those writes to be two thirds of the
 *                 server's time. So the first frame after a quiet window goes out at once and
 *                 the frames of the following window go out together at its end, as one frame
 *                 with all their events in order and the last `s`. A `late` frame (Frost's held
 *                 events, which repeat earlier seqs) is never merged: what is waiting goes out
 *                 first, then the late frame on its own. Order is kept; nothing is dropped.
 *                 The window itself is ./perKeyAtMost, keyed by the round; timers never keep the
 *                 process alive (DECISIONS T49).
 * Depends on:     ./perKeyAtMost
 * Used by:        ./gateway
 * Spec:           docs/spec/04-software-architecture.md §5.3; docs/spec/06-data-model-api-realtime.md §4.4
 */
import { perKeyAtMost } from './perKeyAtMost.js';

export interface RoomFrame {
  readonly roundId: string;
  readonly s: number;
  readonly events: readonly unknown[];
  readonly late?: true;
}

// `R` is what the caller needs again when the frame goes out (the round, for its view push).
export function roomFrames<R>(
  windowMs: number,
  emit: (matchId: string, frame: RoomFrame, round: R) => void,
): (matchId: string, frame: RoomFrame, round: R) => void {
  // A round's frames waiting for the end of its window, merged: its match, the last `s`, the
  // events in order and the round.
  const waiting = new Map<string, { matchId: string; s: number; events: unknown[]; round: R }>();
  function flush(roundId: string): void {
    const merged = waiting.get(roundId);
    if (merged === undefined) return;
    waiting.delete(roundId);
    emit(merged.matchId, { roundId, s: merged.s, events: merged.events }, merged.round);
  }
  // The window: the first call flushes at once, the frames of the window go out at its end.
  const windowed = perKeyAtMost(windowMs, flush);
  return (matchId, frame, round) => {
    if (frame.late === true) {
      flush(frame.roundId);
      emit(matchId, frame, round);
      return;
    }
    const merged = waiting.get(frame.roundId);
    if (merged === undefined) {
      waiting.set(frame.roundId, { matchId, s: frame.s, events: [...frame.events], round });
    } else {
      merged.s = frame.s;
      merged.events.push(...frame.events);
    }
    windowed(frame.roundId);
  };
}
