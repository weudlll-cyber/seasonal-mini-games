// @vitest-environment jsdom
/**
 * @file   apps/web/src/live/useSteadyRound.test.tsx
 * @module web/live
 * @brief  The match page's round is never gone between two rounds.
 *
 * Responsibility: an ended state shows with no wait and no load (the match's push came first);
 *                 the next round's loading keeps the last view; a match without a round shows none.
 * Depends on:     vitest, @testing-library/react, ./useSteadyRound
 * Spec:           docs/spec/02-game-guess-the-number.md §4, §9
 */
import type { MatchDetailsView, RoundStateView } from '@smg/contracts';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSteadyRound } from './useSteadyRound.js';

const matchOf = (id: string | null, status = 'open') =>
  ({ round: id === null ? null : { id, status } }) as unknown as MatchDetailsView;
const stateOf = (roundId: string, status: string) => ({ roundId, status }) as RoundStateView;

interface Props {
  readonly match: MatchDetailsView;
  readonly state: RoundStateView | null;
}

function shown(first: Props) {
  const reload = vi.fn(() => Promise.resolve());
  const view = renderHook(
    (p: Props) => useSteadyRound(p.match, { state: p.state, feed: [], reload }),
    {
      initialProps: first,
    },
  );
  const after = (p: Props) => {
    view.rerender(p);
    return view.result.current.state?.status;
  };
  return { after, reload };
}

describe('the match page’s round', () => {
  it('shows an ended round at once and loads nothing', () => {
    const { after, reload } = shown({ match: matchOf('r1'), state: stateOf('r1', 'open') });
    expect(after({ match: matchOf('r1', 'ended'), state: stateOf('r1', 'ended') })).toBe('ended');
    expect(reload).not.toHaveBeenCalled();
  });

  it('keeps the last view while the next round loads, and none without a round', () => {
    const { after } = shown({ match: matchOf('r1', 'ended'), state: stateOf('r1', 'ended') });
    expect(after({ match: matchOf('r2', 'countdown'), state: null })).toBe('ended');
    expect(after({ match: matchOf('r2', 'countdown'), state: stateOf('r2', 'countdown') })).toBe(
      'countdown',
    );
    expect(after({ match: matchOf(null), state: null })).toBeUndefined();
  });
});
