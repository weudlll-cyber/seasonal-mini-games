/**
 * @file   games/seasonal-target/web/SpectatorPanel.tsx
 * @module games/seasonal-target/web
 * @brief  What a spectator sees in the round's scene: the target room with the players' guesses.
 *
 * Responsibility: the target room (./Room, 02d §11.1) with its board holding the grid
 *                 (./TileGrid) and the tiles of shared `numbers`/`full` (coloured by their
 *                 answers under `full`, each with its player's corner mark in their list colour
 *                 and named on its label), the fallen tiles hatched; on the plaque the heat legend,
 *                 the shared target area (outside it dimmed) and quarter (tinted), in individual
 *                 mode only the size every area has, never anyone's own area or quarter (02d §10),
 *                 and in a Leaf Fall round the Fallen tiles. Nothing about a target, and nothing
 *                 narrowed from the answers; the ranking as the server sends it to a spectator.
 * Depends on:     react, @smg/game-sdk (props), @smg-game/seasonal-target (types), ./heat,
 *                 ./measure, ./players, ./Room, ./TileGrid, ./words
 * Used by:        ./index
 * Spec:           docs/spec/02d-game-seasonal-target.md §10, §11.1
 */
import type { SpectatorView } from '@smg-game/seasonal-target';
import type { SpectatorPanelProps } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { shotsOf, tilesOf } from './heat.js';
import { readable, useTileSize } from './measure.js';
import { marksFor } from './players.js';
import { Room } from './Room.js';
import { TileGrid } from './TileGrid.js';
import { sizeText } from './words.js';

export function SpectatorPanel(props: SpectatorPanelProps): ReactElement {
  const v = props.view as SpectatorView;
  const size = useTileSize(v.map.width);
  // Individual mode: the size of every target area once halving has shrunk them.
  const halved = v.areaSize.width !== v.map.width || v.areaSize.height !== v.map.height;
  const sizeLine =
    v.area === null && halved
      ? `Every target area: ${sizeText(v.areaSize.width, v.areaSize.height)}`
      : null;
  const grid = (
    <TileGrid
      map={v.map}
      area={v.area}
      quarters={v.hint}
      fallen={v.fallen}
      tiles={tilesOf(shotsOf([], v.log), props)}
      marks={marksFor(props)}
      variant="board"
      numbers={readable(size.px)}
      tags={readable(size.px)}
      gridRef={size.ref}
      label="The grid with the players' guesses."
    />
  );
  return <Room view={v} panel={props} sizeLine={sizeLine} grid={grid} testId="st-spectator" />;
}
