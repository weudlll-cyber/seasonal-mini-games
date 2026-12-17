/**
 * @file   games/guess-the-number/web/RankLine.tsx
 * @module games/guess-the-number/web
 * @brief  One row of the studio's ranking, after the place the frame draws.
 *
 * Responsibility: 02 §12.1 (O208). The name ("(you)" after the viewer's own), then where the viewer
 *                 may see it the hottest number with its arrow and word, a small heat bar and the
 *                 comment (the guess's own comment where the view still holds the guess, else the
 *                 tier's word; a phone leaves a longer one out where fewer than about eight of its
 *                 characters fit, O270), the number of tries, and "solved · place 2" once the player found
 *                 their number. Where the answers are hidden the server sends no best guess, and
 *                 the row shows the name, the tries and a solve only (02 §12.1 "Visibility").
 *                 `rankSignature` is what makes a row flash once when it changes (@smg/ui
 *                 SceneFrame): the tries, the best guess and its answer, the solve.
 * Depends on:     react, @smg-game/guess-the-number (PlayerView), @smg/game-sdk (formatNumber),
 *                 @smg/ui (KeptName: the name keeps its first ten characters, K177), ./studioParts
 * Used by:        ./Studio
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import type { PlayerView } from '@smg-game/guess-the-number';
import { formatNumber } from '@smg/game-sdk';
import { KeptName } from '@smg/ui';
import type { ReactElement } from 'react';

import { Answer, Heat, tierWord } from './studioParts.js';

export type RankRow = PlayerView['ranking']['rows'][number];

export const rankSignature = (r: RankRow): string =>
  [r.tries, r.solvedPlace ?? '', r.best?.receiveSeq ?? '', r.best?.feedback ?? ''].join('|');

const triesText = (n: number): string => `${formatNumber(n)} ${n === 1 ? 'try' : 'tries'}`;

export function RankLine(p: {
  readonly row: RankRow;
  readonly name: string;
  readonly you: boolean;
  // The best guess's comment where the view holds it, else null.
  readonly comment: string | null;
}): ReactElement {
  const { best } = p.row;
  const words = p.comment ?? (best?.tier == null ? null : tierWord(best.tier));
  return (
    <>
      <span className="gtn-rank-name">
        <KeptName name={p.name} />
        {p.you ? <b className="gtn-rank-you"> (you)</b> : null}
      </span>
      {best === null ? null : (
        <span className="gtn-rank-best">
          <span className="gtn-value">{formatNumber(best.value)}</span>{' '}
          <Answer feedback={best.feedback} pending={false} />
          {best.tier === null ? null : <Heat tier={best.tier} small />}
        </span>
      )}
      {words === null ? null : (
        <span className="gtn-rank-comment" title={words}>
          {/* Longer than eight characters, a phone leaves it out where fewer of them fit. */}
          <span data-long={words.length > 8 ? 'true' : undefined}>{words}</span>
        </span>
      )}
      <span className="gtn-rank-tries">{triesText(p.row.tries)}</span>
      {p.row.solvedPlace === null ? null : (
        <span className="gtn-rank-solved">solved · place {formatNumber(p.row.solvedPlace)}</span>
      )}
    </>
  );
}
