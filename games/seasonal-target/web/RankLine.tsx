/**
 * @file   games/seasonal-target/web/RankLine.tsx
 * @module games/seasonal-target/web
 * @brief  One row of the target room's ranking, after the place the frame draws.
 *
 * Responsibility: 02d §11.1 (O208). The player's tag with its marker (O62) and name, then where
 *                 the viewer may see it the hottest guess's heat, a swatch in its colour step
 *                 (./heat.css, from the server's heat, ./heat `heatStep`), and in words
 *                 ("Warm", "Found"; never colour alone; never its tile, O213 M5), the number of tries, and "hit the target
 *                 · place 2" once the player found theirs. Where the answers are hidden the server
 *                 sends no best guess, and the row shows the name, the tries and a find only (02
 *                 §12.1 "Visibility"). `rankSignature` is what makes a row flash once when it
 *                 changes (@smg/ui SceneFrame): the tries, the best guess and its heat, the find.
 * Depends on:     react, @smg-game/seasonal-target (PlayerView, FOUND), @smg/game-sdk
 *                 (formatNumber), @smg/ui (PlayerMark), ./heat, ./words
 * Used by:        ./Room
 * Spec:           docs/spec/02d-game-seasonal-target.md §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import { FOUND, type PlayerView } from '@smg-game/seasonal-target';
import { formatNumber } from '@smg/game-sdk';
import { PlayerMark, type MarkView } from '@smg/ui';
import type { ReactElement } from 'react';

import { heatStep } from './heat.js';
import { heatWord } from './words.js';

export type RankRow = PlayerView['ranking']['rows'][number];

export const rankSignature = (r: RankRow): string =>
  [r.tries, r.solvedPlace ?? '', r.best?.receiveSeq ?? '', r.best?.heat ?? ''].join('|');

const triesText = (n: number): string => `${formatNumber(n)} ${n === 1 ? 'try' : 'tries'}`;

export function RankLine(p: {
  readonly row: RankRow;
  readonly name: string;
  readonly mark: MarkView | undefined;
  // The round's answers are `closeness` mode's tiers, coloured in steps of their own (T151).
  readonly closeness: boolean;
}): ReactElement {
  const { best } = p.row;
  return (
    <>
      <span className="st-rank-name">
        {p.mark === undefined ? null : <PlayerMark mark={p.mark} />}
        {p.name}
      </span>
      {best === null ? null : (
        <span className="st-rank-best">
          <span
            className="st-swatch"
            data-step={heatStep(best.heat, p.closeness)}
            aria-hidden="true"
          />
          {heatWord(best.heat)}
        </span>
      )}
      <span className="st-rank-tries">{triesText(p.row.tries)}</span>
      {p.row.solvedPlace === null ? null : (
        <span className="st-rank-solved">
          {FOUND} · place {formatNumber(p.row.solvedPlace)}
        </span>
      )}
    </>
  );
}
