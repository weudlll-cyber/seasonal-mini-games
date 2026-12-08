/**
 * @file   games/seasonal-target/web/Room.tsx
 * @module games/seasonal-target/web
 * @brief  Seasonal Target's round scene: the target room in the shared scene frame.
 *
 * Responsibility: 02d §11.1 (O208). The shared frame (@smg/ui SceneFrame: the match standings, the
 *                 object, the ranking with the viewer's own row pinned) with the game's object,
 *                 the target room: on its wall the grid's facts on a plaque (the heat legend, a
 *                 halved area or the spectator's size line, Spring's hint, a Leaf Fall round's
 *                 Fallen tiles: ./HeatLegend, ./GridLines, ./FallenCells) and the
 *                 board, a framed box as large as the centre allows. The board holds the slot the
 *                 player's input draws the grid into (./slot, ./TargetInput) or, where no input
 *                 does (a spectator, a player who hit their target), the grid the caller gives
 *                 (`grid`); over it the viewer's dart (./BoardFx). The ranking's rows are the
 *                 server's (`view.ranking`), each drawn by ./RankLine. The look is ./room.css.
 * Depends on:     react, @smg-game/seasonal-target (types), @smg/game-sdk (props), @smg/ui
 *                 (SceneFrame), ./BoardFx, ./FallenCells, ./HeatLegend, ./GridLines, ./players,
 *                 ./RankLine, ./slot, ./room.css
 * Used by:        ./PlayerPanel, ./SpectatorPanel
 * Spec:           docs/spec/02d-game-seasonal-target.md §11, §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { Area, PlayerView } from '@smg-game/seasonal-target';
import type { SpectatorPanelProps } from '@smg/game-sdk';
import { SceneFrame } from '@smg/ui';
import type { ReactElement, ReactNode } from 'react';

import { BoardFx, type FxGuess } from './BoardFx.js';
import { FallenCells, leafFallOn } from './FallenCells.js';
import { HeatLegend } from './HeatLegend.js';
import { GridLines } from './GridLines.js';
import { marksFor } from './players.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';
import { setSlot } from './slot.js';
import './room.css';

// What the room shows of a player's or a spectator's view.
type RoomView = Pick<PlayerView, 'map' | 'feedbackMode' | 'hint' | 'fallen' | 'log' | 'ranking'> & {
  readonly area: Area | null;
  readonly guesses?: readonly FxGuess[];
};

export interface RoomProps {
  readonly view: RoomView;
  readonly panel: SpectatorPanelProps;
  // The spectator's size line in individual mode, else null.
  readonly sizeLine: string | null;
  // The grid the room draws itself, or null while the player's input draws it into the slot.
  readonly grid: ReactNode;
  // The marker of the object, for the tests and the e2e (`st-player`, `st-spectator`).
  readonly testId: string;
}

function RoomObject(p: RoomProps): ReactElement {
  const v = p.view;
  return (
    <div className="st-room-wall" data-testid={p.testId}>
      <div className="st-plaque">
        <HeatLegend mode={v.feedbackMode} />
        <GridLines map={v.map} area={v.area} sizeLine={p.sizeLine} hint={v.hint} />
        {leafFallOn(p.panel) ? <FallenCells fallen={v.fallen} /> : null}
      </div>
      <div className="st-board st-room-board">
        {/* The input's grid lands here (./slot); the box stays out of the way of its layout. */}
        <div className="st-slot" ref={setSlot} />
        {p.grid}
        <BoardFx map={v.map} own={v.guesses ?? []} />
      </div>
    </div>
  );
}

export function Room(p: RoomProps): ReactElement {
  const { names, viewerKey = null, standings } = p.panel;
  const marks = marksFor(p.panel);
  const renderRow = (r: RankRow): ReactElement => (
    <RankLine
      row={r}
      name={names[r.playerId] ?? r.playerId}
      mark={marks[r.playerId]}
      closeness={p.view.feedbackMode === 'closeness'}
    />
  );
  // The object fits anew when its plaque changes in parts (a hint, a halving, fallen tiles).
  const fitKey = [
    p.view.hint === null,
    p.view.area?.left,
    p.view.area?.right,
    p.view.fallen.length,
  ];
  return (
    <SceneFrame
      look="st-room"
      object={<RoomObject {...p} />}
      standings={standings}
      viewerKey={viewerKey}
      // The round's figure codes for each ranking row's bust (O212 K2).
      ranking={{ ...p.view.ranking, renderRow, signature: rankSignature, figures: p.panel.figures }}
      fitKey={fitKey.join('|')}
    />
  );
}
