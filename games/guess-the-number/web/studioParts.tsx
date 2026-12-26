/**
 * @file   games/guess-the-number/web/studioParts.tsx
 * @module games/guess-the-number/web
 * @brief  The studio's small parts: an answer with its arrow, a heat bar, Frost's seconds left.
 *
 * Responsibility: 02 §12.1 (O208). An answer is its arrow and its word, never colour alone: ↑ and
 *                 "higher" in green, ↓ and "lower" in orange, ✓ and "correct"; while Frost holds
 *                 it, "answer arriving… 2 s" (02 §12, T150). A heat bar is filled to the tier the
 *                 server gave (the ladder's place of the tier, from way off to found; the client
 *                 computes no tier), drawn for the eye only: the tier's word stands beside it
 *                 where the bar is large. `Comment` is a guess's comment in "Just in" and the ranking.
 *                 Colours are ./studio.css.
 * Depends on:     react, @smg-game/guess-the-number (TIERS)
 * Used by:        ./LedPanel, ./JustIn, ./RankLine
 * Spec:           docs/spec/02-game-guess-the-number.md §12, §12.1
 */
import { TIERS } from '@smg-game/guess-the-number';
import type { CSSProperties, ReactElement } from 'react';

export type Tier = (typeof TIERS)[number];
export type Feedback = 'higher' | 'lower' | 'correct';

const ANSWERS: Readonly<Record<Feedback, readonly [string, string]>> = {
  higher: ['↑', 'higher'],
  lower: ['↓', 'lower'],
  correct: ['✓', 'correct'],
};

// A tier as a word on the round screen (the scenes' heat bars, 02 §12.1; 02d §5's words).
const TIER_WORDS: Readonly<Record<Tier, string>> = {
  wayOff: 'Way off',
  cold: 'Cold',
  cool: 'Cool',
  warm: 'Warm',
  hot: 'Hot',
  burning: 'Burning',
  justMissed: 'Just missed',
  correct: 'Found',
};

// The tier's word ("Burning").
export const tierWord = (tier: Tier): string => TIER_WORDS[tier];

// Whole seconds until a held answer arrives, or null where the round has no Frost delay.
export function arrivingIn(at: number, frostMs: number | null, now: () => number): number | null {
  if (frostMs === null) return null;
  return Math.max(0, Math.ceil((at + frostMs - now()) / 1_000));
}

export function Answer(p: {
  readonly feedback: Feedback | null;
  readonly pending: boolean;
  readonly left?: number | null;
}): ReactElement | null {
  if (p.pending) {
    const left = p.left ?? null;
    return (
      <span className="gtn-arriving">
        answer arriving…{left === null ? '' : ` ${String(left)} s`}
      </span>
    );
  }
  if (p.feedback === null) return null;
  const [arrow, word] = ANSWERS[p.feedback];
  return (
    <span className="gtn-answer" data-feedback={p.feedback}>
      <span aria-hidden="true">{arrow}</span> {word}
    </span>
  );
}

// A guess's comment, its whole text the tooltip; shown whole or not at all (./studioLists.css, O279).
export function Comment(p: { readonly className: string; readonly words: string }): ReactElement {
  return (
    <span className={p.className} title={p.words}>
      <span>{p.words}</span>
    </span>
  );
}

// A bar filled to the tier's place on the ladder; `small` for a ranking row.
export function Heat(p: { readonly tier: Tier; readonly small?: boolean }): ReactElement {
  const level = (TIERS.indexOf(p.tier) + 1) / TIERS.length;
  return (
    <span
      className="gtn-heat"
      data-small={p.small === true ? 'true' : undefined}
      data-tier={p.tier}
      aria-hidden="true"
    >
      <span className="gtn-heat-fill" style={{ '--gtn-heat': String(level) } as CSSProperties} />
    </span>
  );
}
