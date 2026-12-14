/**
 * @file   packages/ui/src/scene/CheerRow.tsx
 * @module ui/scene
 * @brief  The winners as cheering figures, one row, "+N" for those that do not fit.
 *
 * Responsibility: the shared table scene (DECISIONS O203, O212 K2; the result's cheering winners).
 *                 Each winner is their own figure (./Figure, the kit's, laughing) on a disc in the
 *                 colour the game gives (the winning season's), name beneath. They jump once, one
 *                 after the other (`--smg-delay`, ./figure.css); under reduced motion they stand
 *                 still. As many
 *                 as fit the row's width are drawn (a winner's measured width each, `CHEER_PX` before
 *                 the first is measured), the rest counted as "+N". A game's CSS
 *                 must not make a winner's width follow the number drawn: the measure would loop. Which
 *                 players won, and in which colour, is the game's; nothing is computed here.
 *                 The figures are decoration for a screen reader (./Figure); the names are text, and "+N
 *                 more" is a button that a game can open its list of every winner with.
 * Depends on:     react, ./Figure, ./useBox, ./figure.css, ../movingMark
 * Used by:        games/mind-games/web/WinnersPanel
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useLayoutEffect, useState, type CSSProperties, type ReactElement } from 'react';

import { Figure } from './Figure.js';
import { NameWords } from './NameWords.js';
import { useBox } from './useBox.js';
import { stillAfterAnimation } from '../movingMark.js';

export interface Cheerer {
  readonly key: string;
  readonly name: string;
  readonly color: string;
  readonly own: boolean;
  // The winner's figure code (kit K153, O212 K2); absent: the random figure of the key.
  readonly figure?: string | undefined;
}

// One winner's width in the row, in pixels, until the first one has been measured (a game's CSS may
// make them smaller): the figure's and a little air.
const CHEER_PX = 64;
// The delay between two jumps, in milliseconds.
const STAGGER_MS = 90;

// How many of `total` winners fit `width`, the last place being "+N" where not all do.
export function cheerFit(total: number, width: number, slot = CHEER_PX): number {
  const places = Math.max(1, Math.floor(width / slot));
  return total <= places ? total : Math.max(1, places - 1);
}

export interface CheerRowProps {
  readonly winners: readonly Cheerer[];
  // Makes the "+N more" place a button (a game opens its list of every winner with it).
  readonly onMore?: () => void;
  readonly moreExpanded?: boolean;
  readonly moreControls?: string;
  // Each name on one line, ending in an ellipsis where it is longer than its winner's width (its
  // title the whole name); otherwise it wraps whole.
  readonly oneLine?: boolean;
}

// A winner's name under the figure: on one line, or whole and wrapping (./NameWords).
function Name(p: { readonly name: string; readonly oneLine: boolean }): ReactElement {
  return (
    <span className={p.oneLine ? 'smg-cheer-name' : 'smg-cheer-name smg-name-fit'} title={p.name}>
      {p.oneLine ? p.name : <NameWords name={p.name} />}
    </span>
  );
}

export function CheerRow(p: CheerRowProps): ReactElement {
  const { ref, size } = useBox();
  // A winner's real width (and the gap), so a game that draws them smaller fits more of them.
  const [slot, setSlot] = useState(CHEER_PX);
  useLayoutEffect(() => {
    const one = ref.current?.querySelector<HTMLElement>('.smg-cheerer');
    if (one !== null && one !== undefined)
      setSlot((s) => (s === one.offsetWidth + 4 ? s : one.offsetWidth + 4));
  });
  const n = cheerFit(p.winners.length, size.width, slot);
  const shown = p.winners.slice(0, n);
  const rest = p.winners.length - shown.length;
  return (
    <div ref={ref} className="smg-cheer" data-line={p.oneLine === true} data-testid="cheer-row">
      {shown.map((w, i) => (
        <span
          key={w.key}
          className="smg-cheerer"
          data-own={w.own}
          data-sk-motion=""
          {...stillAfterAnimation}
          style={{ '--smg-delay': `${String(i * STAGGER_MS)}ms` } as CSSProperties}
        >
          <Figure code={w.figure} seed={w.key} color={w.color} own={w.own} cheer />
          <Name name={w.name} oneLine={p.oneLine === true} />
        </span>
      ))}
      {rest > 0 ? (
        <button
          type="button"
          className="smg-cheer-more"
          aria-expanded={p.moreExpanded}
          aria-controls={p.moreControls}
          onClick={p.onMore}
        >
          +{rest} more
        </button>
      ) : null}
    </div>
  );
}
