/**
 * @file   packages/ui/src/scene/SceneTable.tsx
 * @module ui/scene
 * @brief  The casino table of the shared scene: a wooden rail, a green felt, the players around it.
 *
 * Responsibility: DECISIONS O203. An oval (`flat`: a felt surface, for a phone) with the game's
 *                 content on the felt (the children) and the seat ring (./SeatRing) around its rim.
 *                 The game gives the seats; this draws and places them. The room around the table is
 *                 the `.smg-room` class and the `--smg-room` tokens (./scene.css), which a game puts
 *                 on its stage or maps to its own hooks. Nothing here knows a game.
 * Depends on:     react, ./SeatRing, ./scene.css
 * Used by:        games/mind-games/web/Table
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { ReactElement, ReactNode } from 'react';

import { SeatRing, type SeatRingProps } from './SeatRing.js';

export interface SceneTableProps extends SeatRingProps {
  readonly children: ReactNode;
}

export function SceneTable(p: SceneTableProps): ReactElement {
  const { children, ...ring } = p;
  const surface = (
    <div className="smg-oval" data-flat={p.flat === true ? 'true' : 'false'}>
      <div className="smg-felt">{children}</div>
      {p.flat === true ? null : <SeatRing {...ring} />}
    </div>
  );
  // A phone's row of seats comes above the surface, not around it.
  return p.flat === true ? (
    <>
      <SeatRing {...ring} />
      {surface}
    </>
  ) : (
    surface
  );
}
