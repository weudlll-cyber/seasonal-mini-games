/**
 * @file   games/seasonal-target/src/views.test.ts
 * @module games/seasonal-target
 * @brief  Views per visibility and mode, Frost, the sentinel check, the closest miss.
 *
 * Responsibility: others' guesses as who, when and heat only, the heat only under `full` in
 *                 shared mode, never a tile in any view, room line or ranking row during the
 *                 round (O213 M5); the ranking by the hottest heat; Frost holds answers,
 *                 comments and heat; the
 *                 spectator sees the shared area and quarter but never an individual one; no
 *                 player or spectator view, room event or rejection of a running round holds a
 *                 target, in both modes, while the result does; every view fits its schema;
 *                 fallen cells outside an area drop out of view; the closest miss by squared
 *                 distance, the earlier on a tie, touching or not, none without another
 *                 player's wrong guess or a winner.
 * Depends on:     vitest, fast-check, ./conformance, ./fakes, ./module, ./views
 * Spec:           docs/spec/02d-game-seasonal-target.md §6, §9, §10; docs/spec/05-security-threat-model.md §3.1
 */
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { stConformance } from './conformance.js';
import { input, Table, targets } from './fakes.js';
import { seasonalTarget } from './module.js';
import { closestMiss, type PlayerView, type SpectatorView } from './views.js';

const ALL = { releasedBefore: Infinity };
const { views, viewSchemas } = seasonalTarget;

function sharedTable(config = {}) {
  const inp = input('shared', ['a', 'b', 'c'], config);
  return new Table(targets(inp, [{ x: 12, y: 10 }]), inp);
}

const playerView = (t: Table, id: string, ctx = ALL) =>
  views.player(t.state, id, ctx) as PlayerView;

// The keys of another player's guess in a running round's view: never a tile (O213 M5).
const SEEN_KEYS = ['heat', 'held', 'playerId', 'receiveSeq', 'receivedAt'];

// The room's lines of a decision (none for a refusal).
const roomLines = (d: ReturnType<Table['play']>) =>
  d.ok ? d.events.filter((e) => e.audience === 'room').map((e) => e.event) : [];

describe('visibility', () => {
  it("shows others a guess's heat under full alone, never its tile or answer", () => {
    for (const [visibility, heat] of [
      ['own', null],
      ['numbers', null],
      ['full', 'cold'],
    ] as const) {
      const t = sharedTable({ feedbackVisibility: visibility });
      const lines = roomLines(t.play('a', { x: 4, y: 14 }));
      const seen = playerView(t, 'b').log[0];
      expect(Object.keys(seen ?? {}).sort()).toEqual(SEEN_KEYS);
      expect(seen?.heat).toBe(heat);
      expect((views.spectator(t.state, ALL) as SpectatorView).log[0]?.heat).toBe(heat);
      // The room's line carries the heat alone, under full only.
      expect(lines).toEqual([
        {
          type: 'GuessFed',
          playerId: 'a',
          guesses: 1,
          ...(heat === null ? {} : { heat }),
        },
      ]);
      // The default answer mode (O53): the tile's tier only (O45).
      expect(playerView(t, 'a').guesses[0]?.feedback).toEqual({ kind: 'closeness', tier: 'cold' });
      expect(viewSchemas.player.safeParse(playerView(t, 'b')).success).toBe(true);
    }
  });

  it('shows no heat in individual mode, to players or spectators', () => {
    const inp = input('individual', ['a', 'b']);
    const t = new Table(
      targets(inp, [
        { x: 3, y: 3 },
        { x: 18, y: 18 },
      ]),
      inp,
    );
    t.play('a', { x: 4, y: 14 });
    expect(playerView(t, 'b').log[0]).toMatchObject({ heat: null });
    const spec = views.spectator(t.state, ALL) as SpectatorView;
    expect(spec.log[0]).toMatchObject({ heat: null });
  });

  it('holds answers, comments and heat under Frost', () => {
    const t = sharedTable();
    t.play('a', { x: 4, y: 14 }, 5_000);
    const held = { releasedBefore: 5_000 };
    expect(playerView(t, 'a', held).guesses[0]).toMatchObject({ feedback: null, comment: null });
    expect(playerView(t, 'b', held).log[0]).toMatchObject({ heat: null, held: true });
  });
});

