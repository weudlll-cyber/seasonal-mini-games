/**
 * @file   games/mind-games/web/flights.ts
 * @module games/mind-games/web
 * @brief  What flies when a feed step is released, where each flight lands, and for how long.
 *
 * Responsibility: the flights' rules (02e §11.1), from the released views only. A wave is
 *                 the difference between the view shown and the next one: each new feed line
 *                 is a named move (a first choice or a visible switch); the change of the
 *                 counts no new line explains is a hidden switch, each option that lost a
 *                 player sending one to an option that gained one, in option order. One step's
 *                 moves with the same from → to fly as one flight, "×N" from two on; a single
 *                 flight carries its player's name if the feed named it, never on the phone
 *                 layout. The flights landing in one card spread evenly around its middle
 *                 inside its frame, shrinking only as far as keeps two from overlapping by more
 *                 than a fifth and never below 82 % of their size; those that would not fit join
 *                 the card's "+N" in its last slot. A name whose label would not lie wholly
 *                 inside the card, clear of its neighbours' labels, is dropped for the whole
 *                 flight. A flight starts at its visible mover's name chip on the table's rim (the
 *                 "+N more" chip for a folded one), else between the cards. Inside a scaled
 *                 picture coins, gaps and landings keep their size to the cards (O211). The times:
 *                 ./flightTimes.
 * Depends on:     @smg-game/mind-games (options, views), ./chipOrigins
 * Used by:        ./FlightBand, ./bandLayout, ./flights.test, ./chipOrigins.test
 * Spec:           docs/spec/02e-game-mind-games.md §11.1
 */
import {
  optionsOf,
  type Choice,
  type FeedLineView,
  type SpectatorView,
} from '@smg-game/mind-games';

import { originOf, type Origins } from './chipOrigins.js';

export interface Flight {
  // Its from → to, unique in its wave.
  readonly key: string;
  // Null: a first choice, flying in from outside the band.
  readonly from: Choice | null;
  readonly to: Choice;
  // The player's key whose name it shows; null on a group, a hidden switch and a phone.
  readonly player: string | null;
  // The keys of the players whose visible moves it holds, for where it starts (./chipOrigins);
  // empty for hidden switches only. Kept on the phone, where no name is shown.
  readonly players: readonly string[];
  readonly count: number;
}

interface Move {
  readonly from: Choice | null;
  readonly to: Choice;
  readonly player: string | null;
}

const lineKey = (l: FeedLineView) => `${String(l.at)}:${l.playerKey}`;

// The lines of `next` that `prev` did not hold, oldest first.
function newLines(prev: SpectatorView, next: SpectatorView): FeedLineView[] {
  const seen = new Set(prev.lines.map(lineKey));
  const newest = prev.lines[0]?.at ?? -Infinity;
  return next.lines.filter((l) => !seen.has(lineKey(l)) && l.at >= newest).reverse();
}

// The hidden switches: the counts' changes the new lines leave unexplained, losses paired
// with gains in option order.
function hiddenMoves(prev: SpectatorView, next: SpectatorView, lines: readonly FeedLineView[]) {
  const options = optionsOf(next.rules.allOption);
  const rest = new Map(options.map((c) => [c, next.counts[c] - prev.counts[c]]));
  for (const l of lines) {
    rest.set(l.choice, (rest.get(l.choice) ?? 0) - 1);
    if (l.from !== null) rest.set(l.from, (rest.get(l.from) ?? 0) + 1);
  }
  const repeat = (c: Choice, n: number) => Array<Choice>(Math.max(0, n)).fill(c);
  const losses = options.flatMap((c) => repeat(c, -(rest.get(c) ?? 0)));
  const gains = options.flatMap((c) => repeat(c, rest.get(c) ?? 0));
  return losses
    .slice(0, gains.length)
    .map((from, i): Move => ({ from, to: gains[i] ?? from, player: null }));
}

