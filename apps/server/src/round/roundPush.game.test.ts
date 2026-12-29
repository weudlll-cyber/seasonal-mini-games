/**
 * @file   apps/server/src/round/roundPush.game.test.ts
 * @module server/round
 * @brief  A real game's round: the held view equals a state answer after every push.
 *
 * Responsibility: live-loads note section 11 with Guess the Number's own views (the engine's log,
 *                 board and own guesses, which differ between a spectator and a player): a page
 *                 that loaded a state answer and applied every push of the room (spectator) and
 *                 of its own channel (player) holds what a fresh state answer of the same
 *                 viewer shows, through guesses of both players and the round's end, where the
 *                 spectator's push is the whole result once.
 * Depends on:     vitest, @smg-game/registry, @smg/application, @smg/contracts, ./roundPush, ./views
 * Spec:           docs/notes/live-loads.md section 11; docs/spec/02-game-guess-the-number.md §11
 */
import { chooseRoundSettings, RoundSession } from '@smg/application';
import { applyView, frameStep, type ViewPush } from '@smg/contracts';
import { GAMES } from '@smg-game/registry';
import { describe, expect, it } from 'vitest';

import { RoundPush } from './roundPush.js';
import { roundView } from './views.js';

interface Held {
  view: Record<string, unknown>;
  n: number;
}
type Run = (cmd: Record<string, unknown>) => { ok: boolean };
interface Table {
  readonly run: Run;
  readonly viewOf: (key: string | null) => Record<string, unknown>;
}

// A round of Guess the Number with players a and b, opened.
function table(): Table {
  const entry = GAMES.find((g) => g.id === 'guess-the-number');
  if (entry === undefined) throw new Error('no Guess the Number');
  return entry.use((game) => {
    const settings = chooseRoundSettings(game.module, {}, { 'round.countdownS': 3 });
    const { session } = RoundSession.create(game.module, {
      roundId: 'r1',
      settings,
      season: 'autumn',
      seed: new Uint8Array(32).fill(3),
    });
    let seq = 1;
    const run: Run = (cmd) => {
      const r = session.handle(cmd as never);
      seq += r.events.length;
      return r.reply;
    };
    const viewOf = (key: string | null) =>
      roundView(session, game.module.views, { key, now: 10_000 }, seq) as Record<string, unknown>;
    const roster = [
      { playerId: 'a', team: null },
      { playerId: 'b', team: null },
    ];
    run({ type: 'startCountdown', at: 0, roster, minPlayers: 1 });
    run({ type: 'open', at: 3_000 });
    return { run, viewOf };
  });
}

// The held view after one push: it must be the next frame and equal a fresh answer.
function take(h: Held, epoch: string, frame: { n: number; view: ViewPush }, fresh: unknown): void {
  expect(frameStep({ e: epoch, n: h.n }, { e: epoch, n: frame.n })).toBe('apply');
  h.view = applyView(h.view, frame.view);
  h.n = frame.n;
  expect(h.view).toEqual(JSON.parse(JSON.stringify(fresh)));
}

const GUESSES: [string, number][] = [
  ['a', 10],
  ['b', 20],
  ['a', 30],
  ['b', 40],
  ['b', 50],
];

describe('a real round pushed to a spectator and a player', () => {
  it('keeps both equal to their state answers through guesses and the end', () => {
    const { run, viewOf } = table();
    const push = new RoundPush();
    const none = new Map<string, string>();
    const room: Held = { view: viewOf(null), n: 0 };
    const own: Held = { view: viewOf('a'), n: 0 };
    let at = 3_000;
    for (const [playerId, value] of GUESSES) {
      at += 20_000;
      const reply = run({ type: 'guess', playerId, receivedAt: at, action: { value } });
      expect(reply.ok).toBe(true);
      take(room, push.epoch, push.nextRoom(viewOf(null), none), viewOf(null));
      const mine = push.nextOwn('a', viewOf('a'), false, none);
      if (mine?.view === undefined) throw new Error('no own push');
      take(own, push.epoch, { n: mine.n, view: mine.view }, viewOf('a'));
    }
    // The game's view differs between the two viewers: the room's push is not the player's.
    expect(room.view.game).not.toEqual(own.view.game);
    run({ type: 'end', at: at + 20_000, reason: 'host' });
    const end = push.nextRoom(viewOf(null), none);
    expect(end.view.full).toBe(true);
    take(room, push.epoch, end, viewOf(null));
    expect(push.nextOwn('a', viewOf('a'), false, none)).toBeNull();
    expect(room.view.role).toBe('result');
  });
});
