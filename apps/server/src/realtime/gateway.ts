/**
 * @file   apps/server/src/realtime/gateway.ts
 * @module server/realtime
 * @brief  Socket.IO gateway: authenticated sockets, match rooms, frames out, intents in (06 §4).
 *
 * Responsibility: one endpoint (`/ws` under the base path), namespace `/play`, WebSocket only.
 *                 The handshake checks the Origin (the game's own, or an embed origin an admin
 *                 approved, 07 §1) and loads the session from the cookie; a
 *                 socket whose session ends is closed. Every intent's envelope, replay number
 *                 and socket limit are checked the moment it is read; a guess then goes into
 *                 its round's queue at once, with nothing awaited in between, so the queue
 *                 order is the read order across all sockets (04 §5.2); other intents run one
 *                 after another per socket (./inOrder). Committed round events go out as
 *                 frames `{ roundId, s, events, ch, e, n, view }` (./roundOut): the public form to `match:<id>` (merged over
 *                 `roomFrameMs`, ./roomFrames), a player's own events to
 *                 `match:<id>:player:<key>`, host events to `match:<id>:host`, every frame
 *                 naming players by their number in the match, never by account id (T104);
 *                 `n` counts a channel's frames and `view` pushes the changed parts of the viewer's round view.
 *                 A phased round's room and host frames come only from its delayed room, once
 *                 one delay old and numbered by its release sequence (04 §4.8 rule 5); its
 *                 committed batches send only each player's own events; a refused pre-pick is
 *                 told to its player alone (`prefs.refused`).
 *                 A match's change goes out as a `match` push with the changed parts and a
 *                 counter, at most one build a second per match (./matchOut, ./matchPublisher);
 *                 a round's end or abort is built at once, before the round's last frames.
 *                 Chat events go to `chat:<roomId>` as `chat` frames (ChatEventView).
 *                 Adapted from Bingo's gateway.ts.
 * Depends on:     socket.io, @fastify/cookie (parse), node:http, ../auth/*, ../match/*,
 *                 ./gatewayTypes, ./intents, ./inOrder, ./matchOut, ./roomFrames, ./roundOut
 * Used by:        ../main, test/*
 * Spec:           docs/spec/06-data-model-api-realtime.md §4; docs/spec/04-software-architecture.md §4.8, §5.2
 */
import type { Server as HttpServer } from 'node:http';

import { fastifyCookie } from '@fastify/cookie';
import { Server, type Socket } from 'socket.io';

import { findSession, type Session } from '../auth/sessions.js';
import type { LiveRound } from '../round/liveRound.js';
import type { GatewayDeps, IntentContext, SocketData } from './gatewayTypes.js';
import { inOrder } from './inOrder.js';
import { envelopeOf, guessIntent, handleIntent, type IntentType } from './intents.js';
import { matchOut } from './matchOut.js';
import { roomFrames } from './roomFrames.js';
import { roomOut, sendCommitted, sendReleased } from './roundOut.js';

type Ack = (answer: unknown) => void;

