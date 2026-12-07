/**
 * @file   packages/ui/src/scene/ringMath.ts
 * @module ui/scene
 * @brief  The seats around a table: their order, how many fit, and where each one sits.
 *
 * Responsibility: the shared table scene (DECISIONS O203). A game gives its players as seats (a name,
 *                 the colour of what the view shows for them, whether it is the viewer); this turns
 *                 them into places on a racetrack-shaped rim: the viewer first, at the bottom middle,
 *                 the others in the order they were first seen (`seatOrder`: nobody changes place when
 *                 someone joins or leaves), as many as the rim's length holds (`capacityOf`), the rest
 *                 counted as "+N more" (a chip at the top middle with a free place either side),
 *                 every shown seat spread evenly so the rest glide together when the number changes. Pure: no clock, no DOM, no game knowledge.
 * Depends on:     (none)
 * Used by:        ./SeatRing, ./CheerRow (the fit is its own), games/mind-games/web/seats
 * Spec:           docs/spec/04-software-architecture.md §4; docs/spec/02e-game-mind-games.md §11
 */
export interface SeatSpec {
  readonly key: string;
  readonly name: string;
  // A CSS colour for what the view shows for this player; null before it shows anything.
  readonly color: string | null;
  readonly own: boolean;
}

export interface PlacedSeat extends SeatSpec {
  // The share of the rim from the bottom middle, in degrees clockwise (to the left first), 0 to 360.
  readonly angle: number;
}

export interface Ring {
  readonly seats: readonly PlacedSeat[];
  // The places the rim is shared into: the seats and, where there is one, the chip's (with its air).
  readonly places: number;
  // The players without a seat on the rim: "+N more".
  readonly more: number;
  // The angle of the "+N more" place (the rim's last), or null where there is none.
  readonly moreAngle: number | null;
}

// A seat's footprint along the rim, in pixels, before the ring has measured a figure: a figure with air.
const SEAT_PX = 64;
// The most players that get a figure; from the next one on the rest is "+N more" (O204).
export const MAX_SEATS = 30;
// A figure never gets narrower than this many em of the root font. Beside it the seat keeps the air the
// scene gives (`--smg-seat-air`, measured: the slanted names of neighbours run side by side in it, or a
// name stands in it beside its figure, O207); this much before it is measured.
const FLOOR_EM = 1.6;
const AIR_EM = 0.5;
// The places "+N more" takes on the rim: its own and a free one either side, so the chip, wider than a
// figure, covers no figure, crown or name (O207).
const CHIP_PLACES = 3;

// The measured room of a seat: the root font size and the air beside a figure, in px (0 before they
// are measured).
export interface SeatRoom {
  readonly root: number;
  readonly air: number;
}

const airOf = (room: SeatRoom): number => (room.air > 0 ? room.air : AIR_EM * room.root);

// The table is a racetrack: two straight sides joined by half circles, its box `width` × `height`
// (a box not wider than it is high is a circle). Its rim's length, for the capacity.
export function rimLength(width: number, height: number): number {
  const flat = Math.max(0, width - height);
  return 2 * flat + Math.PI * Math.min(width, height);
}

// How many seats the rim holds at the narrowest figure: one footprint (figure and air) each, at least
// one; the default footprint before the room is measured.
export const capacityOf = (
  width: number,
  height: number,
  room: SeatRoom = { root: 0, air: 0 },
): number =>
  Math.max(
    1,
    Math.floor(
      rimLength(width, height) / (room.root > 0 ? FLOOR_EM * room.root + airOf(room) : SEAT_PX),
    ),
  );

// The share of a full-size figure (`figPx` wide) that `places` seats on a rim `rim` px long leave room for: 1 where
// they all fit at full size, less as the seats grow in number, never under the narrowest figure.
export function figureScale(rim: number, places: number, figPx: number, room: SeatRoom): number {
  if (figPx <= 0 || room.root <= 0) return 1;
  const share = rim / Math.max(1, places) - airOf(room);
  return Math.min(1, Math.max((FLOOR_EM * room.root) / figPx, share / figPx));
}

// The keys in a stable order: those of `previous` that are still present keep their place, the
// newcomers follow in the order `keys` gives them. A player who joins therefore never moves anyone
// past another, and one who leaves only closes the gap.
export function seatOrder(previous: readonly string[], keys: readonly string[]): string[] {
  const present = new Set(keys);
  const kept = previous.filter((k) => present.has(k));
  const known = new Set(kept);
  return [...kept, ...keys.filter((k) => !known.has(k))];
}

// The seats on the rim: the viewer's first, the rest in `ordered` order, `capacity` places (the last
// one "+N more" when there are more players than that). `unnamed` counts players the table knows of
// but has no seat spec for (a roster the game gives only in part); they are only ever "+N more".
export function ringOf(ordered: readonly SeatSpec[], capacity: number, unnamed = 0): Ring {
  const own = ordered.filter((s) => s.own);
  const others = ordered.filter((s) => !s.own);
  const all = [...own, ...others];
  const folds = all.length + unnamed > Math.min(MAX_SEATS, capacity);
  // Up to MAX_SEATS everyone sits; past that, MAX_SEATS do (fewer where the rim holds fewer: the
  // chip's places are left for it) and the chip counts the rest.
  const slots = Math.max(
    own.length,
    folds ? Math.min(MAX_SEATS, capacity - CHIP_PLACES) : all.length,
  );
  const shown = all.slice(0, Math.max(0, slots));
  const gap = folds ? CHIP_PLACES : 0;
  const places = Math.max(1, shown.length + gap);
  // The chip sits at the top middle (half the rim from the viewer at the front), with a free place
  // either side of it; the seats take the other places in order.
  const mid = Math.round(places / 2);
  const placeOfSeat = (i: number): number => (gap > 0 && i >= mid - 1 ? i + gap : i);
  const seats = shown.map((s, i) => ({ ...s, angle: (360 * placeOfSeat(i)) / places }));
  const more = all.length + unnamed - shown.length;
  return { seats, places, more, moreAngle: more > 0 ? (360 * mid) / places : null };
}

// A point on the racetrack's rim, in px of the box, `s` px along it from the bottom middle toward
// the left: half the bottom side, the left half circle, the top side, the right half circle and the
// other half of the bottom side.
function pointAt(s: number, width: number, height: number): { x: number; y: number } {
  const r = Math.min(width, height) / 2;
  const flat = Math.max(0, width - 2 * r);
  const arc = Math.PI * r;
  if (s <= flat / 2) return { x: width / 2 - s, y: height };
  if (s <= flat / 2 + arc) {
    const phi = (s - flat / 2) / r;
    return { x: r - r * Math.sin(phi), y: r + r * Math.cos(phi) };
  }
  if (s <= flat * 1.5 + arc) return { x: r + (s - flat / 2 - arc), y: 0 };
  if (s <= flat * 1.5 + 2 * arc) {
    const psi = (s - flat * 1.5 - arc) / r;
    return { x: width - r + r * Math.sin(psi), y: r - r * Math.cos(psi) };
  }
  return { x: width - r - (s - flat * 1.5 - 2 * arc), y: height };
}

// A seat's place as percentages of the table's box (x and y of its middle) on the rim; a box not
// yet measured is taken as a 5:2 oval.
export function placeOf(
  angle: number,
  width = 500,
  height = 200,
): { readonly x: number; readonly y: number } {
  const s = (Math.min(360, Math.max(0, angle)) / 360) * rimLength(width, height);
  const p = pointAt(s, width, height);
  return { x: (100 * p.x) / width, y: (100 * p.y) / height };
}
