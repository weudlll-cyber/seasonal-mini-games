/**
 * @file   packages/ui/src/scene/SeatRing.tsx
 * @module ui/scene
 * @brief  The players seated around a table: figures on the rim with slanted names, "+N more".
 *
 * Responsibility: the shared table scene (DECISIONS O203). Fills its parent (the table's box, which it
 *                 measures) with one figure per seat (./Figure) at its place on the rim (./seatRing:
 *                 the viewer first at the front, the others in the order first seen, as many as the rim
 *                 holds, the rest one "+N more" button), the name slanted above the figure (below it
 *                 along the table's lower side, leaning outward on both halves, so no name crosses the
 *                 table). Seats glide: when a player joins the others slide apart to make room and the
 *                 newcomer fades in; when one leaves it fades where it sat and the rest close the gap
 *                 (400-700 ms, CSS transitions of the place; instant under reduced motion). Where the
 *                 caller says `flat` (a phone) the seats are a wrapping row of small figures with their
 *                 names beneath, none cut. A figure's holder carries `data-seat` (the key), the point a
 *                 game's flights start from. The seats are decoration for a screen reader (a game's own
 *                 list says the same in words); "+N more" is a button.
 * Depends on:     react, ./Figure, ./ringMath, ./useBox, ./scene.css
 * Used by:        ./SceneTable, games/mind-games/web/Table
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { Figure } from './Figure.js';
import {
  capacityOf,
  placeOf,
  ringOf,
  seatOrder,
  type PlacedSeat,
  type SeatSpec,
} from './ringMath.js';
import { useBox, type Size } from './useBox.js';

export interface SeatRingProps {
  readonly seats: readonly SeatSpec[];
  // Players the game knows of but gives no seat for; they only count in "+N more".
  readonly unnamed?: number;
  readonly onMore?: () => void;
  // A phone: a wrapping row of small figures, all of them, instead of places on a rim.
  readonly flat?: boolean;
}

// How long a leaver stays in the picture, fading (a little over the glide's longest).
const LEAVE_MS = 600;
// The seats in their stable order (see `seatOrder`), kept as state so a join or a leave never reorders.
function useStableSeats(seats: readonly SeatSpec[]): SeatSpec[] {
  const [order, setOrder] = useState<string[]>([]);
  const keys = seats.map((s) => s.key);
  const next = seatOrder(order, keys);
  if (next.join('\n') !== order.join('\n')) setOrder(next);
  const byKey = new Map(seats.map((s) => [s.key, s]));
  return next.flatMap((k) => byKey.get(k) ?? []);
}

// Seats that have just left, kept for a moment at their last place so they can fade out.
function useLeavers(shown: readonly PlacedSeat[]): readonly PlacedSeat[] {
  const last = useRef<readonly PlacedSeat[]>([]);
  const [ghosts, setGhosts] = useState<readonly PlacedSeat[]>([]);
  useEffect(() => {
    const now = new Set(shown.map((s) => s.key));
    const gone = last.current.filter((s) => !now.has(s.key));
    last.current = shown;
    if (gone.length === 0) return;
    setGhosts((g) => [...g.filter((x) => !now.has(x.key)), ...gone]);
    const t = setTimeout(() => {
      setGhosts((g) => g.filter((x) => !gone.some((y) => y.key === x.key)));
    }, LEAVE_MS);
    return () => {
      clearTimeout(t);
    };
  }, [shown]);
  return ghosts.filter((g) => !shown.some((s) => s.key === g.key));
}

type Phase = 'in' | 'enter' | 'leave';

function Seat(p: {
  readonly seat: PlacedSeat;
  readonly size: Size;
  readonly phase: Phase;
}): ReactElement {
  const at = placeOf(p.seat.angle, p.size.width, p.size.height);
  // Names lean outward: left half to the left, right half to the right; above the figure on the
  // table's upper half, below it on the lower.
  const style: CSSProperties = { left: `${String(at.x)}%`, top: `${String(at.y)}%` };
  return (
    <span
      className="smg-seat"
      data-phase={p.phase}
      data-own={p.seat.own}
      data-v={at.y > 60 ? 'bottom' : 'top'}
      data-h={at.x < 49.5 ? 'left' : 'right'}
      style={style}
    >
      <span className="smg-seat-fig" data-seat={p.seat.key}>
        <Figure color={p.seat.color} own={p.seat.own} />
      </span>
      <span className="smg-seat-name">{p.seat.name}</span>
    </span>
  );
}

// A seat that has just joined fades in at its place (the others glide aside for it); the first
// render of the ring has none (everyone sits from the start).
function useEntering(shown: readonly PlacedSeat[]): ReadonlySet<string> {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const known = seen.current;
    seen.current = new Set(shown.map((s) => s.key));
    if (known === null) return;
    const added = shown.filter((s) => !known.has(s.key)).map((s) => s.key);
    if (added.length === 0) return;
    setFresh(new Set(added));
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setFresh(new Set());
      });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [shown]);
  return fresh;
}

// The placed seats as a state that only changes when something shows (a key, a place, a colour, a
// name), so the effects of the glides below do not run on every render.
function useShown(next: readonly PlacedSeat[]): readonly PlacedSeat[] {
  const [shown, setShown] = useState<readonly PlacedSeat[]>([]);
  const same =
    shown.length === next.length &&
    shown.every((s, i) => {
      const n = next[i];
      return (
        s.key === n?.key &&
        s.angle === n.angle &&
        s.color === n.color &&
        s.name === n.name &&
        s.own === n.own
      );
    });
  if (!same) setShown(next);
  return shown;
}

// Glides start after the first measure, so the seats do not slide in from the unmeasured box.
function useSettled(): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSettled(true);
      });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  return settled;
}

// A phone's seat: the figure with its name beneath, in the flow of a wrapping row.
function FlatSeat(p: { readonly seat: PlacedSeat }): ReactElement {
  return (
    <span className="smg-seat smg-seat--flat" data-own={p.seat.own}>
      <span className="smg-seat-fig" data-seat={p.seat.key}>
        <Figure color={p.seat.color} own={p.seat.own} />
      </span>
      <span className="smg-seat-name">{p.seat.name}</span>
    </span>
  );
}

export function SeatRing(p: SeatRingProps): ReactElement {
  const { ref, size } = useBox();
  const capacity = capacityOf(size.width, size.height);
  const ordered = useStableSeats(p.seats);
  const ring = ringOf(ordered, p.flat === true ? 10_000 : capacity, p.unnamed ?? 0);
  const shown = useShown(ring.seats);
  const settled = useSettled();
  const leaving = useLeavers(shown);
  const fresh = useEntering(shown);
  if (p.flat === true) {
    return (
      <div className="smg-row" aria-hidden="true" ref={ref}>
        {shown.map((s) => (
          <FlatSeat key={s.key} seat={s} />
        ))}
      </div>
    );
  }
  const more = ring.moreAngle === null ? null : placeOf(ring.moreAngle, size.width, size.height);
  return (
    <div ref={ref} className="smg-ring" data-settled={settled}>
      <div className="smg-seats" aria-hidden="true">
        {shown.map((s) => (
          <Seat key={s.key} seat={s} size={size} phase={fresh.has(s.key) ? 'enter' : 'in'} />
        ))}
        {leaving.map((s) => (
          <Seat key={s.key} seat={s} size={size} phase="leave" />
        ))}
      </div>
      {more === null ? null : (
        <button
          type="button"
          className="smg-more"
          style={{ left: `${String(more.x)}%`, top: `${String(more.y)}%` }}
          onClick={p.onMore}
        >
          +{ring.more} more
        </button>
      )}
    </div>
  );
}
