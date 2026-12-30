/**
 * @file   load/gameStorm.mjs
 * @module load
 * @brief  Load check of Safecracker, Bomb Defusal and Seasonal Target: N players guessing at the rate allowed.
 *
 * Responsibility: on its own server (./stack: port 3950, a fresh database): sign in N numbered
 *                 load players and 100 spectators, let the players join one match of the game,
 *                 spread every client's socket over worker threads (./gameWorker), play one round
 *                 (cooldown 3 s, the game's own defaults otherwise) for up to 40 s after its
 *                 opening, the host ending it when nobody solved it, and measure it: the time
 *                 from a guess to its acknowledgement (owner requirement of 2026-11-20: within
 *                 5 s), the refusals, the time from the round's end to its room frame at every
 *                 socket, the server's CPU, memory and event-loop lag, and the database pool's
 *                 clients and waiting requests, read from /metrics each second. Afterwards,
 *                 whatever happened, it aborts the match and deletes the load accounts.
 *                 Usage: node load/gameStorm.mjs <game> [players=30] [out.json]
 * Depends on:     node:fs, node:worker_threads, ./http, ./measure, ./stack, ./storm
 * Spec:           docs/spec/09-testing-strategy.md §5
 */
import { writeFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';

import { latencies } from '@seasonal/kit/testing';

import { BASE, call, problemSummary, signIn } from './http.mjs';
import { sampleServer } from './measure.mjs';
import { runLoad } from './stack.mjs';
import * as storm from './storm.mjs';

const GAME = process.argv[2];
const PLAYERS = Number(process.argv[3] ?? 30);
const OUT = process.argv[4] || null;
const SPECTATORS = 100;
const WORKERS = 6;
const PLAY_S = 40;
const ROUND = {
  season: 'spring',
  settings: {
    'round.cooldownS': 3,
    'round.countdownS': 5,
    'round.maxDurationMin': 3,
    'round.teamsOn': false,
    'round.specialOn': false,
    'round.inactivityLimitS': 0,
    // 900 cells: with random guesses the round does not end in its first seconds.
    ...(GAME === 'seasonal-target' ? { 'target.size': 30 } : {}),
  },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function startWorkers(players, spectators, code) {
  return Array.from({ length: WORKERS }, (_, w) => {
    const mine = (list) => list.filter((_, i) => i % WORKERS === w);
    const own = mine(players);
    const worker = new Worker(new URL('./gameWorker.mjs', import.meta.url), {
      workerData: { clients: [...own, ...mine(spectators)], players: own.length, code, game: GAME },
    });
    const next = (t) =>
      new Promise((resolve) => worker.once('message', (m) => m.t === t && resolve(m)));
    return { worker, next };
  });
}

// The pool's open and waiting connections each second; the most seen is what is reported.
function watchPool() {
  const seen = { clients: 0, waiting: 0 };
  const read = (text, name) => Number(new RegExp(`^${name} (\\S+)`, 'm').exec(text)?.[1] ?? 0);
  const timer = setInterval(async () => {
    const text = await fetch(`${BASE}/metrics`).then(
      (r) => r.text(),
      () => '',
    );
    seen.clients = Math.max(seen.clients, read(text, 'smg_db_pool_clients'));
    seen.waiting = Math.max(seen.waiting, read(text, 'smg_db_pool_waiting'));
  }, 1_000);
  return () => {
    clearInterval(timer);
    return seen;
  };
}

// Until the round ended (solved), or PLAY_S after its opening, then the host ends it.
async function untilEnded(host, roundId, opensAt) {
  for (;;) {
    const s = await call(host, 'GET', `/rounds/${roundId}/state`);
    if (s?.status === 'ended') return s;
    if (Date.now() > opensAt + PLAY_S * 1_000)
      await call(host, 'POST', `/rounds/${roundId}/end`, {});
    await wait(1_000);
  }
}

async function main() {
  if (!['safecracker', 'bomb-defusal', 'seasonal-target'].includes(GAME))
    throw new Error(`unknown game ${String(GAME)}`);
  const host = await signIn('host');
  let match;
  let workers = [];
  try {
    const clients = await storm.signInLoad(0, PLAYERS + SPECTATORS);
    const [players, spectators] = [clients.slice(0, PLAYERS), clients.slice(PLAYERS)];
    match = await storm.joinedMatch(host, players, `load ${GAME} ${String(PLAYERS)}`, GAME);
    workers = startWorkers(players, spectators, match.code);
    await storm.connectWorkers(workers);
    const metrics = sampleServer();
    const stopPool = watchPool();
    const created = await call(host, 'POST', `/matches/${match.code}/rounds`, {
      ...ROUND,
      startNow: true,
    });
    if (created?.id === undefined) throw new Error('the round was not created');
    const { opensAt } = await call(host, 'GET', `/rounds/${created.id}/state`);
    for (const w of workers) w.worker.postMessage({ t: 'play', roundId: created.id, opensAt });
    const ended = await untilEnded(host, created.id, opensAt);
    await wait(3_000);
    const pool = stopPool();
    const proof = await call(host, 'GET', `/rounds/${created.id}/verify`);
    const endReason = proof?.events?.find((e) => e.type === 'RoundEnded')?.reason ?? null;
    const server = await metrics.stop();
    const results = await Promise.all(
      workers.map((w) => (w.worker.postMessage({ t: 'stop' }), w.next('record'))),
    );
    const records = results.map((r) => r.record);
    const refused = {};
    for (const r of records)
      for (const [k, n] of Object.entries(r.refused)) refused[k] = (refused[k] ?? 0) + n;
    const summary = {
      game: GAME,
      players: PLAYERS,
      spectators: SPECTATORS,
      roundS: Math.round(((ended.endedAt ?? Date.now()) - opensAt) / 1000),
      endReason,
      ackMs: latencies(records.flatMap((r) => r.ack)),
      endSeenMs: latencies(records.flatMap((r) => r.endSeen)),
      endSeenBy: records.reduce((n, r) => n + r.endSeen.length, 0),
      sockets: PLAYERS + SPECTATORS,
      refused,
      pool,
      server,
      driverBusiestWorker: Math.max(...results.map((r) => r.busy)).toFixed(2),
      socketProblems: results.reduce((a, r) => a + r.problems.socket, 0),
      problems: problemSummary(),
    };
    const text = JSON.stringify(summary, null, 2);
    console.log(text);
    if (OUT !== null) writeFileSync(OUT, `${text}\n`);
  } finally {
    for (const w of workers) await w.worker.terminate();
    if (match !== undefined)
      await call(host, 'POST', `/matches/${match.code}/abort`, { reason: 'load check done' });
    await storm.deleteLoadAccounts();
  }
}

runLoad(main);
