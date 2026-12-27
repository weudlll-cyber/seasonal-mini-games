/**
 * @file   games/seasonal-target/web/gridProps.ts
 * @module games/seasonal-target/web
 * @brief  What the tile grid is given.
 *
 * Responsibility: the one description of the grid's props, so the grid (./TileGrid), its
 *                 highlight facts (./tileHighlight) and its reading cursor (./readCursor) use it
 *                 without importing each other.
 * Depends on:     react (types), @smg/ui (MarkView), @smg-game/seasonal-target (types), ./heat
 * Used by:        ./TileGrid, ./tileHighlight, ./readCursor, ./Loupe
 * Spec:           docs/spec/02d-game-seasonal-target.md §6, §8
 */
import type { Area, Cell, MapSize, QuarterPair } from '@smg-game/seasonal-target';
import type { MarkView } from '@smg/ui';
import type { KeyboardEvent, Ref } from 'react';

import type { Tile } from './heat.js';

export interface TileGridProps {
  readonly map: MapSize;
  // The cells drawn: the whole grid, or the loupe's window.
  readonly shown?: Area;
  // The target area; tiles outside it are dimmed. Null: nothing is dimmed.
  readonly area: Area | null;
  // Spring's two quarters, or null.
  readonly quarters: QuarterPair | null;
  readonly fallen: readonly Cell[];
  readonly tiles: ReadonlyMap<string, Tile>;
  // Every player's tag and marker by key (O62).
  readonly marks: Readonly<Record<string, MarkView>>;
  readonly numbers: boolean;
  // Tiles of 20 px or more: the first guesser's tag in the corner.
  readonly tags: boolean;
  readonly label: string;
  // How the grid is sized (./tiles.css): filling its box (the stage, the spectator's and the
  // result's box), or the loupe's large tiles.
  readonly variant: 'board' | 'loupe';
  readonly selected?: Cell | null;
  readonly target?: Cell | null;
  readonly gridRef?: Ref<HTMLDivElement>;
  readonly onTile?: (cell: Cell) => void;
  readonly onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
}
