/**
 * @file   games/seasonal-target/web/BoardFx.tsx
 * @module games/seasonal-target/web
 * @brief  The board's reactions in the target room: the viewer's dart, the others' pops.
 *
 * Responsibility: 02d §11.1 (O208). A layer over the grid, the grid's size, that carries no
 *                 meaning and takes no pointer: the viewer's own newest guess flies to its tile
 *                 as a dart, and a tile another player just guessed pops briefly. Only a guess
 *                 new since the last render reacts (`useFresh`: the first render, a reload,
 *                 shows none), each for `FX_MS`. Under `prefers-reduced-motion` (./measure
 *                 `useMotion`) nothing is drawn at all, and the motion itself is CSS under
 *                 `prefers-reduced-motion: no-preference` (./boardFx.css): a still frame.
 * Depends on:     react, @smg-game/seasonal-target (types), ./measure, ./boardFx.css
 * Used by:        ./Room
 * Spec:           docs/spec/02d-game-seasonal-target.md §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { Cell, MapSize } from '@smg-game/seasonal-target';
import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { useMotion } from './measure.js';
import './boardFx.css';

// How long a dart or a pop stays drawn: a little past its animation (./boardFx.css).
export const FX_MS = 900;

const NONE: ReadonlySet<number> = new Set();

// The receive numbers new since the last render, for `ms`; none on the first render.
export function useFresh(seqs: readonly number[], ms = FX_MS): ReadonlySet<number> {
  const seen = useRef<ReadonlySet<number> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<number>>(NONE);
  // One string for the effect's dependency.
  const all = seqs.join(',');
  useEffect(() => {
    const now = new Set(all === '' ? [] : all.split(',').map(Number));
    const before = seen.current;
    seen.current = now;
    if (before === null) return;
    const added = [...now].filter((s) => !before.has(s));
    if (added.length > 0) setFresh(new Set(added));
  }, [all]);
  // Gone after the reaction's time.
  useEffect(() => {
    if (fresh.size === 0) return undefined;
    const timer = setTimeout(() => {
      setFresh(NONE);
    }, ms);
    return () => {
      clearTimeout(timer);
    };
  }, [fresh, ms]);
  return fresh;
}

// A guess on the board: its receive number and its tile.
export interface FxGuess {
  readonly receiveSeq: number;
  readonly value: Cell | null;
}

// One reaction on its tile, placed by the tile's column and row on the layer.
function Mark(p: { readonly kind: 'dart' | 'pop'; readonly at: Cell }): ReactElement {
  const style = { '--st-x': String(p.at.x - 1), '--st-y': String(p.at.y - 1) } as CSSProperties;
  return <span className={`st-${p.kind}`} style={style} data-testid={`st-${p.kind}`} />;
}

const placed = (g: FxGuess): g is FxGuess & { readonly value: Cell } => g.value !== null;

export function BoardFx(p: {
  readonly map: MapSize;
  // The viewer's own guesses (none for a spectator) and the others' the view carries.
  readonly own: readonly FxGuess[];
  readonly others: readonly FxGuess[];
}): ReactElement | null {
  const motion = useMotion();
  const darts = useFresh(p.own.map((g) => g.receiveSeq));
  const pops = useFresh(p.others.map((g) => g.receiveSeq));
  if (!motion) return null;
  const style = { '--st-cols': String(p.map.width), '--st-rows': String(p.map.height) };
  return (
    <div className="st-fx" style={style as CSSProperties} aria-hidden="true">
      {p.own
        .filter((g) => darts.has(g.receiveSeq))
        .filter(placed)
        .map((g) => (
          <Mark key={`d${String(g.receiveSeq)}`} kind="dart" at={g.value} />
        ))}
      {p.others
        .filter((g) => pops.has(g.receiveSeq))
        .filter(placed)
        .map((g) => (
          <Mark key={`p${String(g.receiveSeq)}`} kind="pop" at={g.value} />
        ))}
    </div>
  );
}
