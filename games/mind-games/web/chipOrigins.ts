/**
 * @file   games/mind-games/web/chipOrigins.ts
 * @module games/mind-games/web
 * @brief  Where on the table a flight starts: the mover's figure on the rim.
 *
 * Responsibility: 02e §11.1. A visible switch or a first choice flies from its player's figure into
 *                 the new card; a player whose figure is folded into "+N more" starts at that button;
 *                 a flight without a visible mover (a hidden switch) has no origin and starts between
 *                 the cards as before. `measureOrigins` reads the figures' middles (`[data-seat]`, the
 *                 shared ring's holder, @smg/ui SeatRing) from the page, in px from the corner of the
 *                 box the flights are drawn in; `originOf` is the pure choice.
 * Depends on:     (none)
 * Used by:        ./FlightBand, ./flights
 * Spec:           docs/spec/02e-game-mind-games.md §11.1
 */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Origins {
  // The middle of each player's chip on the rim, by player key.
  readonly chips: Readonly<Record<string, Point>>;
  // The middle of the "+N more" chip; null where there is none.
  readonly folded: Point | null;
}

export const NO_ORIGINS: Origins = { chips: {}, folded: null };

// A box in the window's px: what the flights are placed in.
export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

// An element's box in the window's px.
export function pageRect(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return {
    left: r.left,
    top: r.top,
    right: r.right,
    bottom: r.bottom,
    width: r.width,
    height: r.height,
  };
}

// The start of a flight whose visible movers are `players` (the first one counts): their chip, or
// the folded chip where they have none on the rim; null for a flight nobody visibly makes.
export function originOf(players: readonly string[], origins: Origins): Point | null {
  const first = players[0];
  if (first === undefined) return null;
  return origins.chips[first] ?? origins.folded;
}

// The middle of an element that has a size on the page (a chip hidden by the phone's layout has
// none), in px from `box`'s top left.
function middleOf(el: Element, box: Rect): Point | null {
  const r = pageRect(el);
  if (r.width <= 0 || r.height <= 0) return null;
  return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
}

// The chips of the table `from` sits in, measured against `box`.
export function measureOrigins(from: HTMLElement, box: Rect): Origins {
  const table = from.closest('[data-testid="mind-table"]');
  if (table === null) return NO_ORIGINS;
  const chips: Record<string, Point> = {};
  for (const chip of table.querySelectorAll<HTMLElement>('[data-seat]')) {
    const at = middleOf(chip, box);
    const key = chip.dataset['seat'];
    if (at !== null && key !== undefined) chips[key] = at;
  }
  const more = table.querySelector('.smg-more');
  return { chips, folded: more === null ? null : middleOf(more, box) };
}
