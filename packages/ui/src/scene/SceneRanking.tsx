/**
 * @file   packages/ui/src/scene/SceneRanking.tsx
 * @module ui/scene
 * @brief  The scene's ranking: one row per player as the server ordered them, the viewer's own
 *         pinned on the gold tint while it is out of sight.
 *
 * Responsibility: 02 §12.1 (O208, O229). Under a caption ("Ranking", the kit's `.sk-caption`, and the
 *                 game's `legend`, its key to the rows' marks, where it has one) the list holds every
 *                 row in the order given, the viewer's own on the gold tint at its place. Its copy
 *                 stands at the top edge of the list's box only while that row is out of sight
 *                 (the kit's pinned own row, v0.65.0, one rule for every list).
 *                 The frame draws each row's place and the player's bust (../Bust, the kit's
 *                 player figure from the view's `figures`, O212 K2) and hands the rest of the row
 *                 to the game (`renderRow`); it sorts nothing and ranks nothing. The list is the kit's dense
 *                 plain list (`.sk-plain-list--dense`) in the kit's scroll box (`ScrollBox`, its
 *                 "More below" fade in the panel's colour), a Tab stop while it scrolls
 *                 (`useScrollTabStop`), keeping a floor of rows in sight (./sceneFrame.css) and
 *                 showing whole rows only above the strip (`wholeRows`, kit v0.62.0). A
 *                 row whose content changed (the game's `signature`) flashes once (./useFlash). A game
 *                 may set a phone's least rows (`phoneRows`, the kit's `leastRows`).
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useScrollTabStop), ../Bust, ./useFlash,
 *                 ./useSceneView
 * Used by:        ./SceneFrame
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import { type ReactElement, type ReactNode } from 'react';

import { Bust } from '../Bust.js';
import { useFlash } from './useFlash.js';
import { useSceneView } from './useSceneView.js';

// What the frame needs of a row: whose it is and its place; the rest is the game's.
export interface SceneRankRow {
  readonly playerId: string;
  readonly place: number;
}

export interface SceneRankingProps<R extends SceneRankRow> {
  // Every row in the server's order, and the viewer's own (null for a spectator).
  readonly rows: readonly R[];
  readonly own: R | null;
  // The row after its place, in the game's words: the name, the best guess, the tries.
  readonly renderRow: (row: R) => ReactNode;
  // The row's content in short: when it changes, the row flashes once.
  readonly signature: (row: R) => string;
  // A phone's least rows in sight where the game's differ from the frame's floor (./sceneFrame.css):
  // the kit counts them, the viewer's pinned copy above them with them.
  readonly phoneRows?: number;
  // The game's key to its rows' marks (Safecracker's pegs), right under the caption.
  readonly legend?: ReactNode;
  // Every player's figure code by key (the round view's `figures`, O212 K2): each row's bust.
  readonly figures?: Readonly<Record<string, string>> | undefined;
}

// One row's parts: the place, the player's bust, then the game's content.
function RowBody<R extends SceneRankRow>(p: {
  readonly row: R;
  readonly render: (row: R) => ReactNode;
  readonly figures: Readonly<Record<string, string>> | undefined;
}): ReactElement {
  return (
    <>
      <span className="smg-scene-place">{p.row.place}</span>
      <Bust code={p.figures?.[p.row.playerId]} seed={p.row.playerId} />
      <span className="smg-scene-row-body">{p.render(p.row)}</span>
    </>
  );
}

export function SceneRanking<R extends SceneRankRow>(p: SceneRankingProps<R>): ReactElement {
  const lit = useFlash(p.rows.map((r) => [r.playerId, p.signature(r)] as const));
  // The list is a Tab stop, named, while it scrolls (WCAG 2.1.1).
  const scrolls = useScrollTabStop(undefined, 'Ranking');
  const flash = (r: R): 'true' | undefined => (lit.has(r.playerId) ? 'true' : undefined);
  const ownId = p.own?.playerId ?? null;
  const { picture } = useSceneView();
  const least = picture || p.phoneRows === undefined ? {} : { leastRows: p.phoneRows };
  return (
    <section className="smg-scene-ranking" aria-label="Ranking" data-scene-row="rest">
      <h2 className="sk-caption smg-scene-caption">Ranking</h2>
      {p.legend}
      <ScrollBox className="smg-scene-rank-box" boxRef={scrolls} wholeRows {...least}>
        {/* The viewer's row once more, shown by the kit only while theirs is out of sight (O229). */}
        {p.own === null ? null : (
          <div
            className="smg-scene-row smg-scene-own"
            data-own="true"
            data-sk-own-pin="top"
            data-flash={flash(p.own)}
            data-testid="ranking-own"
          >
            <RowBody row={p.own} render={p.renderRow} figures={p.figures} />
          </div>
        )}
        <ol
          className="sk-plain-list sk-plain-list--dense smg-scene-rank-rows"
          data-testid="ranking-rows"
          data-sk-volatile
        >
          {p.rows.map((r) => (
            <li
              key={r.playerId}
              className="smg-scene-row"
              data-own={r.playerId === ownId ? 'true' : undefined}
              data-sk-own={r.playerId === ownId ? '' : undefined}
              data-flash={flash(r)}
            >
              <RowBody row={r} render={p.renderRow} figures={p.figures} />
            </li>
          ))}
        </ol>
      </ScrollBox>
    </section>
  );
}
