/**
 * @file   games/guess-the-number/web/LedPanel.tsx
 * @module games/guess-the-number/web
 * @brief  The studio's LED panel: the last guess, its answer, its heat and its comment.
 *
 * Responsibility: 02 §12.1 (O208). In the centre of the studio, "YOUR LAST GUESS" for a player
 *                 (their newest guess) or "LATEST GUESS" with the player's name for a spectator
 *                 (the newest guess the view shows): the number in large LED type, the answer
 *                 with its arrow and word (./studioParts), a heat bar filled to the tier with the
 *                 tier's word, and the closeness comment; while Frost holds the answer, "answer
 *                 arriving… 2 s". A new guess or its answer arriving draws the body anew, so it
 *                 pops in (./studio.css, still under reduced motion). The panel is a live region:
 *                 a screen reader hears each new answer.
 * Depends on:     react, @smg/game-sdk (formatNumber), ./studioParts
 * Used by:        ./Studio
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { Answer, Heat, tierWord, type Feedback, type Tier } from './studioParts.js';

// The guess the panel shows, as far as the viewer may see it.
export interface LedGuess {
  readonly key: string;
  // The player's name for a spectator; null on the player's own panel.
  readonly who: string | null;
  readonly value: number | null;
  readonly feedback: Feedback | null;
  readonly tier: Tier | null;
  readonly comment: string | null;
  readonly pending: boolean;
  readonly left: number | null;
}

function LedBody({ g }: { readonly g: LedGuess }): ReactElement {
  return (
    <div className="gtn-led-body">
      <p className="gtn-led-line">
        <span className="gtn-led-number" data-testid="led-number">
          {g.value === null ? '?' : formatNumber(g.value)}
        </span>{' '}
        <Answer feedback={g.feedback} pending={g.pending} left={g.left} />
      </p>
      {g.tier === null || g.pending ? null : (
        <p className="gtn-led-heat">
          <Heat tier={g.tier} /> <span className="gtn-led-tier">{tierWord(g.tier)}</span>
        </p>
      )}
      {g.comment === null ? null : <p className="gtn-led-comment">{g.comment}</p>}
    </div>
  );
}

export function LedPanel(p: {
  readonly title: string;
  readonly guess: LedGuess | null;
}): ReactElement {
  return (
    // One row for the object's whole-row cut (kit `data-sk-row`): the panel shows with its lower edge or not.
    <section
      className="gtn-led"
      aria-label={p.title}
      aria-live="polite"
      data-testid="led"
      data-sk-row
    >
      {/* A spectator's player stands beside the title, not on a line of its own: with it "Just in" reached
          past the studio and lost its "More below". */}
      <div className="gtn-led-head">
        <h2 className="gtn-led-title">{p.title}</h2>
        {p.guess?.who == null ? null : <p className="gtn-led-who">{p.guess.who}</p>}
      </div>
      {p.guess === null ? (
        <p className="gtn-led-empty">No guess yet.</p>
      ) : (
        // Keyed by the guess and its answer: a new one pops in.
        <LedBody key={`${p.guess.key}|${p.guess.feedback ?? 'held'}`} g={p.guess} />
      )}
    </section>
  );
}
