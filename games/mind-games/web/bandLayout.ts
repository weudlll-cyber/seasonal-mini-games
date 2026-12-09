/**
 * @file   games/mind-games/web/bandLayout.ts
 * @module games/mind-games/web
 * @brief  What ./FlightBand measures on the page when a wave starts.
 *
 * Responsibility: 02e §11.1. The host the flights are drawn in (the table's sky, else the band),
 *                 the cards' middles and widths, the band's top and the name chips' middles in
 *                 it, on the oval table the open felt's rows above and below the cards (O210) and
 *                 the scale of the picture it is drawn in (O211), and each flight's label width in
 *                 its own type; plus the label's text.
 *                 Reads the page only, in the page's px under its zoom (./chipOrigins
 *                 `pageRect`, O214 N1); the placing is ./flights'.
 * Depends on:     @smg-game/mind-games (Choice), ./chipOrigins, ./flights
 * Used by:        ./FlightBand
 * Spec:           docs/spec/02e-game-mind-games.md §11.1
 */
import type { Choice } from '@smg-game/mind-games';

import { measureOrigins, pageRect, zoomOf, type Rect } from './chipOrigins.js';
import { ICON_PX, type Flight, type Layout } from './flights.js';

// What a flight's label says, and its class.
export const labelOf = (f: Flight, names: Readonly<Record<string, string>>) =>
  f.count > 1
    ? { text: `×${String(f.count)}`, className: 'mg-flight-count' }
    : f.player === null
      ? null
      : { text: names[f.player] ?? f.player, className: 'mg-flight-name' };

// Each flight's label width, measured once in the band in its own type.
export function labelWidths(
  band: HTMLElement,
  flights: readonly Flight[],
  names: Readonly<Record<string, string>>,
): Map<string, number> {
  const probe = document.createElement('span');
  probe.style.visibility = 'hidden';
  band.append(probe);
  const zoom = zoomOf(band);
  const widths = new Map<string, number>();
  for (const f of flights) {
    const label = labelOf(f, names);
    if (label === null) continue;
    probe.className = label.className;
    probe.textContent = label.text;
    widths.set(f.key, probe.getBoundingClientRect().width / zoom);
  }
  probe.remove();
  return widths;
}

// Where the flights are drawn: the table's sky, a layer over the whole table so a flight can
// leave a name chip on the rim; the band itself where the band stands outside a table.
export const hostOf = (band: HTMLElement): HTMLElement =>
  band.closest('.mg-table')?.querySelector<HTMLElement>('.mg-sky') ?? band;

// The cards as they are now (./ChoiceButtons' frames): each one's middle from the host's left
// and its width inside the frame's border, the band's top and the chips' middles in the host.
export function layoutOf(
  band: HTMLElement,
  options: readonly Choice[],
  widths: Map<string, number>,
) {
  const host = hostOf(band);
  const zoom = zoomOf(host);
  const box = pageRect(host, zoom);
  const frames = [...(band.parentElement?.querySelectorAll<HTMLElement>('.mg-frame') ?? [])];
  const cards: Partial<Record<Choice, { middle: number; room: number }>> = {};
  for (const c of options) {
    const frame = frames.find((f) => f.dataset['choice'] === c);
    const r = frame === undefined ? undefined : pageRect(frame, zoom);
    if (frame !== undefined && r !== undefined)
      cards[c] = { middle: r.left - box.left + r.width / 2, room: frame.clientWidth };
  }
  const unit = unitOf(band);
  const layout: Layout = {
    width: box.width,
    bandTop: pageRect(band, zoom).top - box.top,
    origins: measureOrigins(band, box, zoom),
    cards,
    labelPx: (f) => widths.get(f.key) ?? 0,
    unit,
  };
  const rows = rowsOf(band, frames, { box, unit, zoom });
  return rows === null ? layout : { ...layout, rows };
}

// Px on the page per px of the reference inside a scaled picture (O211: its `--fit`, of a 16 px rem);
// 1 outside one (the phone's felt).
function unitOf(band: HTMLElement): number {
  const picture = band.closest('[data-composition]');
  if (picture === null) return 1;
  // The picture's own: its parts take `--fit` as 1 (apps/web/src/round/composition.css).
  const fit = Number.parseFloat(getComputedStyle(picture).getPropertyValue('--fit')) || 1;
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return (fit * rem) / 16;
}

// A label's room over its coin (./flights.css: 6 px above the coin's box, 16 px high), in px of the
// reference.
const LABEL_ROOM = 22;

// On the oval table (O210 F1), the rows of open felt above and below the cards the flights travel
// along, from the host's top; null elsewhere (the phone's felt, the band outside a table), where
// flights fly straight. Above, the middle of the felt over the cards; below, the middle too, but
// at least so far under the cards that the label over the coin clears them, as far as the coin
// stays on the felt; the coin and its label at the picture's scale (`unit`, O211).
function rowsOf(
  band: HTMLElement,
  frames: readonly HTMLElement[],
  { box, unit, zoom }: { readonly box: Rect; readonly unit: number; readonly zoom: number },
) {
  const felt = band.closest('.mg-table[data-scene="oval"]')?.querySelector('.smg-felt');
  if (felt == null || frames.length === 0) return null;
  const f = pageRect(felt, zoom);
  const rects = frames.map((e) => pageRect(e, zoom));
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const coin = (ICON_PX / 2) * unit;
  const under = Math.max((f.bottom - bottom) / 2, coin + LABEL_ROOM * unit);
  const below = Math.min(bottom + under, f.bottom - coin);
  return { above: (f.top + top) / 2 - box.top, below: below - box.top };
}