// O213 M5: the ranking keeps each player's hottest heat, the viewer's own row too, no tile.
describe('the ranking', () => {
  it('ranks by the hottest heat without a tile', () => {
    const t = sharedTable();
    t.play('a', { x: 4, y: 14 });
    t.play('b', { x: 11, y: 10 });
    const { rows, own } = playerView(t, 'a').ranking;
    expect(rows.map((r) => [r.playerId, r.best?.heat])).toEqual([
      ['b', 'justMissed'],
      ['a', 'cold'],
      ['c', undefined],
    ]);
    expect(Object.keys(own?.best ?? {}).sort()).toEqual(['heat', 'receiveSeq']);
  });
});

// O213 M5: no player or spectator view and no room line of a running round carries another
// player's tile, in any visibility or mode (the views name a tile only as {x, y}).
describe("no other player's tile reaches a running round", () => {
  const visibility = fc.constantFrom('own', 'numbers', 'full');
  const tile = fc.record({
    x: fc.integer({ min: 1, max: 20 }),
    y: fc.integer({ min: 1, max: 20 }),
  });
  it('holds for every viewer', async () => {
    await fc.assert(
      fc.property(visibility, fc.array(tile, { maxLength: 12 }), (v, tiles) => {
        const t = sharedTable({ feedbackVisibility: v });
        const lines: unknown[] = [];
        for (const [k, c] of tiles.entries()) {
          lines.push(...roomLines(t.play(['a', 'b', 'c'][k % 3] ?? 'a', c)));
        }
        const spec = views.spectator(t.state, ALL) as SpectatorView;
        const shown = ['a', 'b', 'c'].map((id) => {
          const own = playerView(t, id);
          return [own.log, own.ranking];
        });
        expect(JSON.stringify([lines, spec.log, spec.ranking, shown])).not.toContain('"x":');
      }),
      { numRuns: 100 },
    );
  });
});

describe('areas, quarters and fallen cells', () => {
  it('gives the spectator the shared area and quarter but never an individual one', () => {
    const inp = input('individual', ['a', 'b']);
    const t = new Table(
      targets(inp, [
        { x: 3, y: 3 },
        { x: 18, y: 18 },
      ]),
      inp,
    );
    t.fold(seasonalTarget.specials?.springHerald?.(t.state, t.ctx) ?? []);
    t.fold(seasonalTarget.specials?.halving?.(t.state, t.ctx, 1) ?? []);
    const spec = views.spectator(t.state, ALL) as SpectatorView;
    expect(spec).toMatchObject({ area: null, hint: null, areaSize: { width: 10, height: 20 } });
    expect(playerView(t, 'a').hint?.map((q) => q.name)).toContain('north-west');
    expect(playerView(t, 'b').hint?.map((q) => q.name)).toContain('south-east');
    expect(viewSchemas.spectator.safeParse(spec).success).toBe(true);
    // A viewer outside the roster gets the round's area and no hint.
    expect(playerView(t, 'zz')).toMatchObject({ hint: null, area: t.state.area });
  });

  it('drops fallen cells outside the area out of view', () => {
    const t = sharedTable();
    const area = { left: 6, right: 15, top: 1, bottom: 20 };
    t.fold([
      {
        audience: 'room',
        event: {
          type: 'CellsFell',
          index: 1,
          cells: [
            { x: 2, y: 2 },
            { x: 12, y: 2 },
          ],
        },
      },
      {
        audience: 'room',
        event: { type: 'AreaHalved', index: 1, playerId: null, area, width: 10, height: 20 },
      },
    ]);
    expect(playerView(t, 'a').fallen).toEqual([{ x: 12, y: 2 }]);
    expect((views.spectator(t.state, ALL) as SpectatorView).area).toEqual(area);
    expect(t.state.fallen).toHaveLength(2);
  });
});

