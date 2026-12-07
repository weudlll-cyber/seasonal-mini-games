/**
 * @file   games/bomb-defusal/web/RankLine.tsx
 * @module games/bomb-defusal/web
 * @brief  One row of the bunker's ranking, after the place the frame draws.
 *
 * Responsibility: 02c §11.1 (O208). The name ("(you)" after the viewer's own), then where the viewer
 *                 may see it the best attempt as colour chips in cutting order: ✓ on each chip of
 *                 the right start, ✂ on the first wrong cut, the rest plain; every chip carries its
 *                 colour's name as accessible text and tooltip ("red, right"), so nothing rests on
 *                 colour alone. Then "3 of 6" right, or the explosion icon and "BOOM" for none
 *                 right; the number of tries; "defused · place 2" once the player defused their
 *                 bomb. Where the answers are hidden the server sends no best attempt, and the row
 *                 shows the name, the tries and a solve only (02 §12.1 "Visibility").
 *                 `rankSignature` is what makes a row flash once when it changes (@smg/ui
 *                 SceneFrame): the tries, the best attempt and its answer, the solve.
 * Depends on:     react, @smg-game/bomb-defusal (PlayerView, Wire), @smg/game-sdk (formatNumber),
 *                 ./text (BOOM_ICON), ./WireChip (Swatch)
 * Used by:        ./Bunker
 * Spec:           docs/spec/02c-game-bomb-defusal.md §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView, Wire } from '@smg-game/bomb-defusal';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { BOOM_ICON } from './text.js';
import { Swatch } from './WireChip.js';

export type RankRow = PlayerView['ranking']['rows'][number];

export const rankSignature = (r: RankRow): string =>
  [r.tries, r.solvedPlace ?? '', r.best?.receiveSeq ?? '', r.best?.feedback.correct ?? ''].join(
    '|',
  );

const triesText = (n: number): string => `${formatNumber(n)} ${n === 1 ? 'try' : 'tries'}`;

// A chip's mark: ✓ inside the right start, ✂ on the first wrong cut, none after it.
type Mark = 'right' | 'wrong' | null;
const markOf = (i: number, correct: number): Mark =>
  i < correct ? 'right' : i === correct ? 'wrong' : null;
const MARKS: Readonly<Record<'right' | 'wrong', readonly [string, string]>> = {
  right: ['✓', ', right'],
  wrong: ['✂', ', first wrong cut'],
};

function Chip(p: { readonly wire: Wire; readonly mark: Mark }): ReactElement {
  const [sign, words] = p.mark === null ? [null, ''] : MARKS[p.mark];
  return (
    <li className="bd-rank-chip" data-mark={p.mark ?? undefined} title={`${p.wire}${words}`}>
      <Swatch wire={p.wire} />
      {sign === null ? null : (
        <span className="bd-rank-mark" aria-hidden="true">
          {sign}
        </span>
      )}
      <span className="smg-visually-hidden">
        {p.wire}
        {words}
      </span>
    </li>
  );
}

// "3 of 6", or the explosion icon and "BOOM" where no cut was right.
function Score(p: { readonly correct: number; readonly cuts: number }): ReactElement {
  if (p.correct === 0) {
    return (
      <span className="bd-rank-score" data-boom="true">
        <span aria-hidden="true">{BOOM_ICON}</span> BOOM
      </span>
    );
  }
  return (
    <span className="bd-rank-score">
      {formatNumber(p.correct)} of {formatNumber(p.cuts)}
    </span>
  );
}

export function RankLine(p: {
  readonly row: RankRow;
  readonly name: string;
  readonly you: boolean;
  // The bomb's number of cuts, for "3 of 6".
  readonly cuts: number;
}): ReactElement {
  const { best } = p.row;
  return (
    <>
      <span className="bd-rank-name">
        {p.name}
        {p.you ? <b className="bd-rank-you"> (you)</b> : null}
      </span>
      {best === null ? null : (
        <>
          <ol className="bd-rank-chips" aria-label="Best attempt">
            {best.value.map((w, i) => (
              <Chip key={w} wire={w} mark={markOf(i, best.feedback.correct)} />
            ))}
          </ol>
          <Score correct={best.feedback.correct} cuts={p.cuts} />
        </>
      )}
      <span className="bd-rank-tries">{triesText(p.row.tries)}</span>
      {p.row.solvedPlace === null ? null : (
        <span className="bd-rank-solved">defused · place {formatNumber(p.row.solvedPlace)}</span>
      )}
    </>
  );
}
