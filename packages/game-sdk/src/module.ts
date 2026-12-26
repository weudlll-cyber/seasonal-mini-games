/**
 * @file   packages/game-sdk/src/module.ts
 * @module game-sdk
 * @brief  The game-module contract: what a game gives the platform and what it gets back.
 *
 * Responsibility: the types of 04 §4 as built: round input, the ordered player action, the
 *                 step context, decisions with routed events and outcome signals, views and
 *                 their schemas. Secrets are their own value (`Sec`), derived from the round
 *                 randomness and never part of the state, so snapshots and views of state can
 *                 never hold one (05 §3). Checks a game owns run in `validate`, before the
 *                 platform's cooldown check (02 §5.1 order; DECISIONS T29). An accepted
 *                 decision may lengthen the guesser's cooldown (`extraCooldownMs`, T120).
 *                 A `phased` game (04 §4.8) has no cooldown and gives its plan and its own
 *                 result rule in `phased` instead (./phased). After the end a game may name
 *                 each player's best guess (`closest`, O110) for the result's "Closest to
 *                 winning".
 * Depends on:     zod (schemas), ./phased, ./random, ./settings
 * Used by:        ./index, packages/domain (round engine), games/*
 * Spec:           docs/spec/04-software-architecture.md §4, §4.8; docs/spec/02-game-guess-the-number.md §5.1
 */
import type { ZodType } from 'zod';

import type { PhasedHooks } from './phased.js';
import type { RoundRng } from './random.js';
import type { SettingDef, SettingIssue, SettingValue } from './settings.js';

export type SecretMode = 'shared' | 'individual';
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export interface GameMeta {
  // URL- and DB-safe, never reused.
  readonly id: string;
  readonly name: string;
  readonly contractVersion: 1;
  // 'cooldown': the guess games (04 §4.3); 'phased': fixed phases, no cooldown (04 §4.8).
  readonly timing: 'cooldown' | 'phased';
  // A phased game may have none: its rounds are stored as 'shared'.
  readonly secretModes: readonly SecretMode[];
  // Supports season teams (shared mode).
  readonly teams: boolean;
  // False: the game's rounds show no season, neither in the round bar, on the intro, in the
  // host form nor in the Quick Test; a round still stores one (owner decision O93). Absent: the
  // season shows, as in every guess game.
  readonly seasons?: false;
  // 'below': on a desktop the match chat is docked under the round view and the result, full
  // width, and the round bar has no Chat button; on a phone a bottom bar opens it as a sheet
  // (owner decision O97). Absent: the chat is a panel from the round bar, as in every guess game.
  readonly chatDock?: 'below';
  // With the chat docked below, the phone's bar: 'line', one line (the newest message and the
  // unread count) whose tap opens the whole chat with its field as a sheet (owner decision
  // O109). Absent: the bar holds the room's own field too, the sheet the messages only (T363).
  readonly chatBar?: 'line';
  // 'shared-by-name': equal match totals share a place, and a place lists its players by
  // display name; round wins and the earliest win do not count (owner decision O100). Absent:
  // equal points are ordered by round wins, then by the earliest win, as in every guess game.
  readonly standingsTies?: 'shared-by-name';
}

// The game's own keys of its settings document, and how frozen values become its config.
export interface GameSettings<Cfg> {
  readonly defs: readonly SettingDef[];
  readonly read: (values: Readonly<Record<string, SettingValue>>) => Cfg;
  // A rule across keys (e.g. a range at least 10 wide); null when the values fit. It may name
  // the setting its sentence belongs under (`SettingIssue`, DECISIONS T335).
  readonly problem: (cfg: Cfg) => string | SettingIssue | null;
  // False when this round's values rule out a halving round; the round then runs as a
  // normal season round (Guess The Number with a hidden range, DECISIONS T55).
  readonly halvingAllowed?: (cfg: Cfg) => boolean;
}

export interface RosterPlayer {
  readonly playerId: string;
  readonly team: string | null;
}

// What the platform hands a game when the roster is frozen (04 §4.1).
export interface RoundInput<Cfg> {
  readonly roundId: string;
  readonly roster: readonly RosterPlayer[];
  readonly secretMode: SecretMode;
  readonly season: Season;
  readonly halving: boolean;
  readonly config: Cfg;
}

// A validated, ordered player action, after every platform check (04 §4.1).
export interface PlayerAction<A> {
  readonly playerId: string;
  readonly receiveSeq: number;
  readonly receivedAt: number;
  readonly action: A;
}

export interface GameCtx<Sec> {
  // Server-clock milliseconds of this step.
  readonly now: number;
  // The cooldown in force for this step (Heatwave changes it).
  readonly cooldownMs: number;
  readonly secrets: Sec;
  readonly rng: RoundRng;
}

export type Audience = 'room' | 'host' | `player:${string}`;

export interface Emitted<E> {
  readonly event: E;
  readonly audience: Audience;
  // An answer to a guess: Frost holds it back (04 §4.4).
  readonly feedback?: boolean;
}

export type Signal =
  | { readonly type: 'Solved'; readonly playerId: string }
  | { readonly type: 'RoundShouldEnd'; readonly reason: string };

export type Decision<E> =
  | {
      readonly ok: true;
      readonly events: readonly Emitted<E>[];
      readonly signals: readonly Signal[];
      // Added to this player's cooldown after this action (Bomb Defusal's explosion, O40;
      // DECISIONS T120); the platform computes and records the end.
      readonly extraCooldownMs?: number;
    }
  | { readonly ok: false; readonly code: string };

