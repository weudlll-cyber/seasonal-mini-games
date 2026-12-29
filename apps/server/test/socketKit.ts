/**
 * @file   apps/server/test/socketKit.ts
 * @module server/test
 * @brief  A listening test server with the realtime gateway, signed-in clients and sockets.
 *
 * Responsibility: start the harness with the gateway and the round runtime and listen on a
 *                 free port; sign in the host and players; open sockets on `/ws`, namespace
 *                 `/play` (with or without a session, from any origin), wait for the
 *                 handshake, send intents with a rising seq, collect every frame a socket
 *                 receives (chat events as `{ chat }`); open a Guess The Number match and let players join; derive a
 *                 running round's secret from its sealed seed, as only the server can, so a
 *                 test can win on purpose (`watchAll`, `waitOpen`, `sharedSecret`, `winWith` and
 *                 `wonRound`, the steps every suite that plays a round took by hand); close every
 *                 socket and the harness at the end.
 *                 Adapted from Bingo's socketKit.ts.
 * Depends on:     socket.io-client, @smg-game/registry, @smg/domain, @smg/game-sdk/crypto,
 *                 ../src/config/env (the dev origin and the room frame default), ../src/index,
 *                 ./harness, ./session, ./waitKit
 * Used by:        the socket integration suites (every `*.integration.test` that opens a
 *                 socket), ./authzSetup, ./chatKit and ./leagueKit; ./websiteIdle.integration.test
 *                 takes only listening, socketOpener and connectedOf (a website-mode harness
 *                 of its own)
 * Spec:           docs/spec/06-data-model-api-realtime.md §4; docs/spec/09-testing-strategy.md §2
 */
import { GAMES, type InstalledGame } from '@smg-game/registry';
import { initialRound, roundInput, type RoundEvent } from '@smg/domain';
import { roundRng } from '@smg/game-sdk/crypto';
import { io as connect, type Socket } from 'socket.io-client';

import { DEV_CLIENT_ORIGIN, ROOM_FRAME_MS_DEFAULT } from '../src/config/env.js';
import { attachGateway } from '../src/index.js';
import { startHarness, stopHarness, type Harness } from './harness.js';
import { signIn, type Client } from './session.js';
import { sleep } from './waitKit.js';

// The suites play Guess The Number, the registry's first game; its secrets are numbers.
type Secrets =
  | { readonly mode: 'shared'; readonly value: number }
  | { readonly mode: 'individual'; readonly byPlayer: Readonly<Record<string, number>> };
const GTN = GAMES.find((g) => g.id === 'guess-the-number');

export interface IntentAnswer {
  readonly ok: boolean;
  readonly code?: string;
  readonly data?: unknown;
  readonly receiveSeq?: number;
  readonly cooldownEndsAt?: number;
  readonly until?: number;
}

export type Who = 'host' | 'player-1' | 'player-2' | 'player-3';

export interface SocketKit {
  readonly harness: Harness;
  readonly clients: Record<Who, Client>;
  open(cookie: string | null, origin?: string): Socket;
  connected(socket: Socket): Promise<string>;
  send(socket: Socket, t: string, data: unknown, seq?: number): Promise<IntentAnswer>;
  frames(socket: Socket): unknown[];
  nextSeq(): number;
  // A Guess The Number match of the host with the given players joined.
  openMatch(players: readonly Who[]): Promise<string>;
  // One connected socket per player, each watching the match.
  watchAll<W extends Who>(code: string, who: readonly W[]): Promise<Record<W, Socket>>;
  // Waits until the round's `opensAt` has passed.
  waitOpen(roundId: string): Promise<void>;
  // The one secret of a shared round.
  sharedSecret(roundId: string): Promise<number>;
  // Guesses the shared secret over the socket until the round takes it, then waits until the
  // round is announced as ended (its result is written with RoundEnded).
  winWith(socket: Socket, roundId: string): Promise<void>;
  // A round of the match, the host and player-1 watching, started with the special off, won by
  // `winner` (over the socket or HTTP); the round's id. The sockets are closed at the end.
  wonRound(
    code: string,
    by: { winner: 'host' | 'player-1'; via: 'socket' | 'http' },
  ): Promise<string>;
  accountId(who: Who): Promise<string>;
  // The player's number in a match, as every public answer names them (T104).
  numberOf(code: string, who: Who): Promise<string>;
  secretsOf(roundId: string): Promise<Secrets>;
  close(): Promise<void>;
}

