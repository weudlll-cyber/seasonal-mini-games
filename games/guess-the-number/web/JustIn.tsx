/**
 * @file   games/guess-the-number/web/JustIn.tsx
 * @module games/guess-the-number/web
 * @brief  "Just in": the newest four guesses of the round the viewer may see.
 *
 * Responsibility: 02 §12.1 (O208), under the LED panel. The rows are the game's guess rows of the
 *                 view (./text `guesses`: the viewer's own and the others' at the round's
 *                 visibility, Frost's held answers pending, 02 §6.2), newest first, the four
 *                 newest; each the name ("You" for the viewer), the number (or "a guess" where
 *                 the viewer may not see it), the answer with its arrow and word, and the comment.
 *                 The whole list with the events stays in the platform's Log panel. The viewer's
 *                 own rows are marked (`data-own`) for their tint. A list: where the object has
 *                 not the room, its rows scroll in the kit's ScrollBox ("More below") down to a
 *                 floor of one whole row, before the object itself would scroll (O209, E1; O236). Above
 *                 the strip only whole rows show (`wholeRows`, kit v0.62.0).
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useScrollTabStop), @smg/game-sdk
 *                 (GuessRow, formatNumber), ./studioParts, ./useRowsFloor
 * Used by:        ./Studio
 * Spec:           docs/spec/02-game-guess-the-number.md §6.2, §12.1
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import { formatNumber, type GuessRow } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { Answer, arrivingIn } from './studioParts.js';
import { useRowsFloor } from './useRowsFloor.js';

// How many of the newest guesses the studio shows.
const JUST_IN = 4;

// The rows "Just in" shows: newest first, as the round's list orders its rows (by when the server
// received them), the four newest.
export function justIn(rows: readonly GuessRow[]): readonly GuessRow[] {
  return [...rows].sort((a, b) => b.at - a.at).slice(0, JUST_IN);
}

export function JustIn(p: {
  readonly rows: readonly GuessRow[];
  readonly names: Readonly<Record<string, string>>;
  readonly frostMs: number | null;
  readonly now: () => number;
}): ReactElement {
  const rows = justIn(p.rows);
  // The rows' box is a Tab stop while it scrolls (WCAG 2.1.1).
  const scrolls = useScrollTabStop();
  // The section's floor: the title and the first row whole, as tall as it is (O236). Where more fit, more show.
  const floor = useRowsFloor(1);
  return (
    <section ref={floor} className="gtn-justin" aria-label="Just in">
      <h2 className="gtn-justin-title">Just in</h2>
      {rows.length === 0 ? (
        <p className="gtn-justin-empty">No guesses yet.</p>
      ) : (
        <ScrollBox className="gtn-justin-box" boxRef={scrolls} wholeRows>
          <ol className="gtn-justin-rows" data-testid="just-in" aria-live="polite">
            {rows.map((r) => (
              <li key={r.key} className="gtn-justin-row" data-own={r.playerId === null}>
                <span className="gtn-justin-who">
                  {r.playerId === null ? 'You' : (p.names[r.playerId] ?? r.playerId)}
                </span>
                <span className="gtn-value">
                  {r.value === null ? 'a guess' : formatNumber(r.value)}
                </span>
                <Answer
                  feedback={r.feedback}
                  pending={r.pending}
                  left={arrivingIn(r.at, p.frostMs, p.now)}
                />
                {r.comment === null ? null : <span className="gtn-comment">{r.comment}</span>}
              </li>
            ))}
          </ol>
        </ScrollBox>
      )}
    </section>
  );
}
