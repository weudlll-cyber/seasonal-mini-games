/**
 * @file   apps/server/src/round/liveView.ts
 * @module server/round
 * @brief  The two parts of a live round's view that routes read: its role and its roster.
 *
 * Responsibility: `LiveRound.view` answers with the game's own view (untyped); the platform's part
 *                 of it is `role` ('result' once the end is announced, under Frost after its
 *                 delay, 03 §2.4) and `roster`. One typed read of them, and the one definition of
 *                 "announced", for the round routes, the admin route and the public result.
 * Depends on:     ./liveRound (types)
 * Used by:        ../http/routes/rounds, ../http/routes/adminRounds, ../http/routes/publicApi
 * Spec:           docs/spec/03-seasonal-specials.md §2.4; docs/spec/06-data-model-api-realtime.md §3.2
 */
import type { LiveRound } from './liveRound.js';

export type PlatformView = Record<string, unknown> & {
  readonly role?: string;
  readonly roster?: readonly { readonly playerKey: string }[];
};

export const viewOf = (round: LiveRound, viewer: string | null): PlatformView =>
  round.view(viewer) as PlatformView;

// Ended and announced: under Frost a win is shown only after the delay (03 §2.4).
export const announced = (round: LiveRound): boolean => viewOf(round, null).role === 'result';

export const rosterKeys = (view: PlatformView): string[] =>
  (view.roster ?? []).map((r) => r.playerKey);