// The secrets of a started round, derived from its sealed seed as the server does.
async function secretsFrom(harness: Harness, roundId: string): Promise<Secrets> {
  const loaded = await harness.built.runtime.store.load(roundId);
  if (loaded === null) throw new Error('no such round');
  const log = loaded.events.map((e) => e.event as RoundEvent<unknown, unknown, never>);
  const created = log.find((e) => e.type === 'RoundCreated');
  const countdown = log.find((e) => e.type === 'CountdownStarted');
  if (created === undefined || countdown === undefined) throw new Error('round not started');
  const input = roundInput(initialRound(created), countdown.roster);
  if (GTN === undefined) throw new Error('Guess The Number is not installed');
  const secrets = GTN.use((e) => e.module.deriveSecrets(input, roundRng(loaded.seed)));
  return secrets as Secrets;
}

export function connectedOf(s: Socket): Promise<string> {
  return new Promise<string>((resolve) => {
    // A socket opened earlier may have connected already.
    if (s.connected) resolve('ok');
    s.on('connect', () => {
      resolve('ok');
    });
    s.on('connect_error', (e) => {
      resolve(e.message);
    });
  });
}

// Sockets to the gateway, each keeping every frame it receives.
export function socketOpener(url: string) {
  const sockets: Socket[] = [];
  const received = new WeakMap<Socket, unknown[]>();
  const open = (cookie: string | null, origin = DEV_CLIENT_ORIGIN) => {
    const headers: Record<string, string> = { origin };
    if (cookie !== null) headers['cookie'] = cookie;
    const s = connect(url, {
      path: '/ws',
      transports: ['websocket'],
      extraHeaders: headers,
      reconnection: false,
    });
    const list: unknown[] = [];
    received.set(s, list);
    s.on('events', (frame: unknown) => list.push(frame));
    s.on('chat', (event: unknown) => list.push({ chat: event }));
    sockets.push(s);
    return s;
  };
  return { sockets, open, frames: (s: Socket) => received.get(s) ?? [] };
}

export async function listening(harness: Harness) {
  const { built } = harness;
  const io = attachGateway(built.fastify.server, {
    pool: harness.pool,
    play: built.runtime.play,
    series: built.runtime.series,
    limits: built.runtime.limits,
    chat: built.chat,
    cookieName: built.cookieName,
    allowedOrigins: [DEV_CLIENT_ORIGIN],
    embeds: built.embeds,
    path: '/ws',
    sessionEnds: built.sessionEnds,
    // The default of SMG_ROOM_FRAME_MS: the tests see frames merged as production does.
    roomFrameMs: ROOM_FRAME_MS_DEFAULT,
  });
  await built.runtime.start();
  await built.fastify.listen({ host: '127.0.0.1', port: 0 });
  const address = built.fastify.server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return { io, url: `http://127.0.0.1:${String(port)}/play` };
}

interface RoundState {
  readonly opensAt: number;
  readonly status: string;
}

