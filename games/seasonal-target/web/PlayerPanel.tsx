/**
 * @file   games/seasonal-target/web/PlayerPanel.tsx
 * @module games/seasonal-target/web
 * @brief  The player's round scene: the target room, with the board the input draws into.
 *
 * Responsibility: 02d §11.1 (O208). The platform draws the player's panel in the scene's stage:
 *                 the target room (./Room) with the plaque (legend, halved area, hint, Fallen
 *                 tiles), the board and the ranking. The grid with the selection belongs to the
 *                 input (./TargetInput), because only the input can act; it draws it into the
 *                 room's board slot (./slot). While no input does (the player hit their target or
 *                 ran out of time, and the platform shows its notice in the bar), the room draws
 *                 the grid itself, read-only, with the player's guesses, for the rest of the round
 *                 (T78, O136).
 * Depends on:     react, @smg/game-sdk (props), @smg-game/seasonal-target (types), ./heat,
 *                 ./measure, ./players, ./Room, ./slot, ./TileGrid
 * Used by:        ./index
 * Spec:           docs/spec/02d-game-seasonal-target.md §8, §11, §11.1
 */
import type { PlayerView } from '@smg-game/seasonal-target';
import type { PlayerPanelProps } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { shotsOf, tilesOf } from './heat.js';
import { readable, useTileSize } from './measure.js';
import { marksFor } from './players.js';
import { Room } from './Room.js';
import { useSlot } from './slot.js';
import { TileGrid } from './TileGrid.js';

// The board of a player no input draws for: the grid with their guesses, read-only.
function ReadOnlyBoard(p: { readonly view: PlayerView; readonly props: PlayerPanelProps }) {
  const v = p.view;
  const size = useTileSize(v.map.width);
  return (
    <TileGrid
      map={v.map}
      area={v.area}
      quarters={v.hint}
      fallen={v.fallen}
      tiles={tilesOf(shotsOf(v.guesses, v.log), p.props)}
      marks={marksFor(p.props)}
      variant="board"
      numbers={readable(size.px)}
      tags={readable(size.px)}
      gridRef={size.ref}
      label="The grid with your guesses."
    />
  );
}

export function PlayerPanel(props: PlayerPanelProps): ReactElement {
  const v = props.view as PlayerView;
  const { claims } = useSlot();
  const grid = claims > 0 ? null : <ReadOnlyBoard view={v} props={props} />;
  return <Room view={v} panel={props} sizeLine={null} grid={grid} testId="st-player" />;
}