// The sentinel check (P2) on the game's own kit, with specials folded in as well.
describe('no target reaches a running round', () => {
  for (const mode of ['shared', 'individual'] as const) {
    it(`holds in ${mode} mode`, async () => {
      await fc.assert(
        fc.property(fc.array(fc.integer(), { maxLength: 30 }), (ns) => {
          const inp = stConformance.input(mode, ['p1', 'p2', 'p3']);
          const { secrets, marks } = stConformance.sentinels(inp);
          const t = new Table(secrets, inp);
          const out: unknown[] = [];
          out.push(t.fold(seasonalTarget.specials?.springHerald?.(t.state, t.ctx) ?? []));
          for (const [k, n] of ns.entries()) {
            out.push(t.play(`p${String(1 + (k % 3))}`, stConformance.action(n).value));
          }
          out.push(t.fold(seasonalTarget.specials?.halving?.(t.state, t.ctx, 1) ?? []));
          out.push(views.spectator(t.state, ALL));
          for (const id of ['p1', 'p2', 'p3']) out.push(views.player(t.state, id, ALL));
          const text = JSON.stringify(out);
          expect(marks.filter((m) => text.includes(m))).toEqual([]);
          const result = JSON.stringify(views.result(t.state, secrets));
          expect(marks.every((m) => result.includes(m))).toBe(true);
          expect(viewSchemas.result.safeParse(views.result(t.state, secrets)).success).toBe(true);
        }),
        { numRuns: 100 },
      );
    });
  }
});

describe('closest miss', () => {
  it('is the nearest wrong guess of another player, the earlier on a tie', () => {
    const t = sharedTable();
    t.play('a', { x: 9, y: 10 });
    t.play('b', { x: 15, y: 10 });
    t.play('c', { x: 12, y: 10 });
    expect(closestMiss(t.state, { x: 12, y: 10 })).toEqual({
      playerId: 'a',
      value: { x: 9, y: 10 },
      distance: 3,
      touching: false,
    });
  });

  it('says touching for a neighbour; the closest guess without a winner (T145)', () => {
    const t = sharedTable();
    t.play('a', { x: 13, y: 11 });
    expect(closestMiss(t.state, { x: 12, y: 10 })).toMatchObject({ playerId: 'a', touching: true });
    t.play('b', { x: 12, y: 10 });
    expect(closestMiss(t.state, { x: 12, y: 10 })).toMatchObject({ touching: true, distance: 1 });
    const alone = sharedTable();
    alone.play('a', { x: 1, y: 1 });
    alone.play('a', { x: 12, y: 10 });
    expect(closestMiss(alone.state, { x: 12, y: 10 })).toBeNull();
  });

  it('is in the shared result only', () => {
    const inp = input('individual', ['a', 'b']);
    const t = new Table(
      targets(inp, [
        { x: 3, y: 3 },
        { x: 18, y: 18 },
      ]),
      inp,
    );
    t.play('a', { x: 3, y: 3 });
    expect(views.result(t.state, t.secrets)).toMatchObject({
      target: null,
      targets: { a: { x: 3, y: 3 }, b: { x: 18, y: 18 } },
      closestMiss: null,
    });
  });

  it('names the round answer mode, so a round without a guess still shows its legend (S20-2)', () => {
    const t = sharedTable();
    expect(views.result(t.state, t.secrets)).toMatchObject({ feedbackMode: t.state.feedbackMode });
    expect(viewSchemas.result.safeParse(views.result(t.state, t.secrets)).success).toBe(true);
  });
});
