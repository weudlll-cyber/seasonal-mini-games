/**
 * @file   games/safecracker/web/RankLine.tsx
 * @module games/safecracker/web
 * @brief  One row of the vault's ranking, after the place the frame draws; the pegs and their legend.
 *
 * Responsibility: 02b §10.1 (O208). The name ("(you)" after the viewer's own), then where the viewer
 *                 may see it the best attempt as spaced digits with its pegs: one filled disc per
 *                 digit in its place (green), one hollow ring per right digit elsewhere (yellow);
 *                 the shape carries the meaning, the colour only helps, and the counts in words
 *                 ("1 right · 2 wrong places", ./text `answerOf`) are the row's accessible text;
 *                 then the number of tries and "solved · place 2" once the player opened their safe.
 *                 Where the answers are hidden the server sends no best attempt, and the row shows
 *                 the name, the tries and a solve only (02 §12.1 "Visibility"). `rankSignature`
 *                 makes a row flash once when it changes (@smg/ui SceneFrame): the tries, the best
 *                 attempt and its answer, the solve. `PegLegend` says once what the pegs mean.
 * Depends on:     react, @smg-game/safecracker (PlayerView), @smg/game-sdk (formatNumber,
 *                 GuessAnswer), ./text
 * Used by:        ./Vault
 * Spec:           docs/spec/02b-game-safecracker.md §10, §10.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView } from '@smg-game/safecracker';
import { formatNumber, type GuessAnswer } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { answerOf } from './text.js';

export type RankRow = PlayerView['ranking']['rows'][number];

export const rankSignature = (r: RankRow): string =>
  [
    r.tries,
    r.solvedPlace ?? '',
    r.best?.receiveSeq ?? '',
    r.best?.feedback.exact ?? '',
    r.best?.feedback.near ?? '',
  ].join('|');

const triesText = (n: number): string => `${formatNumber(n)} ${n === 1 ? 'try' : 'tries'}`;

type PegKind = NonNullable<GuessAnswer['pegs']>[number];

// One peg: a filled disc for a digit in place, a hollow ring for a right digit elsewhere (this
// game's answers have no third kind).
const Peg = ({ kind }: { readonly kind: PegKind }): ReactElement => (
  <span className="sc-peg" data-peg={kind} />
);

// The pegs of an answer (./text `answerOf`, in place first), for the eye only: the row's words say
// the same.
function Pegs(p: { readonly pegs: NonNullable<GuessAnswer['pegs']> }): ReactElement {
  return (
    <span className="sc-pegs" aria-hidden="true" data-testid="pegs">
      {p.pegs.map((kind, i) => (
        <Peg key={i} kind={kind} />
      ))}
    </span>
  );
}

// What the pegs mean, once (02b §10.1), with the answers' words the Log panel's rows use (T143). It
// flows as text, a peg and its word never parted (./vaultParts.css).
export function PegLegend(): ReactElement {
  return (
    <p className="sc-peg-legend" data-testid="peg-legend">
      <span className="sc-peg-key">
        <span className="sc-peg-term">
          <Peg kind="hit" /> <strong>right</strong>
        </span>{' '}
        = right digit, right place
      </span>{' '}
      <span className="sc-peg-key">
        <span className="sc-peg-term">
          <Peg kind="near" /> <strong>wrong place</strong>
        </span>{' '}
        = right digit in the wrong place
      </span>
    </p>
  );
}

export function RankLine(p: {
  readonly row: RankRow;
  readonly name: string;
  readonly you: boolean;
  // The code's length, for the answer's words.
  readonly length: number;
}): ReactElement {
  const { best } = p.row;
  const answer = best === null ? null : answerOf(best.feedback, p.length);
  return (
    <>
      <span className="sc-rank-name">
        {p.name}
        {p.you ? <b className="sc-rank-you"> (you)</b> : null}
      </span>
      {best === null || answer === null ? null : (
        <span className="sc-rank-best">
          <span className="sc-code" data-testid="rank-code">
            {best.value}
          </span>
          <Pegs pegs={answer.pegs ?? []} />
          {/* The counts in words for a screen reader; the pegs say them to the eye. */}
          <span className="smg-visually-hidden">: {answer.text}</span>
        </span>
      )}
      <span className="sc-rank-tries">{triesText(p.row.tries)}</span>
      {p.row.solvedPlace === null ? null : (
        <span className="sc-rank-solved">solved · place {formatNumber(p.row.solvedPlace)}</span>
      )}
    </>
  );
}
