/**
 * @file   games/mind-games/web/seats.ts
 * @module games/mind-games/web
 * @brief  The players around the table, as the shared scene's seats: who, as which figure, and in
 *         which colour.
 *
 * Responsibility: 02e §11. One seat per player of the round from its start: the round's roster (the
 *                 names) in the delayed view's order (entry order, then the rest), each with their
 *                 figure code (the kit's player figure, O212 K2; `figuresOf`) and the colour
 *                 of the choice the feed shows for them (none until their first shows, a hidden switch
 *                 left out, ../src/views) and the viewer's own live choice. Where the places are, how
 *                 many fit and the order that never shuffles are the shared scene's
 *                 (@smg/ui, packages/ui/src/scene/ringMath); the players the round counts but the
 *                 roster does not name are `unnamed`, only ever "+N more". Pure: no clock, no DOM; the
 *                 client counts nothing the view does not carry.
 * Depends on:     @smg-game/mind-games (views, Choice), @smg/game-sdk (Figures, StandingRow),
 *                 @smg/ui (SeatSpec),
 *                 ./seasons
 * Used by:        ./Table
 * Spec:           docs/spec/02e-game-mind-games.md §6.1, §11
 */
import type { Choice, SpectatorView } from '@smg-game/mind-games';
import type { Figures, StandingRow } from '@smg/game-sdk';
import type { SeatSpec } from '@smg/ui';

import { colorOf } from './seasons.js';

export interface Seating {
  readonly seats: readonly SeatSpec[];
  // Players the round counts but the roster does not name.
  readonly unnamed: number;
}

// Everyone in the round, by key: the match standings name every player from the first second (in round
// 1 all at 0, in the server's order), while the round's own roster lists a player only once their entry
// is old enough for the delayed view; where both name one the roster's name counts.
export function rosterOf(
  standings: readonly StandingRow[] | undefined,
  names: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  return {
    ...Object.fromEntries((standings ?? []).map((s) => [s.playerKey, s.name])),
    ...names,
  };
}

// Every player's figure code by key (O212 K2): the standings' for the match's players, the round's
// `figures` over them; a player in neither draws the random figure of their key (@smg/ui Figure).
export function figuresOf(
  standings: readonly StandingRow[] | undefined,
  figures: Figures | undefined,
): Figures {
  const ranked = (standings ?? []).flatMap((s) =>
    s.figure === undefined ? [] : [[s.playerKey, s.figure] as const],
  );
  return { ...Object.fromEntries(ranked), ...figures };
}

export function seatsOf(p: {
  readonly view: SpectatorView;
  readonly viewerKey: string | null;
  // The viewer's own current choice, live (a viewer not yet seated shows it too).
  readonly own: Choice | null;
  readonly names: Readonly<Record<string, string>>;
  readonly figures: Figures;
}): Seating {
  const { view, viewerKey } = p;
  const shows = new Map(view.seats.map((s) => [s.playerKey, s.choice]));
  // Everyone in the round, from its start: the players the feed shows first (entry order), then the
  // rest of the round's roster (the names), neutral until the feed shows their first choice.
  const everyone = [...new Set([...shows.keys(), ...Object.keys(p.names)])];
  // The viewer is in it where their own choice, the feed or the roster says so.
  const viewerIn = viewerKey !== null && (p.own !== null || everyone.includes(viewerKey));
  const keys = everyone.filter((k) => k !== viewerKey);
  const seats = [...(viewerIn ? [viewerKey] : []), ...keys].map((key) => {
    const choice = key === viewerKey ? p.own : (shows.get(key) ?? null);
    return {
      key,
      name: p.names[key] ?? key,
      figure: p.figures[key],
      color: choice === null ? null : colorOf(choice),
      own: key === viewerKey,
    };
  });
  return { seats, unnamed: Math.max(0, view.entrants - seats.length) };
}
