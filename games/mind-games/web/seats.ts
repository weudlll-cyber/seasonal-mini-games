/**
 * @file   games/mind-games/web/seats.ts
 * @module games/mind-games/web
 * @brief  The name chips around the table's rim: which players, in which colour, where.
 *
 * Responsibility: 02e §11. One seat per player of the round from its start: the round's roster (the
 *                 names) seated in the delayed view's order (entry order, then the rest), each with
 *                 the choice the feed shows for them (none until their first shows, a hidden switch
 *                 left out, ../src/views) and the viewer's own live choice, the chips that fit around
 *                 the rim at the current size: the
 *                 viewer's first and solid, then the others in entry order, as many as the rim's
 *                 length holds without overlap, and the rest counted as "+N more". Each chip has
 *                 the colour of its choice (the dot; none for a player the feed has not shown). A
 *                 chip's place is an angle on the ellipse, the viewer's at the bottom middle and the
 *                 others spread evenly from it, so the chips never overlap along the rim. Pure: no
 *                 clock, no DOM; the client counts nothing the view does not carry.
 * Depends on:     @smg-game/mind-games (views, Choice)
 * Used by:        ./Table
 * Spec:           docs/spec/02e-game-mind-games.md §6.1, §11
 */
import type { Choice, SpectatorView } from '@smg-game/mind-games';

export interface Chip {
  readonly key: string;
  readonly name: string;
  // The choice the feed shows for the player; null where it shows none yet.
  readonly choice: Choice | null;
  readonly own: boolean;
  // Where on the rim: degrees clockwise from the bottom middle, 0 to 360.
  readonly angle: number;
}

export interface Rim {
  readonly chips: readonly Chip[];
  // The players that have no chip: "+N more" opens the Players panel.
  readonly more: number;
}

// A chip's footprint along the rim, in pixels (its width at the most, a name cut to fit).
export const CHIP_PX = 132;

// The table is a racetrack oval: two straight sides joined by half circles, its box `width` ×
// `height` (a box not wider than it is high is a circle). Its rim's length, for the capacity.
export function rimLength(width: number, height: number): number {
  const flat = Math.max(0, width - height);
  return 2 * flat + Math.PI * Math.min(width, height);
}

// How many chips the rim holds: one footprint each, at least the viewer's.
export const capacityOf = (width: number, height: number): number =>
  Math.max(1, Math.floor(rimLength(width, height) / CHIP_PX));

// The viewer's chip first, then the others; the rest is the count behind "+N more". With room
// for `capacity` chips and more players than that, the last place is the "+N more" chip.
export function rimOf(p: {
  readonly view: SpectatorView;
  readonly viewerKey: string | null;
  // The viewer's own current choice, live (a viewer not yet seated shows it too).
  readonly own: Choice | null;
  readonly names: Readonly<Record<string, string>>;
  readonly capacity: number;
}): Rim {
  const { view, viewerKey, capacity } = p;
  const seated = new Map(view.seats.map((s) => [s.playerKey, s.choice]));
  // Everyone in the round, from its start: the players the feed shows first (entry order), then the
  // rest of the round's roster (the names), neutral until the feed shows their first choice.
  const everyone = [...new Set([...seated.keys(), ...Object.keys(p.names)])];
  const keys = everyone.filter((k) => k !== viewerKey);
  // The viewer is in it where their own choice, the feed or the roster says so.
  const viewerIn = viewerKey !== null && (p.own !== null || everyone.includes(viewerKey));
  const total = Math.max(view.entrants, keys.length + (viewerIn ? 1 : 0));
  // The viewer's chip is always there, also on the smallest rim.
  const slots = Math.max(viewerIn ? 1 : 0, total > capacity ? capacity - 1 : capacity);
  const shown = [...(viewerIn ? [viewerKey] : []), ...keys].slice(0, Math.max(0, slots));
  const chips = shown.map((key, i) => ({
    key,
    name: p.names[key] ?? key,
    choice: key === viewerKey ? p.own : (seated.get(key) ?? null),
    own: key === viewerKey,
    // The viewer sits at the bottom middle; the others spread evenly around the rim.
    angle: (360 * i) / Math.max(1, total > capacity ? capacity : shown.length),
  }));
  return { chips, more: Math.max(0, total - chips.length) };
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

// A chip's place as percentages of the table's box (x and y of its middle) on the rim, `angle`
// being the share of the rim from the bottom middle (0° is there, 360° all the way round, to the
// left first); a box not yet measured is taken as a 5:2 oval.
export function placeOf(
  angle: number,
  width = 500,
  height = 200,
): { readonly x: number; readonly y: number } {
  const s = (Math.min(360, Math.max(0, angle)) / 360) * rimLength(width, height);
  const p = pointAt(s, width, height);
  return { x: (100 * p.x) / width, y: (100 * p.y) / height };
}
