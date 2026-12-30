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
 *                 own rows are marked (`data-own`) by a 1 px outline (./studioLists.css). Never hidden (O243): where the
 *                 studio lacks the height, at least one whole row (O247, the kit's ScrollBox
 *                 `leastRows`), the rest a scroll away in the box (its thin bar showing only while it
 *                 moves). Each row is one line, the
 *                 desktop guess row's rule (T150, O159): the comment gives way first, then the name
 *                 with an ellipsis (its title has it whole; the kit's name rule K177), never the
 *                 guess or the answer (./studioLists.css).
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useScrollTabStop), @smg/game-sdk (GuessRow, formatNumber), ./studioParts
 * Used by:        ./Studio
 * Spec:           docs/spec/02-game-guess-the-number.md §6.2, §12.1
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import { formatNumber, type GuessRow } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { Answer, arrivingIn, Comment } from './studioParts.js';

// How many of the newest guesses the studio shows.
const JUST_IN = 4;

// The rows "Just in" shows: newest first, as the round's list orders its rows (by when the server
// received them), the four newest.
export function justIn(rows: readonly GuessRow[]): readonly GuessRow[] {
  return [...rows].sort((a, b) => b.at - a.at).slice(0, JUST_IN);
}

interface Props {
  readonly rows: readonly GuessRow[];
  readonly names: Readonly<Record<string, string>>;
  readonly frostMs: number | null;
  readonly now: () => number;
}

// The rows in the kit's scroll box, at least one row high where the studio lacks the height
// (./studioLists.css): its least row (`leastRows`) and its Tab stop while it scrolls (WCAG 2.1.1).
function JustInRows(p: Props): ReactElement {
  const scrolls = useScrollTabStop();
  return (
    <ScrollBox
      as="ol"
      boxRef={scrolls}
      leastRows={1}
      className="gtn-justin-rows"
      data-testid="just-in"
      aria-live="polite"
    >
      {p.rows.map((r) => (
        <li key={r.key} className="gtn-justin-row" data-own={r.playerId === null}>
          <span
            className="gtn-justin-who"
            title={r.playerId === null ? undefined : (p.names[r.playerId] ?? r.playerId)}
          >
            {r.playerId === null ? 'You' : (p.names[r.playerId] ?? r.playerId)}
          </span>
          <span className="gtn-value">{r.value === null ? 'a guess' : formatNumber(r.value)}</span>
          <Answer
            feedback={r.feedback}
            pending={r.pending}
            left={arrivingIn(r.at, p.frostMs, p.now)}
          />
          {r.comment === null ? null : <Comment className="gtn-comment" words={r.comment} />}
        </li>
      ))}
    </ScrollBox>
  );
}

export function JustIn(p: Props): ReactElement {
  const rows = justIn(p.rows);
  return (
    <section className="gtn-justin" aria-label="Just in">
      <h2 className="gtn-justin-title">Just in</h2>
      {rows.length === 0 ? (
        <p className="gtn-justin-empty">No guesses yet.</p>
      ) : (
        <JustInRows {...p} rows={rows} />
      )}
    </section>
  );
}