// The wave from the view shown to the next released one (none on the first view): one flight
// per from → to, in the order each first appears.
export function waveOf(prev: SpectatorView | null, next: SpectatorView, phone: boolean): Flight[] {
  if (prev === null) return [];
  const lines = newLines(prev, next);
  const moves: Move[] = [
    ...lines.map((l) => ({ from: l.from, to: l.choice, player: l.playerKey })),
    ...hiddenMoves(prev, next, lines),
  ];
  const groups = new Map<string, Move[]>();
  for (const m of moves) {
    const key = `${m.from ?? 'edge'}>${m.to}`;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  return [...groups].map(([key, [first, ...others]]) => ({
    key,
    from: first?.from ?? null,
    to: first?.to ?? 'all',
    player: others.length > 0 || phone ? null : (first?.player ?? null),
    players: [first, ...others]
      .map((m) => m?.player ?? null)
      .filter((k): k is string => k !== null),
    count: 1 + others.length,
  }));
}

// A coin's size in px: a season's icon, All's square of four.
export const ICON_PX = 26;
// A coin's top in px below its band's top (./flights.css).
export const COIN_TOP = 26;
const ALL_PX = 36;
const sizeOf = (c: Choice): number => (c === 'all' ? ALL_PX : ICON_PX);
// Two landed coins overlap by at most a fifth (their centres 82 % of a coin apart, so the
// browser's pixel rounding never makes it more); a coin never shrinks below 82 %. Labels side by
// side keep LABEL_GAP px between them.
const CLOSEST = 0.82;
const SMALLEST = 0.82;
const LABEL_GAP = 4;

// A card as measured: its middle in px from the band's left and its inner width, inside its frame.
interface Card {
  readonly middle: number;
  readonly room: number;
}

export interface Layout {
  readonly width: number;
  // The band's top in px from the top of the box the flights are drawn in, and the name chips'
  // middles in px from that box's corner.
  readonly bandTop: number;
  readonly origins: Origins;
  readonly cards: Readonly<Partial<Record<Choice, Card>>>;
  // The width in px of a flight's label above its coin: its name or its "×N"; 0 without.
  readonly labelPx: (f: Flight) => number;
  // On the oval table (O210 F1): the middles of the open felt above and below the cards, in px from
  // the host's top, the rows a flight travels along so it crosses no other card.
  readonly rows?: { readonly above: number; readonly below: number };
  // Px on the page per px of the reference: the scale of the picture the table is drawn in (O211),
  // so the coins and their gaps keep their size to the cards; 1 outside one (the phone).
  readonly unit?: number;
}

export interface Placed {
  // Its player null where the name had no room.
  readonly flight: Flight;
  // Centres in px from the band's left; the coin's scale at its landing.
  readonly from: number;
  // Where it starts above (negative) or below its landing row; 0 between the cards.
  readonly fromY: number;
  readonly to: number;
  readonly scale: number;
  // On the oval table, the open felt's row it travels along, above (negative) or below its landing
  // row: from its start straight to that row, along it, and straight into its card; null: one line.
  readonly viaY: number | null;
}

// A card's "+N" in its last slot: the players whose flights it had no room for.
export interface More {
  readonly to: Choice;
  readonly at: number;
  readonly scale: number;
  readonly n: number;
}

// The most slots of `size` a card holds: as many as fit at SMALLEST, a fifth's overlap apart.
const fitOf = (card: Card, size: number): number =>
  Math.max(1, Math.floor(1 + (card.room / (size * SMALLEST) - 1) / CLOSEST));

// The room slots keep: `apart` px between middles where the card has it, `gap` px between labels.
interface Room {
  readonly apart: number;
  readonly gap: number;
}

// `k` slots of `size` around a card's middle, evenly and symmetrically, wholly inside it:
// `apart` from each other where the card has the room (a slot and `gap` px at least), closer down
// to a fifth's overlap, smaller only where even that does not fit. A lone one sits on the middle.
export function spread(
  card: Card,
  k: number,
  size: number,
  room: Room = { apart: 0, gap: LABEL_GAP },
): { readonly xs: number[]; readonly scale: number } {
  const scale = k < 2 ? 1 : Math.min(1, card.room / (size * (1 + CLOSEST * (k - 1))));
  const s = size * scale;
  const step = k < 2 ? 0 : Math.min(Math.max(s + room.gap, room.apart), (card.room - s) / (k - 1));
  const xs = Array.from({ length: k }, (_, j) => card.middle + (j - (k - 1) / 2) * step);
  return { xs, scale };
}

// Whether slot `i`'s label, `widths[i]` px wide, lies wholly inside the card and clear of the
// labels of the slots beside it, `gap` px at least.
function clear(
  card: Card,
  xs: readonly number[],
  i: number,
  labels: { widths: number[]; gap: number },
) {
  const x = xs[i] ?? card.middle;
  const w = labels.widths[i] ?? 0;
  if (Math.abs(x - card.middle) + w / 2 > card.room / 2) return false;
  return [i - 1, i + 1].every((j) => {
    const y = xs[j];
    return y === undefined || Math.abs(x - y) >= (w + (labels.widths[j] ?? 0)) / 2 + labels.gap;
  });
}

// One card's flights placed: a slot holds a coin and its "×N" above it; the flights that fit
// spread (labelled ones as far apart as their labels need), each name kept only where its
// label is clear; the players of the rest in a last slot's "+N".
function placeCard(
  to: Choice,
  group: readonly Flight[],
  layout: Layout,
): { readonly placed: Placed[]; readonly more: More | null } {
  const card = layout.cards[to] ?? { middle: 0, room: 0 };
  // The picture's px (O211): coins and gaps at its scale.
  const u = layout.unit ?? 1;
  const gap = LABEL_GAP * u;
  const slot = Math.max(sizeOf(to) * u, ...group.filter((f) => f.count > 1).map(layout.labelPx));
  const fit = fitOf(card, slot);
  const kept = group.length <= fit ? group : group.slice(0, fit - 1);
  const labels = kept.map(layout.labelPx);
  const labelled = labels.filter((w) => w > 0);
  const apart = labelled.length < 2 ? 0 : Math.max(...labelled) + gap;
  const slots = kept.length < group.length ? kept.length + 1 : kept.length;
  const { xs, scale } = spread(card, slots, slot, { apart, gap });
  const widths = labels.map((w) => w * scale);
  const placed = kept.map((flight, i): Placed => {
    const roomless = flight.player !== null && !clear(card, xs, i, { widths, gap });
    // From the mover's chip where it has one, else from its old card, a first choice from just
    // past the band's right edge.
    const origin = originOf(flight.players, layout.origins);
    const between =
      flight.from === null ? layout.width + ICON_PX * u : layout.cards[flight.from]?.middle;
    const landing = layout.bandTop + (COIN_TOP + ICON_PX / 2) * u;
    const fromY = origin === null ? 0 : origin.y - landing;
    return {
      flight: roomless ? { ...flight, player: null } : flight,
      from: origin?.x ?? between ?? 0,
      fromY,
      to: xs[i] ?? card.middle,
      scale,
      // A start below the landing row takes the row below the cards; every other the row above.
      viaY:
        layout.rows === undefined
          ? null
          : (fromY > 0 ? layout.rows.below : layout.rows.above) - landing,
    };
  });
  const n = group.slice(kept.length).reduce((sum, f) => sum + f.count, 0);
  return { placed, more: n > 0 ? { to, at: xs[kept.length] ?? card.middle, scale, n } : null };
}

// A wave placed: each flight from its mover's chip, else from its card's middle (a first choice
// from just past the band's right edge), to its landing, card by card.
export function placeWave(
  flights: readonly Flight[],
  layout: Layout,
): { readonly placed: Placed[]; readonly more: More[] } {
  const byCard = new Map<Choice, Flight[]>();
  for (const f of flights) byCard.set(f.to, [...(byCard.get(f.to) ?? []), f]);
  const cards = [...byCard].map(([to, group]) => placeCard(to, group, layout));
  return {
    placed: cards.flatMap((c) => c.placed),
    more: cards.flatMap((c) => (c.more === null ? [] : [c.more])),
  };
}
