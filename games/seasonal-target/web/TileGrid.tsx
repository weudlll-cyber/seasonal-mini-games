/**
 * @file   games/seasonal-target/web/TileGrid.tsx
 * @module games/seasonal-target/web
 * @brief  The grid of large heat-coloured tiles (O45), shared by the input, the loupe, the
 *         spectator and the result.
 *
 * Responsibility: one CSS grid of square tiles for the shown tiles (the whole grid, or the
 *                 loupe's 5 × 5 window), always the whole grid: tiles outside the target area
 *                 dimmed, Spring's two quarters tinted green, each with a "Hint" tag in its
 *                 outer corner tile (O51, O61), fallen tiles hatched (a pattern, not colour alone). A guessed
 *                 tile is filled by its closest answer's step (./heat, from the server's tier)
 *                 and shows the distance with a small arrow (`direction`), the distance
 *                 (`distance`) or nothing (`closeness`), a target glyph when found; the
 *                 viewer's own tiles carry a frame; from 20 px up (`tags`) a guessed tile shows
 *                 its first guesser's tag with their marker in its corner, "you" for the
 *                 viewer (`data-marked` moves the number clear of it, O62); a pending own
 *                 answer the frame with "…". Numbers are left out when the tiles are too small
 *                 to read (`numbers`). Hovering or focusing a guessed tile (on the board, the
 *                 selected tile while the grid has the focus) highlights its player
 *                 (@smg/ui `setHighlight`); while a player is highlighted, from a tile or a
 *                 list row, their tiles stay bright and the other guessed tiles dim. The selection is an outline outside the tile, unlike the own
 *                 frame inside it; the result's target a ring.
 *                 Each tile names its cell and every guess on it as title and label, after
 *                 what it shows (the number, then the corner tag, O135, O140); every board is
 *                 one focus stop pointing at the selected tile (`aria-activedescendant`), a
 *                 read-only one at its reading cursor (./readCursor, O140), and a click or tap
 *                 reports the tile; nothing here sends anything (05 §3.1).
 * Depends on:     react, @smg/game-sdk (formatNumber), @smg/ui (PlayerMark, highlight),
 *                 @smg-game/seasonal-target (types, helpers), ./heat, ./readCursor,
 *                 ./tileHighlight, ./words
 * Used by:        ./TargetInput, ./Loupe, ./PlayerPanel, ./SpectatorPanel, ./ResultPanel
 * Spec:           docs/spec/02d-game-seasonal-target.md §6, §8, §9, §11
 */
import {
  inArea,
  sameCell,
  type Area,
  type Cell,
  type MapSize,
  type Quarter,
  type QuarterPair,
} from '@smg-game/seasonal-target';
import { formatNumber } from '@smg/game-sdk';
import { PlayerMark, useHighlight, type MarkView } from '@smg/ui';
import {
  useId,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type Ref,
} from 'react';

import { NO_TILE, stepOf, tileKey, tileLabel, type Tile } from './heat.js';
import { useGridKeys } from './readCursor.js';
import { playerFacts } from './tileHighlight.js';
import { ARROWS } from './words.js';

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

const range = (low: number, high: number): number[] =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i);

// What the tile says: the distance with the arrow, the distance, the found glyph, or "…".
function Face(p: { readonly tile: Tile; readonly numbers: boolean }) {
  const best = p.tile.best;
  if (best === null) {
    return p.tile.pending ? (
      <span className="st-face" aria-hidden="true">
        …
      </span>
    ) : null;
  }
  if (best.kind === 'correct') {
    return (
      <span className="st-face" aria-hidden="true">
        ◎
      </span>
    );
  }
  const shown = shownNumber(p.tile, p.numbers);
  if (shown === null) return null;
  return (
    <span className="st-face" aria-hidden="true">
      {shown}
      {best.kind === 'direction' ? <span className="st-dir">{ARROWS[best.direction]}</span> : null}
    </span>
  );
}

// The number a tile shows, or null: the distance of its best answer when the tiles are large
// enough for numbers; the tile's name starts with it (WCAG 2.5.3, owner decision O135).
function shownNumber(tile: Tile, numbers: boolean): string | null {
  const best = tile.best;
  if (best === null || !numbers || best.kind === 'correct' || best.kind === 'closeness')
    return null;
  return formatNumber(best.distance);
}

interface TileProps {
  readonly c: Cell;
  readonly id: string;
  readonly p: TileGridProps;
  readonly fallen: ReadonlySet<string>;
  // The highlighted player, or null.
  readonly hl: string | null;
}

const covers = (a: Area | null | undefined, c: Cell): boolean => a != null && inArea(a, c);
const isAt = (at: Cell | null | undefined, c: Cell): boolean => at != null && sameCell(at, c);

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

// The quarter's tile nearest the grid's corner that is still inside the target area: its
// "Hint" tag hangs there, inward from the edges, so a halving that dims the corner moves the
// tag instead of hiding it (T144); none when no tile of the quarter is left in the area.
export function tagTileOf(q: Quarter, area: Area | null): Cell | null {
  const a = area ?? q;
  const left = Math.max(q.left, a.left);
  const right = Math.min(q.right, a.right);
  const top = Math.max(q.top, a.top);
  const bottom = Math.min(q.bottom, a.bottom);
  if (left > right || top > bottom) return null;
  const corner = { x: q.left === 1 ? q.left : q.right, y: q.top === 1 ? q.top : q.bottom };
  return { x: clamp(corner.x, left, right), y: clamp(corner.y, top, bottom) };
}

