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
 *                 counted as "+N more", every shown seat spread evenly so the rest glide together
 *                 when the number changes. Pure: no clock, no DOM, no game knowledge.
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
  // The players without a seat on the rim: "+N more".
  readonly more: number;
  // The angle of the "+N more" place (the rim's last), or null where there is none.
  readonly moreAngle: number | null;
}

// A seat's footprint along the rim, in pixels, before the ring has measured a figure: a figure with air.
const SEAT_PX = 64;
// The most players that get a figure; from the next one on the rest is "+N more" (O204).
export const MAX_SEATS = 30;
// A figure never gets narrower than this many em of the root font, and keeps this much air beside it
// (the slanted names of neighbours then run side by side without touching).
const FLOOR_EM = 1.6;
const AIR_EM = 0.8;

// The table is a racetrack: two straight sides joined by half circles, its box `width` × `height`
// (a box not wider than it is high is a circle). Its rim's length, for the capacity.
export function rimLength(width: number, height: number): number {
  const flat = Math.max(0, width - height);
  return 2 * flat + Math.PI * Math.min(width, height);
}

// How many seats the rim holds at the narrowest figure: one footprint each, at least one. `root`
// is the root font size in px (0 before it is measured: the default footprint).
export const capacityOf = (width: number, height: number, root = 0): number =>
  Math.max(
    1,
    Math.floor(rimLength(width, height) / (root > 0 ? (FLOOR_EM + AIR_EM) * root : SEAT_PX)),
  );

// The share of a full-size figure (`figPx` wide) that `places` seats on the rim leave room for: 1 where
// they all fit at full size, less as the seats grow in number, never under the narrowest figure.
export function figureScale(
  width: number,
  height: number,
  places: number,
  figPx: number,
  root: number,
): number {
  if (figPx <= 0 || root <= 0) return 1;
  const room = rimLength(width, height) / Math.max(1, places) - AIR_EM * root;
  return Math.min(1, Math.max((FLOOR_EM * root) / figPx, room / figPx));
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
  // Up to MAX_SEATS everyone sits; past that, MAX_SEATS do (fewer where the rim holds fewer: one place
  // is left for the chip) and the chip counts the rest.
  const slots = Math.max(
    own.length,
    folds ? (capacity > MAX_SEATS ? MAX_SEATS : capacity - 1) : all.length,
  );
  const shown = all.slice(0, Math.max(0, slots));
  const places = shown.length + (folds ? 1 : 0);
  const seats = shown.map((s, i) => ({ ...s, angle: (360 * i) / Math.max(1, places) }));
  const more = all.length + unnamed - shown.length;
  return {
    seats,
    more,
    moreAngle: more > 0 ? (360 * shown.length) / Math.max(1, places) : null,
  };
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
