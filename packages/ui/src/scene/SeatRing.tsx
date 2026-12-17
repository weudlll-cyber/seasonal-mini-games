/**
 * @file   packages/ui/src/scene/SeatRing.tsx
 * @module ui/scene
 * @brief  The players seated behind a table's rail: figures with slanted names, "+N more".
 *
 * Responsibility: the shared table scene (DECISIONS O203, O204). Fills the table's box grown by the
 *                 distance to a figure's middle (./seats.css; that box is the kit's drawing box,
 *                 `useDrawingBox`, v0.66.0, and the three probes are read on each new one) with one
 *                 figure per seat (./Figure: the kit's player figure, O212 K2) at its place on a racetrack just outside the rail
 *                 (./ringMath: the viewer first at the front, the others in the order first seen,
 *                 every player up to 30, from the 31st on one "+N more" button), so no
 *                 figure sits on the rail or the felt; the name is slanted above the figure (below it
 *                 along the table's lower side, leaning outward on both halves, so no name crosses the
 *                 table). A name stands on one line and ends in an ellipsis past its box, its title the whole
 *                 name (the seats are decoration, the game's standings say the names whole). Seats glide: when a player joins the others slide apart to make room and the
 *                 newcomer fades in; when one leaves it fades where it sat and the rest close the gap
 *                 (400-700 ms, CSS transitions of the place; instant under reduced motion). A figure's
 *                 holder carries `data-seat` (the key), the point a game's flights start from. The
 *                 seats are decoration for a screen reader (a game's own list says the same in words);
 *                 "+N more" is a button.
 * Depends on:     react, @seasonal/kit/react (useDrawingBox), ./Figure, ./ringMath, ./seats.css,
 *                 ../movingMark
 * Used by:        ./SceneTable, games/mind-games/web/Table
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useDrawingBox } from '@seasonal/kit/react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';

import { Figure } from './Figure.js';
import {
  figureScale,
  placeOf,
  placesOf,
  ringOf,
  rimLength,
  seatOrder,
  type PlacedSeat,
  type SeatSpec,
} from './ringMath.js';
import { movingOnTransition } from '../movingMark.js';
import './seats.css';

export interface SeatRingProps {
  readonly seats: readonly SeatSpec[];
  // Players the game knows of but gives no seat for; they only count in "+N more".
  readonly unnamed?: number;
  readonly onMore?: () => void;
}

interface Size {
  readonly width: number;
  readonly height: number;
  // A full-size figure's width in px (the ring's `.smg-probe`) and the air beside a seated figure
  // (`.smg-probe-air`); 0 before they are measured.
  readonly figPx: number;
  readonly air: number;
  // The least distance between two seats on a straight side where their names do not touch
  // (`.smg-probe-line`), in px; 0 before it is measured.
  readonly line: number;
}

// Before the first measure (a test's layout has no size): a 5:2 box.
const UNMEASURED: Size = { width: 500, height: 200, figPx: 0, air: 0, line: 0 };

// The ring's box, the kit's, and the probes in it: all in the scene's own sizes, so in a scaled picture
// they scale together (O211).
function useRingSize() {
  const { ref, box } = useDrawingBox();
  const fig = useRef<HTMLSpanElement>(null);
  const air = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(UNMEASURED);
  useLayoutEffect(() => {
    if (box === null || box.height <= 0) return;
    setSize({
      width: box.width,
      height: box.height,
      figPx: fig.current?.offsetWidth ?? 0,
      air: air.current?.offsetWidth ?? 0,
      line: line.current?.offsetWidth ?? 0,
    });
  }, [box]);
  return { ref, size, probes: { fig, air, line } };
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

// Whether a place (percentages of the box) lies on one of the racetrack's round ends, in their
// middle part (within 0.7 of the radius from the middle height): there the seats stack upward.
function onEnd(at: { readonly x: number; readonly y: number }, size: Size): boolean {
  const r = Math.min(size.width, size.height) / 2;
  const x = (at.x / 100) * size.width;
  const y = (at.y / 100) * size.height;
  return (x < r || x > size.width - r) && Math.abs(y - size.height / 2) < 0.7 * r;
}

function Seat(p: {
  readonly seat: PlacedSeat;
  readonly size: Size;
  readonly phase: Phase;
}): ReactElement {
  const at = placeOf(p.seat.angle, p.size.width, p.size.height);
  // Names lean outward: left half to the left, right half to the right; above the figure on the
  // table's upper half, below it on the lower. On the table's round ends, where the neighbours sit
  // above one another, a name stands level beside its figure (./seats.css, O207).
  const style: CSSProperties = { left: `${String(at.x)}%`, top: `${String(at.y)}%` };
  return (
    <span
      className="smg-seat"
      data-phase={p.phase}
      data-sk-motion={p.phase === 'leave' ? '' : undefined}
      data-own={p.seat.own}
      data-v={at.y > 60 ? 'bottom' : 'top'}
      data-h={at.x < 49.5 ? 'left' : 'right'}
      data-end={onEnd(at, p.size)}
      style={style}
    >
      <span className="smg-seat-fig" data-seat={p.seat.key} {...movingOnTransition}>
        <Figure code={p.seat.figure} seed={p.seat.key} color={p.seat.color} own={p.seat.own} />
      </span>
      <span className="smg-seat-name" title={p.seat.name}>
        {p.seat.name}
      </span>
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
// name, a figure), so the effects of the glides below do not run on every render.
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
        s.own === n.own &&
        s.figure === n.figure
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

export function SeatRing(p: SeatRingProps): ReactElement {
  const { ref, size, probes } = useRingSize();
  const ordered = useStableSeats(p.seats);
  const rim = rimLength(size.width, size.height);
  const ring = ringOf(ordered, p.unnamed ?? 0, placesOf(rim, size.line));
  const shown = useShown(ring.seats);
  // Figures shrink as the seats grow in number so they all fit the rim without touching.
  const k = figureScale(rim, ring.places, size.figPx, size.air);
  const settled = useSettled();
  const leaving = useLeavers(shown);
  const fresh = useEntering(shown);
  const more = ring.moreAngle === null ? null : placeOf(ring.moreAngle, size.width, size.height);
  return (
    <div
      ref={ref}
      className="smg-ring"
      data-settled={settled}
      style={{ '--smg-seat-k': k } as CSSProperties}
    >
      {/* As wide as a figure and as the air beside it: what the ring measures to size the figures. */}
      <span ref={probes.fig} className="smg-probe" aria-hidden="true" />
      <span ref={probes.air} className="smg-probe-air" aria-hidden="true" />
      <span ref={probes.line} className="smg-probe-line" aria-hidden="true" />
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
