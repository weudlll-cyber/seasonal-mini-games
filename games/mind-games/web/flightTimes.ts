/**
 * @file   games/mind-games/web/flightTimes.ts
 * @module games/mind-games/web
 * @brief  How long a flight flies, stands and fades, and which coins fade at once.
 *
 * Responsibility: the flights' times (02e §11.1 point 7): the flight, its standing at the landing,
 *                 its fade, shortened for a wave too close to the result screen to fly and stand
 *                 in full; a coin still standing where a newer wave lands fades at once. Pure.
 *                 What flies and where it lands: ./flights.
 * Depends on:     @smg-game/mind-games (Choice)
 * Used by:        ./FlightBand, ./flights.test, ./FlightBand.test
 * Spec:           docs/spec/02e-game-mind-games.md §11.1
 */
import type { Choice } from '@smg-game/mind-games';

// A flight's times in ms (02e §11.1 point 7): it flies, stands still at its landing, then
// shrinks and fades into its card; a coin still standing where a newer one lands fades at
// once, in GONE_MS. Near the result screen a wave is shortened (`timesFor`).
export const FLIGHT_MS = 1_600;
export const STAND_MS = 500;
export const FADE_MS = 300;
export const GONE_MS = 150;
const SHORTEST_MS = 400;

// A wave's flight and stand when it starts `left` ms before the round's result screen (its
// time-up: the plan's end and the host's hold, T384): the normal ones while both fit, as they do
// with the default hold of 5 s; else it flies in what is left less FADE_MS, at least SHORTEST_MS and
// never longer than FLIGHT_MS, and stands for the rest; with less than SHORTEST_MS left the
// coin appears at its landing at once and stands STAND_MS, until the result replaces it
// (owner, 2026-11-17, T380).
export function timesFor(left: number): { readonly fly: number; readonly stand: number } {
  if (left >= FLIGHT_MS + STAND_MS) return { fly: FLIGHT_MS, stand: STAND_MS };
  if (left < SHORTEST_MS) return { fly: 0, stand: STAND_MS };
  const fly = Math.min(FLIGHT_MS, Math.max(SHORTEST_MS, left - FADE_MS));
  return { fly, stand: left - fly };
}

// A wave on the page: when it started (ms), its times, the cards it lands in, those it has
// left at once.
export interface Timed {
  readonly id: number;
  readonly start: number;
  readonly fly: number;
  readonly stand: number;
  readonly cards: readonly Choice[];
  readonly gone: readonly Choice[];
}

// The waves once wave `id` lands: every earlier one standing then in one of its cards fades
// there at once; one still flying or already fading goes on as it is.
export function landed<W extends Timed>(waves: readonly W[], id: number): W[] {
  const lands = waves.find((w) => w.id === id);
  if (lands === undefined) return [...waves];
  const at = lands.start + lands.fly;
  return waves.map((w) => {
    const age = at - w.start;
    if (w.start >= lands.start || age < w.fly || age >= w.fly + w.stand) return w;
    const gone = lands.cards.filter((c) => w.cards.includes(c) && !w.gone.includes(c));
    return gone.length === 0 ? w : { ...w, gone: [...w.gone, ...gone] };
  });
}
