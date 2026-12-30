/**
 * @file   apps/server/src/realtime/gatewayTypes.ts
 * @module server/realtime
 * @brief  The shapes the gateway and its intents share: its dependencies, a socket's data, an intent's context.
 *
 * Responsibility: the one place these are declared, so the gateway (./gateway), the intents
 *                 (./intents) and the chat intents (./chatIntents) use them without importing
 *                 each other (06 §4).
 * Depends on:     socket.io (types), @seasonal/kit/server (types), ../auth/sessions (types),
 *                 ../chat/chat (types), ../db/pool (types), ../http/routes/metrics (types),
 *                 ../match/play, ../match/series (types), ../round/guessLimits (types)
 * Used by:        ./gateway, ./intents, ./chatIntents
 * Spec:           docs/spec/06-data-model-api-realtime.md §4
 */
import type { SessionEnds } from '@seasonal/kit/server';
import type { Socket } from 'socket.io';

import type { Session } from '../auth/sessions.js';
import type { Chat } from '../chat/chat.js';
import type { DbPool } from '../db/pool.js';
import type { MetricsHandle } from '../http/routes/metrics.js';
import type { Play } from '../match/play.js';
import type { SeriesRunner } from '../match/series.js';
import type { GuessLimits } from '../round/guessLimits.js';

export interface GatewayDeps {
  readonly pool: DbPool;
  readonly play: Play;
  // A phased game's series, one part of a match's `match` push (../match/matchParts).
  readonly series: SeriesRunner;
  readonly limits: GuessLimits;
  readonly chat: Chat;
  readonly cookieName: string;
  readonly allowedOrigins: readonly string[];
  // The embed allowlist (Bingo 07 §3.4): its sites may open the socket too.
  readonly embeds: { allows(origin: string): boolean };
  // "/ws" standalone, "/games/mini-games/ws" behind the website.
  readonly path: string;
  readonly sessionEnds: SessionEnds;
  // The window over which a round's room frames are merged (./roomFrames, T49).
  readonly roomFrameMs: number;
  // Metrics (Bingo 08 §6): open sockets, intents by type and result, clock-sync round trips.
  readonly sockets?: MetricsHandle['sockets'];
}

export interface SocketData {
  session: Session;
  lastSeq: number;
  // Watched matches: match id → the player key this socket counts as there (or null).
  rooms: Map<string, string | null>;
  // Joined chat rooms (ids).
  chats: Set<string>;
}

export interface IntentContext {
  readonly socket: Socket;
  readonly data: SocketData;
  readonly deps: GatewayDeps;
}
