/**
 * @file   packages/ui/src/scene/ringMath.ts
 * @module ui/scene
 * @brief  The seats around a table: their order, how many fit, and where each one sits.
 *
 * Responsibility: the shared table scene (DECISIONS O203). A game gives its players as seats (a name,
 *                 the colour of what the view shows for them, whether it is the viewer); this turns
 *                 them into places on a racetrack-shaped rim: the viewer first, at the bottom middle,
 *                 the others in the order they were first seen (`seatOrder`: nobody changes place when
 *                 someone joins or leaves), every player up to 30 at every window (O211 H3), from the
 *                 31st on the rest counted as "+N more" (a chip at the top middle with a free place
 *                 either side), every shown seat spread evenly so the rest glide together when the
 *                 number changes; the figures narrow as far as their number needs (`figureScale`);
 *                 where the leaning names would touch (`placesOf`: the rim over the least distance of
 *                 two neighbours' names) fewer players sit and the chip counts the rest.
 *                 Pure: no clock, no DOM, no game knowledge.
 * Depends on:     (none)
 * Used by:        ./SeatRing, ../index (the `SeatSpec` type), games/mind-games/web/seats and
 *                 ./ringMath.test (which also tests `cheerFit` of ./CheerRow, a fit of its own)
 * Spec:           docs/spec/04-software-architecture.md §4; docs/spec/02e-game-mind-games.md §11
 */
export interface SeatSpec {
  readonly key: string;
  readonly name: string;
  // A CSS colour for what the view shows for this player; null before it shows anything.
  readonly color: string | null;
  readonly own: boolean;
  // The player's figure code as the server sends it (kit K153, O212 K2); absent: the random figure of
  // the key.
  readonly figure?: string | undefined;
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

// The most players that get a figure, at every window (O204, O211 H3); from the next one on the rest
// is "+N more".
const MAX_SEATS = 30;
// The places "+N more" takes on the rim: its own and a free one either side, so the chip, wider than a
// figure, covers no figure, crown or name (O207).
const CHIP_PLACES = 3;

// The table is a racetrack: two straight sides joined by half circles, its box `width` × `height`
// (a box not wider than it is high is a circle). Its rim's length, for the figures' size.
export function rimLength(width: number, height: number): number {
  const flat = Math.max(0, width - height);
  return 2 * flat + Math.PI * Math.min(width, height);
}

// The share of a full-size figure (`figPx` wide) that `places` seats on a rim `rim` px long leave room
// for, each with the air beside it (`airPx`, the scene's `--smg-seat-air`, measured): 1 where they all
// fit at full size, less as the seats grow in number. Every length is the picture's, so the share is
// the same at every scale; 1 before the figure is measured.
export function figureScale(rim: number, places: number, figPx: number, airPx: number): number {
  if (figPx <= 0) return 1;
  const share = rim / Math.max(1, places) - airPx;
  return Math.max(0, Math.min(1, share / figPx));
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

// How many places the rim holds where the seats' leaning names must not touch: a rim `rim` px long
// with `line` px (`Size.line`) the least distance between two neighbours; unlimited before the
// distance is measured.
export function placesOf(rim: number, line: number): number {
  return line <= 0 ? Number.POSITIVE_INFINITY : Math.max(1, Math.floor(rim / line));
}

// The seats on the rim: the viewer's first, the rest in `ordered` order, up to MAX_SEATS of them and
// up to `capacity` places (`placesOf`; the chip takes CHIP_PLACES of them), then "+N more" for the
// rest: where the names do not fit at their size, fewer players sit and the chip takes the rest.
// `unnamed` counts players the table knows of but has no seat spec for (a roster the game gives only
// in part); they are only ever "+N more".
export function ringOf(
  ordered: readonly SeatSpec[],
  unnamed = 0,
  capacity = Number.POSITIVE_INFINITY,
): Ring {
  const own = ordered.filter((s) => s.own);
  const others = ordered.filter((s) => !s.own);
  const all = [...own, ...others];
  const folds = all.length + unnamed > Math.min(MAX_SEATS, capacity);
  // Up to MAX_SEATS everyone sits; past that, as many as the rim holds beside the chip do and the chip
  // counts the rest.
  const sitting = Math.min(MAX_SEATS, capacity - CHIP_PLACES);
  const slots = Math.max(own.length, folds ? sitting : all.length);
  const shown = all.slice(0, Math.max(0, slots));
  const more = all.length + unnamed - shown.length;
  const gap = more > 0 ? CHIP_PLACES : 0;
  const places = Math.max(1, shown.length + gap);
  // The chip sits at the top middle (half the rim from the viewer at the front), with a free place
  // either side of it; the seats take the other places in order.
  const mid = Math.round(places / 2);
  const placeOfSeat = (i: number): number => (gap > 0 && i >= mid - 1 ? i + gap : i);
  const seats = shown.map((s, i) => ({ ...s, angle: (360 * placeOfSeat(i)) / places }));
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