// The steps a suite takes to play a round, over the kit's clients, sockets and intents.
function roundSteps(
  harness: Harness,
  clients: Record<Who, Client>,
  opener: ReturnType<typeof socketOpener>,
  send: SocketKit['send'],
): Pick<SocketKit, 'watchAll' | 'waitOpen' | 'sharedSecret' | 'winWith' | 'wonRound'> {
  const stateOf = async (roundId: string) =>
    (await clients.host.get(`/api/v1/rounds/${roundId}/state`)).json<RoundState>();
  const watchAll: SocketKit['watchAll'] = async (code, who) => {
    const sockets: Record<string, Socket> = {};
    for (const w of who) {
      const s = opener.open(clients[w].cookie);
      if ((await connectedOf(s)) !== 'ok') throw new Error(`${w} did not connect`);
      if (!(await send(s, 'match.watch', { code })).ok) throw new Error(`${w} cannot watch`);
      sockets[w] = s;
    }
    return sockets;
  };
  const waitOpen: SocketKit['waitOpen'] = async (roundId) => {
    await sleep((await stateOf(roundId)).opensAt - Date.now() + 50);
  };
  const sharedSecret: SocketKit['sharedSecret'] = async (roundId) => {
    const secrets = await secretsFrom(harness, roundId);
    return secrets.mode === 'shared' ? secrets.value : 0;
  };
  const winWith: SocketKit['winWith'] = async (socket, roundId) => {
    const value = await sharedSecret(roundId);
    for (let tries = 0; tries < 80; tries += 1) {
      if ((await send(socket, 'guess', { roundId, value })).ok) break;
      await sleep(100);
    }
    for (let tries = 0; tries < 50; tries += 1) {
      if ((await stateOf(roundId)).status === 'ended') return;
      await sleep(100);
    }
  };
  const wonRound: SocketKit['wonRound'] = async (code, { winner, via }) => {
    const sockets = await watchAll(code, ['host', 'player-1']);
    const started = await clients.host.post(`/api/v1/matches/${code}/rounds`, {
      settings: { 'round.cooldownS': 3, 'round.countdownS': 3, 'round.specialOn': false },
      season: 'spring',
      startNow: true,
    });
    const id = started.json<{ id: string }>().id;
    await waitOpen(id);
    const value = await sharedSecret(id);
    const answer =
      via === 'http'
        ? (
            await clients[winner].post(`/api/v1/rounds/${id}/guesses`, { value })
          ).json<IntentAnswer>()
        : await send(sockets[winner], 'guess', { roundId: id, value });
    if (!answer.ok) throw new Error(`the guess was refused: ${JSON.stringify(answer)}`);
    for (const s of Object.values(sockets)) s.disconnect();
    return id;
  };
  return { watchAll, waitOpen, sharedSecret, winWith, wonRound };
}

export async function startSocketKit(
  overrides: Record<string, string> = {},
  games?: readonly InstalledGame[],
  // The play limits' clock: the harness's, which never waits, unless a test gives the real one.
  limitsNow?: () => number,
): Promise<SocketKit> {
  const harness = await startHarness(overrides, games, limitsNow);
  const { io, url } = await listening(harness);
  const app = harness.built.fastify;
  const clients = {
    host: await signIn(app, 'host'),
    'player-1': await signIn(app, 'player-1'),
    'player-2': await signIn(app, 'player-2'),
    'player-3': await signIn(app, 'player-3'),
  };
  const opener = socketOpener(url);
  let seq = 0;
  const nextSeq = (): number => (seq += 1);
  const send: SocketKit['send'] = (s, t, data, at = nextSeq()) =>
    s.emitWithAck('intent', { t, seq: at, data }) as Promise<IntentAnswer>;
  return {
    harness,
    clients,
    open: opener.open,
    connected: connectedOf,
    send,
    frames: opener.frames,
    nextSeq,
    ...roundSteps(harness, clients, opener, send),
    openMatch: async (players) => {
      const r = await clients.host.post('/api/v1/matches', {
        gameId: 'guess-the-number',
        title: 'integration',
        maxPlayers: 10,
      });
      const code = r.json<{ code: string }>().code;
      for (const p of players) await clients[p].post(`/api/v1/matches/${code}/join`, {});
      return code;
    },
    accountId: async (who) => {
      const r = await clients[who].get('/api/v1/session');
      return r.json<{ account: { id: string } }>().account.id;
    },
    numberOf: async (code, who) => {
      const r = await clients[who].get(`/api/v1/matches/${code}`);
      return r.json<{ you: string }>().you;
    },
    secretsOf: (roundId) => secretsFrom(harness, roundId),
    close: async () => {
      for (const s of opener.sockets) s.disconnect();
      await io.close();
      await stopHarness(harness);
    },
  };
}
