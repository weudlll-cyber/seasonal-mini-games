/**
 * @file   packages/ui/src/scene/SceneTable.tsx
 * @module ui/scene
 * @brief  The casino table of the shared scene: a wooden rail, a green felt, the players behind it.
 *
 * Responsibility: DECISIONS O203, O204. An oval with the game's content on the felt (the children) and
 *                 the seat ring (./SeatRing) outside its rail. The game gives the seats; this draws and
 *                 places them. `flat` (a phone) is the felt surface alone: no figures, no names, only
 *                 the action. The room around the table is the `--smg-room` tokens (./scene.css),
 *                 which a game maps to its own hooks. Nothing here knows a game.
 * Depends on:     react, ./SeatRing, ./scene.css
 * Used by:        games/mind-games/web/Table
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { ReactElement, ReactNode } from 'react';

import { SeatRing, type SeatRingProps } from './SeatRing.js';
import './scene.css';

export interface SceneTableProps extends SeatRingProps {
  readonly children: ReactNode;
  // A phone: the felt surface alone, without the players around it.
  readonly flat?: boolean;
}

export function SceneTable(p: SceneTableProps): ReactElement {
  const { children, flat, ...ring } = p;
  return (
    <div className="smg-oval" data-flat={flat === true ? 'true' : 'false'}>
      <div className="smg-felt">{children}</div>
      {flat === true ? null : <SeatRing {...ring} />}
    </div>
  );
}
