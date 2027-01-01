/**
 * @file   apps/server/src/realtime/matchOut.ts
 * @module server/realtime
 * @brief  The match's pushes wired to the database and the sockets.
 *
 * Responsibility: reads for ./matchPublisher what it asks (the match's public parts and a
 *                 player's own parts, from ../match/matchParts, the same that
 *                 `GET /matches/:code` is built from) and sends its pushes as the `match` message:
 *                 the room's to `match:<id>`, a player's own to `match:<id>:player:<key>`.
 * Depends on:     @smg/contracts (types), ../match/*, ./matchPublisher, ./roundOut (types)
 * Used by:        ./gateway
 * Spec:           docs/notes/live-loads.md section 13
 */
import type { MatchPushView } from '@smg/contracts';

import { matchById, type MatchRow } from '../match/matches.js';
import { ownParts, publicParts, type PartsDeps } from '../match/matchParts.js';
import { matchPublisher, type MatchPublisher } from './matchPublisher.js';
import type { PlayNamespace } from './roundOut.js';

// Batching, not a cushion for page reloads (pages no longer reload on a push): the window folds the
// changes of one match into one build (about 10 queries), so a thousand players entering, or forty
// bots' presence at a round start, make one build a second, not one each.
const MATCH_WINDOW_MS = 1_000;

export function matchOut(play: PlayNamespace, deps: PartsDeps): MatchPublisher {
  const own = (matchId: string, key: string) => `match:${matchId}:player:${key}`;
  const source = {
    async publicParts(matchId: string) {
      const row = await matchById(deps.pool, matchId);
      return row === null ? null : { row, code: row.code, parts: await publicParts(deps, row) };
    },
    ownParts: (row: MatchRow, key: string, active: readonly string[]) =>
      ownParts(deps, row, key, active),
    numbers: (matchId: string) => deps.play.numbers.ready(matchId),
    connected: (matchId: string) => [...deps.play.presence.connected(matchId)],
    listening: (matchId: string, key: string) => play.adapter.rooms.has(own(matchId, key)),
  };
  const sink = {
    room: (matchId: string, push: MatchPushView): void => {
      play.to(`match:${matchId}`).emit('match', push);
    },
    own: (matchId: string, key: string, push: MatchPushView): void => {
      play.to(own(matchId, key)).emit('match', push);
    },
  };
  return matchPublisher({ source, sink, pushes: deps.play.pushes }, MATCH_WINDOW_MS);
}
