/**
 * @file   apps/web/src/live/heldRound.ts
 * @module web/live
 * @brief  The round state a page holds, and what a pushed frame does to it.
 *
 * Responsibility: live-loads note, sections 11 and 12. The page holds the last state answer and the
 *                 frame counters it was built at (`frames`, one per channel). A frame is applied
 *                 in order (`frameStep`): its `view` goes onto the held state (`applyView`), so the
 *                 held state equals a state answer, and no request is made. A frame already held
 *                 is dropped (stale); a counter that jumps, or another epoch, is a gap: the held
 *                 counters are forgotten and one full load is asked for (`load`). Frames that
 *                 arrive while no counters are held (before the first answer, after a reconnect or
 *                 a gap) wait, and go through the same rule once the answer is taken. The view
 *                 comes from two layers, never mixed: a spectator takes it from the room's
 *                 frames, a roster player from their own, and the room's one whole result view
 *                 (`full`, role `result`) replaces everybody's at the end. The client renders; the
 *                 server decides. At a round's end the page needs no load: the match's push comes
 *                 first and the result after it (note section 14); a frame of another round while
 *                 the held one is not over means that end was missed, which is a gap too.
 * Depends on:     @smg/contracts (frameStep, applyView, shapes)
 * Used by:        ./useRound
 * Spec:           docs/notes/live-loads.md sections 11, 12
 */
import {
  applyView,
  frameStep,
  type FrameCounters,
  type RoundFrameView,
  type RoundStateView,
} from '@smg/contracts';

export interface Held {
  readonly state: RoundStateView;
  // Null once forgotten (a reconnect, a gap): frames wait for the next answer.
  readonly counters: FrameCounters | null;
}

// Which frames bring the view: a roster player's own (until the result), a spectator's room
// frames, and the room's whole result view for everyone.
function takesView(state: RoundStateView, counters: FrameCounters, frame: RoundFrameView): boolean {
  const { view } = frame;
  if (view === undefined) return false;
  if (frame.ch === 'own') return state.role !== 'result';
  if (frame.ch === 'host') return false;
  return counters.own === null || (view.full === true && view.set.role === 'result');
}

// A frame against the held state and counters: apply (the next state and counters), stale, or gap.
export type Outcome =
  | { readonly kind: 'apply'; readonly state: RoundStateView; readonly counters: FrameCounters }
  | { readonly kind: 'stale' }
  | { readonly kind: 'gap' };

export function stepRound(
  state: RoundStateView,
  counters: FrameCounters,
  frame: RoundFrameView,
): Outcome {
  const count = counters[frame.ch];
  const step = frameStep(count === null ? null : { e: counters.e, n: count }, frame);
  if (step === 'stale') return { kind: 'stale' };
  if (step === 'gap') return { kind: 'gap' };
  const next = { ...counters, [frame.ch]: frame.n };
  if (frame.view === undefined || !takesView(state, counters, frame)) {
    return { kind: 'apply', state, counters: next };
  }
  const view = applyView(state as unknown as Record<string, unknown>, frame.view);
  // A state answer can run a batch ahead of its frames (note 11.7): the seq never goes back.
  const seq = Math.max(state.seq, frame.view.seq);
  return { kind: 'apply', state: { ...view, seq } as unknown as RoundStateView, counters: next };
}

// What the holder tells its page.
export interface HeldOut {
  // The round the page shows now: a holder of the round shown before takes nothing (T81).
  readonly current: () => string | null;
  readonly show: (state: RoundStateView | null) => void;
  // A frame that was applied: its events go to the feed.
  readonly applied: (frame: RoundFrameView) => void;
  // One full load of the round state is wanted.
  readonly load: () => void;
}

const WAITING_LIMIT = 200;
// A round in these states has had its end; another round's frame then is the next round's.
const OVER = new Set(['ended', 'aborted']);

export interface HeldRound {
  readonly take: (answer: RoundStateView) => boolean;
  readonly receive: (frame: RoundFrameView) => void;
  // A reconnect: nothing is replayed, so the counters are forgotten; the caller loads.
  readonly reset: () => void;
  // The round shown changed: nothing held.
  readonly clear: () => void;
}

export function holdRound(roundId: string | null, out: HeldOut): HeldRound {
  let held: Held | null = null;
  let waiting: RoundFrameView[] = [];

  // Counters forgotten, one load asked for; later frames wait for its answer.
  const missed = (): void => {
    if (held === null) return;
    held = { state: held.state, counters: null };
    out.load();
  };

  const receive = (frame: RoundFrameView): void => {
    if (out.current() !== roundId) return;
    if (frame.roundId !== roundId) {
      // Another round's frame before this round's end: the end was missed (note section 14).
      if (held?.counters != null && !OVER.has(held.state.status)) missed();
      return;
    }
    if (held === null || held.counters === null) {
      waiting = [...waiting, frame].slice(-WAITING_LIMIT);
      return;
    }
    const step = stepRound(held.state, held.counters, frame);
    if (step.kind === 'stale') return;
    if (step.kind === 'gap') {
      missed();
      return;
    }
    const before = held.state;
    held = { state: step.state, counters: step.counters };
    if (step.state !== before) out.show(step.state);
    out.applied(frame);
  };

  return {
    take(answer) {
      if (answer.roundId !== roundId || out.current() !== roundId) return false;
      // An answer older than the held one (two loads crossing) is dropped, unless the counters
      // were forgotten: that answer is the one the waiting frames need.
      if (held?.counters != null && answer.seq < held.state.seq) return false;
      held = { state: answer, counters: answer.frames };
      out.show(answer);
      const queue = waiting;
      waiting = [];
      for (const frame of queue) receive(frame);
      return true;
    },
    receive,
    reset() {
      held = held === null ? null : { state: held.state, counters: null };
      waiting = [];
    },
    clear() {
      held = null;
      waiting = [];
      out.show(null);
    },
  };
}
