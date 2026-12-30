/**
 * @file   apps/web/src/live/heldMatch.test.ts
 * @module web/live
 * @brief  The held match: pushes in order, stale, gap, waiting pushes, crossing answers.
 *
 * Responsibility: the rule of ./heldMatch as a pure holder. A push that is the next one changes
 *                 the held match and asks for no load; one already held is dropped; a jump, another
 *                 epoch or an own push with no own count held asks for one load and forgets the
 *                 counters, so later pushes wait; pushes before the first answer wait for it and
 *                 then follow the rule; a reconnect forgets the counters; an answer behind the
 *                 held room count keeps the held public parts and takes the viewer's parts.
 * Depends on:     vitest, @smg/contracts, ./heldMatch
 * Spec:           docs/notes/live-loads.md section 13
 */
import type { MatchDetailsView, MatchPushView } from '@smg/contracts';
import { describe, expect, it, vi } from 'vitest';

import { holdMatch } from './heldMatch.js';

const answerOf = (o: Record<string, unknown> = {}, room = 0, own: number | null = null) =>
  ({
    code: 'ABC123',
    status: 'open',
    youPlayer: false,
    you: null,
    players: [],
    connected: [],
    frames: { e: 'e1', room, own },
    ...o,
  }) as unknown as MatchDetailsView;
const push = (n: number, set: Record<string, unknown>, ch: 'room' | 'own' = 'room') =>
  ({ code: 'ABC123', ch, e: 'e1', n, set }) as unknown as MatchPushView;

function holder() {
  const shown: MatchDetailsView[] = [];
  const load = vi.fn();
  const held = holdMatch('ABC123', { show: (m) => shown.push(m), load });
  return { held, shown, load, last: () => shown.at(-1) };
}

describe('the held match', () => {
  it('applies the next pushes in order with no load, and drops one it holds', () => {
    const { held, load, last } = holder();
    held.take(answerOf());
    held.receive(push(1, { connected: ['p1'] }));
    held.receive(push(2, { status: 'closed' }));
    held.receive(push(2, { status: 'open' }));
    expect(last()).toMatchObject({ connected: ['p1'], status: 'closed' });
    expect(last()?.frames).toEqual({ e: 'e1', room: 2, own: null });
    expect(load).not.toHaveBeenCalled();
  });

  it('asks for one load at a jump and holds later pushes for its answer', () => {
    const { held, load, last } = holder();
    held.take(answerOf());
    held.receive(push(3, { status: 'closed' }));
    held.receive(push(4, { status: 'closed' }));
    expect(load).toHaveBeenCalledTimes(1);
    expect(last()?.status).toBe('open');
    // The answer is at count 3; the waiting push 4 is the next one and follows it.
    held.take(answerOf({ status: 'closed' }, 3));
    expect(load).toHaveBeenCalledTimes(1);
    expect(last()?.frames.room).toBe(4);
  });

  it('treats another epoch, and an own push with no own count held, as a gap', () => {
    const { held, load } = holder();
    held.take(answerOf());
    held.receive({ ...push(1, {}), e: 'e2' });
    expect(load).toHaveBeenCalledTimes(1);
    held.take(answerOf());
    held.receive(push(1, { youPlayer: true }, 'own'));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('applies an own push to a player who holds an own count', () => {
    const { held, load, last } = holder();
    held.take(answerOf({ youPlayer: true }, 0, 0));
    held.receive(push(1, { teamLocked: true }, 'own'));
    expect(last()).toMatchObject({ teamLocked: true });
    expect(last()?.frames.own).toBe(1);
    expect(load).not.toHaveBeenCalled();
  });
});

describe('the held match before and after an answer', () => {
  it('holds pushes that come before the first answer and a reconnect forgets the counters', () => {
    const { held, load, last } = holder();
    held.receive(push(1, { connected: ['p1'] }));
    expect(last()).toBeUndefined();
    held.take(answerOf());
    expect(last()?.connected).toEqual(['p1']);
    held.reset();
    held.receive(push(2, { status: 'closed' }));
    expect(last()?.status).toBe('open');
    held.take(answerOf({}, 1));
    expect(last()?.status).toBe('closed');
    expect(load).not.toHaveBeenCalled();
  });

  it('ignores a push of another match', () => {
    const { held, last } = holder();
    held.take(answerOf());
    held.receive({ ...push(1, { status: 'closed' }), code: 'OTHER1' });
    expect(last()?.status).toBe('open');
  });

  it('keeps the held public parts of a crossing answer and takes the parts of the viewer', () => {
    const { held, last } = holder();
    held.take(answerOf());
    held.receive(push(1, { status: 'closed' }));
    held.take(answerOf({ status: 'open', youPlayer: true, you: 'p1' }, 0, 0));
    expect(last()).toMatchObject({ status: 'closed', youPlayer: true, you: 'p1' });
    expect(last()?.frames).toEqual({ e: 'e1', room: 1, own: 0 });
  });
});
