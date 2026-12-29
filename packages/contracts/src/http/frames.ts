/**
 * @file   packages/contracts/src/http/frames.ts
 * @module contracts/http
 * @brief  The round frame's counter and view push: what a page applies without asking.
 *
 * Responsibility: the shapes and the two pure rules every round page shares (live-loads note,
 *                 section 11). A round frame belongs to one channel (`room`, `own`, `host`) and
 *                 carries `n`, the number of frames the server has sent on that channel for this
 *                 round to this recipient audience, and `e`, the epoch of the server's round
 *                 object (a new one after a recovery restarts every count). `frameStep` says
 *                 whether a frame is the next one (`apply`), one already held (`stale`) or
 *                 shows a missed frame (`gap`: one full load). A frame's `view` holds the parts
 *                 of the viewer's round view that changed, by name (`status`, `roster`,
 *                 `game.log`, ...): `splitView` cuts a view into those parts and `applyView`
 *                 puts a push on a held view, so the held view equals a state answer. A state
 *                 answer carries the counters the page continues from (`FrameCounters`). The
 *                 event `s` is not the counter: Frost's `late` frames repeat earlier seqs and a
 *                 phased round's own frames share the release seq. The match has the same kind of
 *                 counters (`MatchCounters`, section 13), judged by the same `frameStep`; `stepMatch`
 *                 applies a `match` push to the held match.
 * Depends on:     nothing
 * Used by:        ./play, ../index, apps/server (realtime), apps/web
 * Spec:           docs/notes/live-loads.md section 11; docs/spec/06-data-model-api-realtime.md §4.4
 */

export type FrameChannel = 'room' | 'own' | 'host';

// The counters a state answer was built at: the next frame on a channel is the held `n` + 1.
// `own` is null for a viewer who is not on the round's roster.
export interface FrameCounters {
  readonly e: string;
  readonly room: number;
  readonly own: number | null;
  readonly host: number;
}

// The parts of a round view that changed (`set`, each whole) and the parts that are gone
// (`gone`). `full` says `set` is the whole view: the held view is replaced, not patched.
// `seq` is the view's own `seq` after the push (the state answer's).
export interface ViewPush {
  readonly seq: number;
  readonly set: Readonly<Record<string, unknown>>;
  readonly gone?: readonly string[];
  readonly full?: true;
}

// The match's counters (live-loads note, section 13): the epoch of the server's record of the
// match, the room's count (the match revision: every pushed change is one) and the viewer's own
// count. `own` is null for a viewer who is not a player of the match.
export interface MatchCounters {
  readonly e: string;
  readonly room: number;
  readonly own: number | null;
}

export type FrameStep = 'apply' | 'stale' | 'gap';

// A frame against what the page holds on its channel: `held` is null before the first load.
export function frameStep(
  held: { readonly e: string; readonly n: number } | null,
  frame: { readonly e: string; readonly n: number },
): FrameStep {
  if (held === null || held.e !== frame.e) return 'gap';
  if (frame.n <= held.n) return 'stale';
  return frame.n === held.n + 1 ? 'apply' : 'gap';
}

// A `match` push against the match a page holds: the next one is applied (the parts it carries
// replace the held ones, each whole, and the held count moves), one already held is stale, a
// missed one, another epoch or an own push with no own count held is a gap (one full load).
export type MatchStepResult<M> =
  | { readonly kind: 'apply'; readonly match: M }
  | { readonly kind: 'stale' }
  | { readonly kind: 'gap' };

export function stepMatch<M extends { readonly frames: MatchCounters }>(
  held: M,
  push: {
    readonly ch: 'room' | 'own';
    readonly e: string;
    readonly n: number;
    readonly set: object;
  },
): MatchStepResult<M> {
  const count = held.frames[push.ch];
  const step = frameStep(count === null ? null : { e: held.frames.e, n: count }, push);
  if (step !== 'apply') return { kind: step };
  const frames = { ...held.frames, [push.ch]: push.n };
  return { kind: 'apply', match: { ...held, ...push.set, frames } };
}

type View = Readonly<Record<string, unknown>>;

// What a state answer adds to the round view; a `full` push leaves these on the held answer.
const ANSWER_ONLY = ['names', 'steps', 'figures', 'you', 'frames'] as const;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

// A view as its parts: every top-level key but `seq`, and the game's own view split by its keys
// as `game.<key>` (a game view that is no plain object stays one part, `game`).
export function splitView(view: View): Record<string, unknown> {
  const parts: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(view)) {
    if (key === 'seq') continue;
    if (key === 'game' && isRecord(value)) {
      for (const [inner, v] of Object.entries(value)) parts[`game.${inner}`] = v;
    } else parts[key] = value;
  }
  return parts;
}

// The held view with a push on it; `full` replaces it. Parts that are gone go first, so a
// game view that turns into another (a result) is put together part by part.
export function applyView(held: View, push: ViewPush): Record<string, unknown> {
  const next: Record<string, unknown> =
    push.full === true
      ? Object.fromEntries(ANSWER_ONLY.filter((k) => k in held).map((k) => [k, held[k]]))
      : { ...held };
  let inner = isRecord(next.game) ? { ...next.game } : null;
  const place = (key: string, value: unknown, drop: boolean): void => {
    if (!key.startsWith('game.')) {
      if (drop) Reflect.deleteProperty(next, key);
      else next[key] = value;
      if (key === 'game') inner = isRecord(value) ? { ...value } : null;
      return;
    }
    const name = key.slice('game.'.length);
    inner ??= {};
    if (drop) Reflect.deleteProperty(inner, name);
    else inner[name] = value;
  };
  for (const key of push.gone ?? []) place(key, undefined, true);
  for (const [key, value] of Object.entries(push.set)) place(key, value, false);
  if (inner !== null) next.game = inner;
  next.seq = push.seq;
  return next;
}