// What views may show of answers: feedback of guesses received after `releasedBefore` is
// still held by Frost and must not appear (09 §6 "Frost early read").
export interface ViewCtx {
  readonly releasedBefore: number;
}

export interface GameViews<S, Sec> {
  readonly player: (state: S, playerId: string, ctx: ViewCtx) => unknown;
  readonly spectator: (state: S, ctx: ViewCtx) => unknown;
  // Only after the round has ended: the one view that shows secrets.
  readonly result: (state: S, secrets: Sec) => unknown;
}

// The specials a game implements (04 §4.4). One call is one firing; every random choice
// comes from `ctx.rng` under the special's label (04 §5.4). An empty list from `leafFall` or
// `halving` means the special has run its course in this round. A fall gets `releasedBefore`
// as views do: answers to guesses received at or after it are still held by Frost, so a fall
// that narrows by public answers must not count them yet (O37).
export interface SpecialHooks<S, E, Sec> {
  readonly springHerald: (state: S, ctx: GameCtx<Sec>) => readonly Emitted<E>[];
  readonly leafFall: (
    state: S,
    ctx: GameCtx<Sec>,
    fall: { readonly index: number; readonly count: number; readonly releasedBefore: number },
  ) => readonly Emitted<E>[];
  readonly halving: (state: S, ctx: GameCtx<Sec>, index: number) => readonly Emitted<E>[];
}

export interface GameModule<S, A, E, Cfg, Sec> {
  readonly meta: GameMeta;
  readonly settings: GameSettings<Cfg>;
  readonly actionSchema: ZodType<A>;
  readonly deriveSecrets: (input: RoundInput<Cfg>, rng: RoundRng) => Sec;
  readonly createRound: (input: RoundInput<Cfg>) => S;
  // The game's own acceptance checks; a rejection code, or null to go on.
  readonly validate: (state: S, playerId: string, action: A) => string | null;
  readonly decide: (state: S, act: PlayerAction<A>, ctx: GameCtx<Sec>) => Decision<E>;
  readonly evolve: (state: S, event: E) => S;
  readonly views: GameViews<S, Sec>;
  readonly viewSchemas: {
    readonly player: ZodType;
    readonly spectator: ZodType;
    readonly result: ZodType;
  };
  // A season whose special the game does not implement runs without it (04 §4.4).
  readonly specials?: Partial<SpecialHooks<S, E, Sec>>;
  // Present exactly when meta.timing is 'phased' (04 §4.8).
  readonly phased?: PhasedHooks<S, A, Cfg>;
  // The secret in a few words for the chat's round-end line ("the number was 42", O32), from
  // the result view and the winner's key; null, or no hook, names no value.
  readonly reveal?: (result: unknown, winner: string | null) => string | null;
  // The game's words for finding the secret in the chat's round-end line ("Round 4: Walter hit
  // the target first", O137), the same as its web text's `found`; no value, "found it".
  readonly found?: string;
  // Each player's best guess with a guess (O110), only after the end: it takes the secrets.
  // The platform orders them (the placed players first, by place; then by distance); no hook,
  // and the result shows every player's guesses in full instead (T150).
  readonly closest?: (state: S, secrets: Sec) => readonly BestGuess[];
}

// One player's best guess of an ended round, for the result's "Closest to winning" (owner
// decision O110): its place among the player's guesses (the result view lists them in this
// order), its distance in the game's own measure (0: it solved; smaller is closer) and its
// receive sequence, which orders equal ones (the earlier first).
export interface BestGuess {
  readonly playerId: string;
  readonly index: number;
  readonly distance: number;
  readonly receiveSeq: number;
}

// What a game gives the platform's conformance suite (04 §4.5, 09 §2): a round input, secrets
// with marks that must appear in no view or event of a running round, and actions from
// integers (none of which may hit or neighbour a secret, so no answer reveals one). `solve`,
// for a game with individual secrets, is the action that solves a player's own one: a solved
// player may then see their own mark, but no other (O25).
export interface ConformanceKit<A, Cfg, Sec> {
  readonly input: (mode: SecretMode, playerIds: readonly string[]) => RoundInput<Cfg>;
  readonly sentinels: (input: RoundInput<Cfg>) => { secrets: Sec; marks: readonly string[] };
  readonly action: (n: number) => A;
  readonly solve?: (secrets: Sec, playerId: string) => A;
}

// The next action of a development bot (Quick Test, 09 §5) from its own player view, or
// null when it has nothing to do; `pick(n)` is a uniform integer in [0, n).
export type DevBot<A> = (playerView: unknown, pick: (n: number) => number) => A | null;

// A development bot's pre-picks for a phased game's match (Quick Test, 09 §4.2), or null for a
// bot that plays in person; `pick(n)` is the bot's seeded uniform integer in [0, n).
export type DevPrefs = (pick: (n: number) => number, rounds: number) => unknown;

// One registry line: a module, its conformance kit and its development bot.
export interface GameEntry<S, A, E, Cfg, Sec> {
  readonly module: GameModule<S, A, E, Cfg, Sec>;
  readonly conformance: ConformanceKit<A, Cfg, Sec>;
  readonly devBot: DevBot<A>;
  // A phased game with prefs: some development bots fix their picks in advance.
  readonly devPrefs?: DevPrefs;
}
