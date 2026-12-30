/**
 * @file   load/gameWorker.mjs
 * @module load
 * @brief  One worker thread of the load check for Safecracker, Bomb Defusal and Seasonal Target.
 *
 * Responsibility: open a socket per client of its slice (players first, then spectators) and
 *                 watch the match; on "play" let each player send a guess of its game's shape
 *                 once its cooldown has ended, plus a pause of 200–1 500 ms (09 §5), and record
 *                 the time from sending to the acknowledgement and the refusals; on every socket,
 *                 players and spectators alike, record how long after the server's own time of
 *                 the round's end its room frame arrived; on "stop" answer with the round's
 *                 record and how busy its event loop was (a saturated driver shows instead of
 *                 passing for a slow server).
 * Depends on:     socket.io-client, node:worker_threads, node:perf_hooks, ./http
 * Used by:        ./gameStorm
 * Spec:           docs/spec/09-testing-strategy.md §5; docs/spec/06-data-model-api-realtime.md §4.3
 */
import { performance } from 'node:perf_hooks';
import { parentPort, workerData } from 'node:worker_threads';

import { io } from 'socket.io-client';

import { BASE, ORIGIN, problems, fail } from './http.mjs';

const { clients, players, code, game } = workerData;
const WIRES = ['red', 'blue', 'yellow', 'green', 'white', 'black'];
const pick = (n) => Math.floor(Math.random() * n);

// A guess of each game's shape (06 §4.3); the defaults of the rounds: a code of 4 digits, 4 cuts
// of 6 wires; Seasonal Target's field is made 30 x 30 (./gameStorm), so a random cell rarely hits.
const GUESSES = {
  safecracker: () => Array.from({ length: 4 }, () => String(pick(10))).join(''),
  'bomb-defusal': () => [...WIRES].sort(() => Math.random() - 0.5).slice(0, 4),
  'seasonal-target': () => ({ x: 1 + pick(30), y: 1 + pick(30) }),
};

const fresh = () => ({ ack: [], endSeen: [], refused: {}, over: false });
let record = fresh();
let seq = 0;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (s, t, data) =>
  s
    .timeout(10_000)
    .emitWithAck('intent', { t, seq: (seq += 1), data })
    .catch(() => ({ ok: false, code: 'NO_ANSWER' }));

const sockets = [];
const handlers = [];

function connect(client, i) {
  const socket = io(`${BASE}/play`, {
    path: '/ws',
    transports: ['websocket'],
    extraHeaders: { cookie: client.cookie, origin: ORIGIN },
    reconnection: false,
  });
  socket.on('events', (frame) => handlers[i]?.(frame));
  return new Promise((resolve) => {
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (e) => {
      fail('socket', e.message);
      resolve(socket);
    });
  });
}

// Every socket: the room frame that carries the round's end, seen this long after its time.
function endWatcher(roundId, rec) {
  let seen = false;
  return (frame) => {
    if (seen || frame.roundId !== roundId || frame.s === undefined) return;
    const end = frame.events.find((item) => item.event?.type === 'RoundEnded');
    if (end === undefined) return;
    seen = true;
    rec.endSeen.push(Date.now() - end.at);
  };
}

// A player: one guess at a time, the next after the cooldown and a human pause.
function player(i, roundId) {
  const socket = sockets[i];
  const rec = record;
  let cooldownEndsAt = 0;
  const watch = endWatcher(roundId, rec);
  handlers[i] = watch;
  const turn = async () => {
    await pause(Math.max(0, cooldownEndsAt - Date.now()) + 200 + pick(1_300));
    if (rec.over) return;
    const sent = Date.now();
    const ack = await send(socket, 'guess', { roundId, value: GUESSES[game]() });
    if (ack.ok) {
      rec.ack.push(Date.now() - sent);
      cooldownEndsAt = ack.cooldownEndsAt ?? 0;
    } else {
      rec.refused[ack.code] = (rec.refused[ack.code] ?? 0) + 1;
      if (ack.code === 'ROUND_OVER' || ack.code === 'ROUND_NOT_OPEN') rec.over = true;
      if (ack.code === 'COOLDOWN_ACTIVE') cooldownEndsAt = ack.until ?? cooldownEndsAt;
    }
    void turn();
  };
  return turn;
}

let busySince = null;
parentPort.on('message', async (msg) => {
  if (msg.t === 'connect') {
    for (const [i, c] of clients.entries()) sockets.push(await connect(c, i));
    for (const s of sockets) await send(s, 'match.watch', { code });
    parentPort.postMessage({ t: 'ready' });
  } else if (msg.t === 'play') {
    record = fresh();
    busySince = performance.eventLoopUtilization();
    for (let i = players; i < clients.length; i += 1) handlers[i] = endWatcher(msg.roundId, record);
    const turns = Array.from({ length: players }, (_, i) => player(i, msg.roundId));
    setTimeout(() => turns.forEach((turn) => void turn()), Math.max(0, msg.opensAt - Date.now()));
  } else if (msg.t === 'stop') {
    record.over = true;
    handlers.fill(null);
    const busy = performance.eventLoopUtilization(busySince ?? undefined).utilization;
    parentPort.postMessage({ t: 'record', record, problems, busy });
  }
});
