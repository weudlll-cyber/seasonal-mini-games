/**
 * @file   apps/web/src/live/heldMatch.ts
 * @module web/live
 * @brief  The match a page holds, and what a pushed `match` message does to it.
 *
 * Responsibility: live-loads note, section 13. The page holds the last answer of
 *                 `GET /matches/:code` and the counters it continues from (`frames`, in the
 *                 answer). A push is applied in order (`stepMatch`): the parts it carries replace
 *                 the held ones and the held count moves, so the held match equals a fresh
 *                 answer and no request is made. A push already held is dropped (stale); a
 *                 count that jumps, another epoch, or an own push the page holds no count for
 *                 is a gap: the held counters are forgotten and one full load is asked for
 *                 (`load`). Pushes that arrive while no counters are held (before the first
 *                 answer, after a reconnect or a gap) wait, and go through the same rule once the
 *                 answer is taken. An answer whose room count is behind what pushes already
 *                 brought (two loads crossing) keeps the held public parts and brings only the
 *                 viewer's own parts: they are the newer ones, the viewer having acted. The
 *                 client renders; the server decides.
 * Depends on:     @smg/contracts (stepMatch, shapes)
 * Used by:        ./useMatch
 * Spec:           docs/notes/live-loads.md section 13
 */
import { stepMatch, type MatchDetailsView, type MatchPushView } from '@smg/contracts';

// What only the viewer's own actions change; a crossing answer still brings these.
const OF_THE_VIEWER = [
  'youHost',
  'youPlayer',
  'you',
  'teamLocked',
  'myPrefs',
  'nextRoundDefaults',
] as const;

// The held match with the viewer's parts of an answer that is behind it in the room's count.
export function withViewerOf(held: MatchDetailsView, answer: MatchDetailsView): MatchDetailsView {
  const own = Object.fromEntries(OF_THE_VIEWER.map((key) => [key, answer[key]]));
  return { ...held, ...own, frames: { ...held.frames, own: held.frames.own ?? answer.frames.own } };
}

// Whether an answer is behind the held match in the room's count, in the same epoch.
const behind = (held: MatchDetailsView, answer: MatchDetailsView): boolean =>
  held.frames.e === answer.frames.e && answer.frames.room < held.frames.room;

export interface HeldMatchOut {
  readonly show: (match: MatchDetailsView) => void;
  // One full load of the match is wanted.
  readonly load: () => void;
}

export interface HeldMatch {
  readonly take: (answer: MatchDetailsView) => void;
  readonly receive: (push: MatchPushView) => void;
  // A reconnect: nothing is replayed, so the counters are forgotten; the caller loads.
  readonly reset: () => void;
}

const WAITING_LIMIT = 200;

export function holdMatch(code: string, out: HeldMatchOut): HeldMatch {
  let held: MatchDetailsView | null = null;
  // False once forgotten (a reconnect, a gap): pushes wait for the next answer.
  let live = false;
  let waiting: MatchPushView[] = [];

  const receive = (push: MatchPushView): void => {
    if (push.code !== code) return;
    if (held === null || !live) {
      waiting = [...waiting, push].slice(-WAITING_LIMIT);
      return;
    }
    const step = stepMatch(held, push);
    if (step.kind === 'stale') return;
    if (step.kind === 'gap') {
      // The push's content comes with the load; later pushes wait for its answer.
      live = false;
      out.load();
      return;
    }
    held = step.match;
    out.show(held);
  };

  return {
    take(answer) {
      if (answer.code !== code) return;
      held = held !== null && live && behind(held, answer) ? withViewerOf(held, answer) : answer;
      live = true;
      out.show(held);
      const queue = waiting;
      waiting = [];
      for (const push of queue) receive(push);
    },
    receive,
    reset() {
      live = false;
      waiting = [];
    },
  };
}