export function attachGateway(server: HttpServer, deps: GatewayDeps): Server {
  const io = new Server(server, {
    path: deps.path,
    transports: ['websocket'],
    maxHttpBufferSize: 16 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
    connectionStateRecovery: { maxDisconnectionDuration: 2 * 60_000, skipMiddlewares: false },
  });
  const play = io.of('/play');
  deps.sessionEnds.onEnd((ids) => {
    for (const id of ids) play.in(`session:${id}`).disconnectSockets(true);
  });
  play.use((socket, next) => {
    authenticate(socket, deps)
      .then((session) => {
        (socket.data as SocketData) = {
          session,
          lastSeq: 0,
          rooms: new Map(),
          chats: new Set(),
        };
        next();
      })
      .catch((error: unknown) => {
        next(error instanceof Error ? error : new Error('UNAUTHORIZED'));
      });
  });
  play.on('connection', (socket) => {
    connect(socket, deps);
  });
  const toRoom = roomFrames<LiveRound>(deps.roomFrameMs, roomOut(play, deps.play));
  deps.chat.onEvent((roomId, event) => play.to(`chat:${roomId}`).emit('chat', event));
  deps.play.rounds.onCommitted((round, events, how) => {
    sendCommitted(play, toRoom, deps.play, { round, events, how });
  });
  deps.play.rounds.onReleased((round, released) => {
    sendReleased(play, toRoom, deps.play, { round, released });
  });
  // A refused pre-pick goes to its player alone (04 §4.8 rule 8).
  deps.play.prefs.onRefused((matchId, key, refused) => {
    play.to(`match:${matchId}:player:${key}`).emit('prefs.refused', refused);
  });
  // A match's change goes out as one `match` push with the changed parts, built once, at most
  // once a second per match (a thousand players entering fold into one), ./matchPublisher.
  const matches = matchOut(play, { play: deps.play, series: deps.series, pool: deps.pool });
  deps.play.onMatchChanged(matches.changed);
  // A round's end: the match's push (standings, series, the round's end) is built and sent at
  // once, and only then does the round's last frame go out (../round/roundEnd, note section 14).
  deps.play.rounds.onEnding(async (round) => {
    deps.play.changed(round.matchId, { why: 'ended' });
    await matches.built(round.matchId);
  });
  return io;
}

// The ack, counting the answer by intent type and result first (metrics).
function counted(deps: GatewayDeps, type: string, ack?: Ack): Ack {
  return (answer) => {
    const a = answer as { ok?: boolean; code?: string };
    deps.sockets?.intent(type, a.ok === true ? 'ok' : (a.code ?? 'unknown'));
    ack?.(answer);
  };
}

function connect(socket: Socket, deps: GatewayDeps): void {
  const ctx: IntentContext = { socket, data: socket.data as SocketData, deps };
  void socket.join(`session:${ctx.data.session.id}`);
  deps.sockets?.connected(1);
  const later = inOrder(async (t: Exclude<IntentType, 'guess'>, data: unknown, ack?: Ack) => {
    const answer = await handleIntent(ctx, t, data).catch((error: unknown) => {
      console.error('[smg] intent failed:', error);
      return { ok: false, code: 'INTERNAL' };
    });
    ack?.(answer);
  });
  socket.on('intent', (raw: unknown, ack?: Ack) => {
    const read = envelopeOf(ctx, raw);
    if (!read.ok) {
      counted(deps, 'invalid', ack)(read);
      return;
    }
    const answer = counted(deps, read.t, ack);
    if (read.t === 'guess') {
      // Queued now, answered after its batch committed (04 §5.2, §5.3).
      void guessIntent(ctx, read.data).then(answer);
      return;
    }
    void later(read.t, read.data, answer);
  });
  socket.on('disconnect', () => {
    deps.sockets?.connected(-1);
    for (const [matchId, key] of ctx.data.rooms)
      if (key !== null) {
        deps.play.presence.leave(matchId, key);
        deps.play.changed(matchId, { why: 'presence', who: key });
      }
    ctx.data.rooms.clear();
  });
}

async function authenticate(socket: Socket, deps: GatewayDeps): Promise<Session> {
  const origin = socket.handshake.headers.origin;
  const allowed =
    origin !== undefined && (deps.allowedOrigins.includes(origin) || deps.embeds.allows(origin));
  if (!allowed) throw new Error('ORIGIN_NOT_ALLOWED');
  // The same parse as the HTTP side's cookie plugin; a bad escape stays as it is, so no session.
  const token = fastifyCookie.parse(socket.handshake.headers.cookie ?? '')[deps.cookieName];
  const session = token === undefined ? null : await findSession(deps.pool, token);
  if (session === null) throw new Error('UNAUTHORIZED');
  return session;
}