// What one tile is: its guesses, fallen, outside the area, the target, and its words.
function factsOf({ c, p, fallen, hl }: TileProps) {
  const tile = p.tiles.get(tileKey(c));
  const isFallen = fallen.has(tileKey(c));
  const out = p.area !== null && !inArea(p.area, c);
  const target = isAt(p.target, c);
  const notes = [
    target && 'the target',
    isFallen && 'fallen',
    out && 'outside the target area',
  ].filter((n): n is string => n !== false);
  const t = tile ?? NO_TILE;
  const facts = playerFacts(t, tile !== undefined, p, hl);
  // The tag gives way to a fill, a hatch or a ring; the other tiles keep the tint.
  const free = tile === undefined && !isFallen && !target;
  const tag = free ? p.quarters?.find((q) => isAt(tagTileOf(q, p.area), c)) : undefined;
  return {
    t,
    ...facts,
    isFallen,
    out,
    target,
    tag,
    tinted: p.quarters?.some((q) => covers(q, c)) === true,
    label: nameOf(t, p, facts.mark, tileLabel(c, t, notes)),
  };
}

// A tile's name: what it shows first, the number then the corner tag, then its position and
// its guesses ("9, b1, column 4, row 4: …", WCAG 2.5.3, O135, O140).
function nameOf(t: Tile, p: TileGridProps, mark: MarkView | undefined, label: string): string {
  const shown = [shownNumber(t, p.numbers), mark?.tag].filter((s) => s != null);
  return [...shown, label].join(', ');
}

function TileCell(props: TileProps): ReactElement {
  const { c, id, p } = props;
  const { t, mark, lit: hl, isFallen, out, target, tag, tinted, label } = factsOf(props);
  return (
    <div
      id={id}
      role="gridcell"
      className="st-tile"
      title={label}
      aria-label={label}
      aria-selected={p.selected == null ? undefined : sameCell(p.selected, c)}
      data-testid={p.variant === 'loupe' ? 'loupe-tile' : 'tile'}
      data-x={c.x}
      data-y={c.y}
      data-own={t.own}
      data-fallen={isFallen}
      data-step={t.best === null ? undefined : String(stepOf(t.best))}
      data-selected={isAt(p.selected, c)}
      data-pending={t.best === null && t.pending}
      data-out={out}
      data-quarter={tinted}
      data-marked={mark !== undefined}
      data-hl={hl}
      data-who={t.who.length === 0 ? undefined : t.who.join(' ')}
    >
      <Face tile={t} numbers={p.numbers} />
      {tag === undefined ? null : (
        <span
          className="st-hint-tag"
          aria-hidden="true"
          data-corner={tag.name}
          data-testid="hint-tag"
        >
          Hint
        </span>
      )}
      {mark === undefined ? null : (
        <span className="st-tag">
          <PlayerMark mark={mark} />
        </span>
      )}
      {target ? <span className="st-target" aria-hidden="true" data-testid="target-tile" /> : null}
    </div>
  );
}

// The tile under a click or tap, from its data attributes.
function cellAt(e: MouseEvent<HTMLDivElement>): Cell | null {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-x]');
  if (el === null) return null;
  return { x: Number(el.dataset['x']), y: Number(el.dataset['y']) };
}

export function TileGrid(props: TileGridProps): ReactElement {
  const uid = useId();
  const shown = props.shown ?? {
    left: 1,
    right: props.map.width,
    top: 1,
    bottom: props.map.height,
  };
  // A read-only board's reading cursor (./readCursor); the running grid's keys pass through.
  const { p, handlers } = useGridKeys(props, shown);
  const fallen = new Set(p.fallen.map(tileKey));
  const idOf = (c: Cell): string => `${uid}-${String(c.x)}-${String(c.y)}`;
  const cols = shown.right - shown.left + 1;
  const style = { '--st-cols': String(cols), '--st-rows': String(shown.bottom - shown.top + 1) };
  const interactive = p.onKeyDown !== undefined;
  const hl = useHighlight();
  return (
    <div
      ref={p.gridRef}
      className={`st-grid st-grid--${p.variant}`}
      style={style as CSSProperties}
      role="grid"
      aria-label={p.label}
      aria-readonly={p.onTile === undefined ? true : undefined}
      aria-activedescendant={interactive && p.selected != null ? idOf(p.selected) : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={p.onKeyDown}
      {...handlers}
      onClick={(e) => {
        const c = cellAt(e);
        if (c !== null) p.onTile?.(c);
      }}
      data-testid={p.variant === 'loupe' ? undefined : 'tile-grid'}
      // Tiles too small for numbers get a thinner own frame (./tiles.css).
      data-numbers={p.numbers}
    >
      {range(shown.top, shown.bottom).map((y) => (
        <div key={y} role="row" className="st-gridrow">
          {range(shown.left, shown.right).map((x) => (
            <TileCell key={x} c={{ x, y }} id={idOf({ x, y })} p={p} fallen={fallen} hl={hl} />
          ))}
        </div>
      ))}
    </div>
  );
}
