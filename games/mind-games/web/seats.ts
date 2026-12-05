/**
 * @file   games/mind-games/web/seats.ts
 * @module games/mind-games/web
 * @brief  The name chips around the table's rim: which players, in which colour, where.
 *
 * Responsibility: 02e §11. From the delayed view's seats (one per player in the round, the choice
 *                 the feed shows for them, a hidden switch left out, ../src/views) and the viewer's
 *                 own live choice, the chips that fit around the rim at the current size: the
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

// The length of an ellipse's rim (Ramanujan), for a box of `width` × `height`.
export function rimLength(width: number, height: number): number {
  const a = width / 2;
  const b = height / 2;
  const h = ((a - b) / (a + b)) ** 2;
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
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
  const keys = view.seats.map((s) => s.playerKey).filter((k) => k !== viewerKey);
  // Everyone in the round: the players the feed seats, and the viewer where they are in it.
  const viewerIn = viewerKey !== null && (p.own !== null || seated.has(viewerKey));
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

// A chip's place as percentages of the table's box (x and y of its middle) on the ellipse.
export function placeOf(angle: number): { readonly x: number; readonly y: number } {
  const rad = (angle * Math.PI) / 180;
  // 0° is the bottom middle; the angle runs clockwise as seen from above.
  return { x: 50 - 50 * Math.sin(rad), y: 50 + 50 * Math.cos(rad) };
}
