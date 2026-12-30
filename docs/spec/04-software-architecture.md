# 04 — Software Architecture

> Part of the Seasonal Mini Games specification. Index: [README](README.md). Bingo references: see [README](README.md) §2.

## 1. Architectural drivers (what is different from Bingo)

| Driver | Consequence |
|---|---|
| Several games on one platform, added one by one | A **game-module contract** (§4) separates platform from games. A new game is a new package plus one registry line, and never a platform change. |
| "First received wins" (owner, decision 4) | Every round has **one ordered queue** on one instance (§5.2). Order is assigned there and nowhere else. |
| Per-player cooldown, no global tick (owner, decision 3) | Cooldown is a **check** on a stored end time, not a timer (§5.5). There is nothing to tick. |
| High-frequency player input | Guesses are the hot path. Every player may send one every 3 s, and with a shared secret every guess must go through the round's order. Persistence uses group commit (§5.3). |
| Secrets must not leak | Views are produced by the game module per viewer. A platform test checks every view of every module for secrets (§4.5, [09](09-testing-strategy.md) §3). |
| Everything else as Bingo | Modular monolith, hexagonal layers, server-authoritative, configurable without code, standalone and embeddable (Bingo 02 §1). |

## 2. Adopted from Bingo

### 2.1 Adopted sections

Each row is built as Bingo specifies, with the names of §2.2. "Difference" lists everything that is not as in Bingo.

| Topic | Bingo reference | Difference here |
|---|---|---|
| Modular monolith, one Node.js process, stateless apart from the database | Bingo 02 §1 | None. |
| System context (Caddy → app → PostgreSQL, optional SMTP and Web Push) | Bingo 02 §2 | The app is `smg-server`. The Seasonal Entertainment website signs in through `jwt-handoff` (Bingo D3), so the diagram's "OIDC" for the website does not apply. The website is also the source of the In Season feed ([07](07-integration.md) §5). |
| Hexagonal layers and the dependency rule, enforced by lint | Bingo 02 §3 | Adds `packages/game-sdk` and `games/*` (§3). |
| Bounded contexts communicating through domain events on an in-process bus | Bingo 02 §4 | No bus is built: the contexts subscribe to the round's committed batches (§6). "Match" becomes **Match & Round** (§6). "Configuration" holds settings documents and per-game settings instead of rulesets and patterns. |
| Functional core: commands → `decide(state, command, ctx) → events`, `evolve(state, event) → state` | Bingo 02 §5.1 | The command set is in §5.1. Game modules use the same pattern (§4). |
| Event log + snapshots, recovery on restart | Bingo 02 §5.2 | The log is per **round** (`round_events`), with snapshots every 200 events. Acknowledgements wait for group commit (§5.3). |
| DB-backed scheduler (`scheduled_actions`, `FOR UPDATE SKIP LOCKED`, leases) | Bingo 02 §5.3 | Polls every 100 ms (`SMG_SCHEDULER_POLL_MS`) from the server's start. Precision target: a special fires within 150 ms of its due time (p95). |
| Per-match command serialization | Bingo 02 §5.4 | It is per **round**, and guesses go **through** the queue. Bingo's off-the-aggregate mark path does not apply (§5.2). |
| Configuration model: typed settings documents, versioned, audited, defaults in `contracts`, min/max per key | Bingo 02 §6 | No rulesets. Per-game settings documents and round settings frozen per round ([08](08-admin-settings.md)). |
| Cross-cutting: zod at every boundary, `Result` errors and RFC 9457, `Clock` port, `SecureRandom` port, Pino logging, English strings files, UUIDv7 IDs and short public codes | Bingo 02 §7 | The per-match `Drbg` becomes a per-round DRBG (§5.4). |
| Scale path (Redis adapter, several instances, Kubernetes) | Bingo 02 §8, Bingo 06 §9 | Step 1 also routes all sockets of a match to the instance that holds its round lease (§5.6). |
| Technology decisions (TypeScript strict, Node.js 22, Fastify 5, Socket.IO 4, PostgreSQL 17, `pg` with parameterized SQL and the own migrator, React 19 + Vite, TanStack Query, Zustand, CSS Modules with tokens, Motion, Pino, `@prometheus-io/client` (prom-client's successor), Vitest, fast-check, Testcontainers, Playwright, pnpm workspaces, GitHub Actions, Docker multi-stage non-root) | Bingo 02 §9 | Load testing uses a Node.js driver as Bingo actually built (`load/drawLatency.mjs`), not k6 (DECISIONS T9). |
| Security architecture | Bingo 03 | See [05](05-security-threat-model.md) §1 for what is adopted and what is new. |
| Database conventions, identity and configuration tables, audit log | Bingo 04 §1, §3.1, §3.2, §3.6 | See [06](06-data-model-api-realtime.md) §1. |
| API conventions, auth and profile routes, admin route layout | Bingo 05 §1, §2.1, §2.2, §3 | See [06](06-data-model-api-realtime.md) §3. |
| Realtime transport, handshake, rooms, envelope, limits, observability | Bingo 06 §1–§4, §8, §10 | See [06](06-data-model-api-realtime.md) §4. |
| Integration: identity adapters, embedding, chat providers, webhooks, public read API | Bingo 07 | See [07](07-integration.md). |
| DevOps: environments, branching, CI jobs, containers, configuration, observability, patch policy, developer experience | Bingo 08 | See [10](10-repository-structure.md) §5. Ports differ (§4 there). |
| Deployment: single VPS with Compose, both install types, `sbr` CLI, backups, hardening | Bingo 09 | See [10](10-repository-structure.md) §6. |
| Repository structure, size rules, file header, naming, commits, review checklist, CLAUDE.md outline | Bingo 10 §1–§6 | See [10](10-repository-structure.md). |
| Admin panel principles (schema-driven forms, versions, confirm and step-up) | Bingo 11 §1 | See [08](08-admin-settings.md) §1. |
| Testing principles, pyramid, security tests, test data rules | Bingo 12 §1, §2, §6, §7 | See [09](09-testing-strategy.md). |
| Threat model method (STRIDE per boundary) and Bingo's threats T1–T28 | Bingo 13 | See [05](05-security-threat-model.md) §8. |

### 2.2 Names

| Bingo | Here |
|---|---|
| Package scope `@sbr/*` | `@smg/*` |
| Env prefix `SBR_` | `SMG_` |
| DB schema `sbr`, roles `sbr_app` / `sbr_migrator` / `sbr_readonly` | `smg`, `smg_app` / `smg_migrator` / `smg_readonly` |
| Cookies `__Host-sbr_session` / `__Secure-sbr_session` | `__Host-smg_session` / `__Secure-smg_session` |
| CLI `sbr`, install root `/opt/sbr`, config `/etc/sbr`, backups `/var/backups/sbr` | `smg`, `/opt/smg`, `/etc/smg`, `/var/backups/smg` |
| Compose projects `sbr-prod`, `sbr-staging`, `sbr-dev` | `smg-prod`, `smg-staging`, `smg-dev` |
| Base path on the website `/games/bingo` | `/games/mini-games` (DECISIONS T2) |
| Embed markup `data-sbr-embed`, postMessage `source: "sbr"`, types `sbr:*` | `data-smg-embed`, `source: "smg"`, `smg:*` |
| Website chat room slug `bingo` | `mini-games` |
| Metrics prefix `sbr_` | `smg_` |
| JWT audience `seasonal-bingo-royale` | `seasonal-mini-games` |

## 3. Layers

```
packages/game-sdk     The game-module contract (types) and pure helpers every game may use:
                      setting definitions, range arithmetic, view helpers. Free of node:crypto.
                      Its second entry @smg/game-sdk/crypto holds the DRBG and the commitment
                      for the platform (a game only receives a RoundRng). Depends only on zod.
packages/domain       Platform rules of a round: lifecycle, roster, cooldown, receive order,
                      placings, specials, inactivity, results; the league awards; the audit
                      chain. Pure.
packages/application  The round session (a round's state machine over a game module, its
                      settings and its verification), the settings service and the audit log
                      with their ports (SettingsStore, AuditLog). No framework imports. The
                      round actor, its batches and Frost are the server's (apps/server
                      src/round, §5).
packages/guess-engine The shared guess engine (§4.7, DECISIONS T117): secrets, guesses, feedback
                      events, closeness tiers and comments, Frost-aware views at the round's
                      visibility, the closest miss and the Leaf Fall candidate rule, for the games
                      that are "find the secret by guessing". Pure. Depends on game-sdk and zod.
packages/contracts    Zod schemas for every platform wire shape and settings document.
packages/ui           Shared React components and design tokens.
games/<game>/src      One game's rules, settings schema and views. Pure. Implements game-sdk.
games/<game>/web      That game's screen (React). Depends on game-sdk, ui and its own src.
games/registry        The list of installed game modules (package @smg-game/registry; src/ for
                      the server, web/ for the player client): the only place that names them.
                      Game packages are named @smg-game/<game> (DECISIONS T22).
apps/server           Adapters (Fastify, Socket.IO, Postgres, identity, scheduler, feed client) and
                      the composition root. Imports games/registry, never a game directly.
apps/web              Player client. Renders a game through games/registry (web entries).
apps/admin            Admin client (as Bingo). apps/embed-loader: embed.js (as Bingo).
```

**Dependency rule** (enforced with `eslint-plugin-boundaries`, as Bingo 02 §3):

- `game-sdk` ← `domain` ← `application` ← `apps/server`. `contracts` may be imported by `application`, `apps/*` and `games/*/web`.
- `games/<game>/src` may import `game-sdk`, `guess-engine` and zod only. `games/<game>/web` may import `game-sdk`, `ui`, React and its own `src`. `guess-engine` imports only `game-sdk` and zod; no platform package imports it.
- No platform package imports `games/<game>` directly. Only `apps/server` and `apps/web` import `games/registry` (its `src` and its `web` half respectively).
- No game imports another game. Code that guessing games share goes into `guess-engine` (§4.7); code every game may use goes into `game-sdk`.

## 4. The game-module contract

A game is one object that implements `GameModule` from `packages/game-sdk` (`packages/game-sdk/src/module.ts`). The shape below is the contract (DECISIONS T29). Any change to it is a spec change.

```ts
interface GameModule<S, A, E, Cfg, Sec> {
  meta: {
    id: string;                 // 'guess-the-number' — URL- and DB-safe, never reused
    name: string;               // 'Guess The Number'
    contractVersion: 1;         // the game-sdk contract version it implements
    timing: 'cooldown' | 'phased';  // §4.3; 'phased' for Seasonal Mind Games (§4.8)
    secretModes: ReadonlyArray<'shared' | 'individual'>;  // none: the round bar names no mode (T347)
    teams: boolean;             // supports season teams (shared mode)
    seasons?: false;            // false: the rounds show no season (Mind Games, O93); absent: shown
    chatDock?: 'below';         // the match chat docked under the round and the result (O97,
                                // O109: Mind Games and the three list games); absent: a panel
                                // from the round bar (Seasonal Target)
    chatBar?: 'line';           // with the dock, the phone's bar is one line whose tap opens the
                                // chat with its field (O109); absent: the bar holds the field (T363)
    standingsTies?: 'shared-by-name'; // equal totals share a place, listed by name (O100);
                                // absent: ties by round wins, then the earliest win (02 §9)
  };
  settings: {
    defs: SettingDef[];         // the game's own keys of document game.<id> (08 §3)
    read(values): Cfg;          // frozen values → the game's config
    problem(cfg: Cfg): string | SettingIssue | null;  // a rule across keys
    halvingAllowed?(cfg: Cfg): boolean;  // whether a halving round may use this config
  };
  actionSchema: ZodType<A>;     // the payload of one player action (a guess)
  deriveSecrets(input: RoundInput<Cfg>, rng: RoundRng): Sec;  // secrets are made here, never stored
  createRound(input: RoundInput<Cfg>): S;                     // state holds no secret
  validate(state: S, playerId: string, action: A): string | null; // the game's own checks
  decide(state: S, act: PlayerAction<A>, ctx: GameCtx<Sec>): Decision<E>;
  evolve(state: S, event: E): S;
  views: {
    player(state: S, playerId: string, ctx: ViewCtx): unknown; // zod-validated by viewSchemas.player
    spectator(state: S, ctx: ViewCtx): unknown;
    result(state: S, secrets: Sec): unknown;   // only after the round has ended
  };
  viewSchemas: { player: ZodType; spectator: ZodType; result: ZodType };
  specials?: Partial<SpecialHooks<S, E>>;      // §4.4, joins with the seasonal specials
  reveal?(result: unknown, winner: string | null): string | null; // the secret in words for the chat's round-end line (07 §2, owner decision 32)
  found?: string; // the game's words for finding the secret in that line ("hit the target", O137), as its GameText.found
  closest?(state: S, secrets: Sec): BestGuess[]; // after the end: each player's best guess (owner decision O110)
}
```

`closest` names, for the result's "Closest to winning" ([02](02-game-guess-the-number.md) §9, owner decision O110), each player's best guess with a guess: `{ playerId, index, distance, receiveSeq }`, its place among the player's guesses in the result view, its distance in the game's own measure (0: it solved; smaller is closer) and its receive number, which orders equal ones. The platform orders them (the placed players first, by place; then by distance; then the earlier guess), keeps ten, and sends `{ playerId, index, distance }` in the result view only (`RoundStateView.closest`); the game's web half words each row (`GameText.best`, §4.6). Without the hook the result shows every player's guesses in full instead (DECISIONS T150).

The registry lists each game as one entry `{ module, conformance, devBot }`, where `conformance` is the game's kit for the shared suite (§4.5): a round input, sentinel secrets and actions that never hit a secret; `devBot` picks a development bot's next action from that bot's own player view (Quick Test, DECISIONS T36).

### 4.1 What the platform gives a game

- `RoundInput`: round id, the frozen roster (player ids and teams), secret mode, the season, whether a halving round runs, and the game's own frozen config. The platform's round values (cooldown, countdown, points, …) are keys of every game's document as well, defined once in `packages/game-sdk/src/roundSettings.ts`.
- `RoundRng`: the round's deterministic generator (§5.4), separated by label. A game asks `rng.child('secret', playerId).intBetween(lo, hi)`, so it never sees the seed.
- `PlayerAction { playerId, receiveSeq, receivedAt, action: A }`: an ordered player action that passed every check (round open, on roster, not solved, the game's `validate`, cooldown over).
- `GameCtx`: `now` (the processing time), the cooldown in force, the round's `secrets` and `rng`.
- `ViewCtx`: `releasedBefore`. Answers to guesses received at or after it are still held by Frost and appear in no view.

### 4.2 What a game gives back

`Decision<E>` is `{ ok: true, events: Emitted<E>[], signals: Signal[], extraCooldownMs?: number } | { ok: false, code: string }`.

- `extraCooldownMs` lengthens this player's cooldown after this action by that many milliseconds on top of the round's cooldown (Seasonal Bomb Defusal's explosion, owner decision 40; DECISIONS T120). The platform still computes `cooldownEndsAt` and records it in `GuessAccepted`, so a replay needs no game call; the value comes from a frozen setting, so it is the same for every player. Frost does not delay it (the cooldown is never delayed, [03](03-seasonal-specials.md) §2.4).

- `events` are the game's own domain events, each with its `audience` (`room`, `player:<id>` or `host`) and optionally `feedback: true`, which makes the platform hold it back for Frost (§4.4). The platform appends them to the round's log, folds them with `evolve` and routes each to its audience.
- `signals` tell the platform about outcomes without the platform knowing the game:
  - `Solved { playerId }`: this action solved the player's secret.
  - `RoundShouldEnd { reason }`: for game-specific end conditions.
- Rejections come in the order of [02](02-game-guess-the-number.md) §5.1: the platform's codes for state, roster and solved (`ROUND_NOT_OPEN`, `ROUND_OVER`, `NOT_IN_ROUND`, `TIMED_OUT`, `ALREADY_SOLVED`), then the game's `validate` (for example `OUT_OF_RANGE`, `NUMBER_REMOVED`), then the platform's `COOLDOWN_ACTIVE`. `validate` is pure and gives no event. `decide` runs only for an action that passed all of them.

**Winning stays in the platform.**

- From the `Solved` signals and their receive order, the platform applies the owner's rules: in shared mode the first `Solved` wins and ends the round, and in individual mode solve order is placing order (owner, decisions 4 and 5).
- The inactivity limit is the platform's too: it times out a roster player without a guess, and a round ends once nobody is left or, in individual mode, once everyone still in has solved (owner, decision 71; [02](02-game-guess-the-number.md) §5.3).
- Every later game with these modes inherits the rules unchanged.
- A `phased` game has no Solved signals; its result comes from its own rule (§4.8).

### 4.3 Timing classes

- `cooldown`: the platform enforces the per-player cooldown of owner decision 3 (range 3–60 s, the same for all, no global tick) after the game's `validate` and before a `PlayerAction` reaches its `decide` (§4.2; a guess out of range during a cooldown is answered `OUT_OF_RANGE`, DECISIONS T29, T263). Heatwave and Frost apply automatically.
- `own`: for games designed as long-running (owner, decision 3). The game will declare its timers (`ownTimers`), and the platform schedules them. There is no cooldown, Heatwave or Frost. No v1 game uses this class, so it joins the contract with the first long-running game, as a contract change of its own (§4.6).
- `phased`: rounds with fixed phases that the game declares and the platform schedules and enforces; players act freely inside them, the room may see the round one delay late, and the game's own rule decides the result. No cooldown, Heatwave, Frost or inactivity limit. Specified in §4.8 and built for Seasonal Mind Games ([02e](02e-game-mind-games.md)); a long-running game may later build `own` on the same phase plan.

### 4.4 Specials

| Special | Implemented by | Contract |
|---|---|---|
| Heatwave | Platform | Changes the round's cooldown value. The game sees it only through `ctx`. |
| Frost | Platform | Delays delivery of events marked `feedback: true` by `winter.delayS`. Signals and order are not delayed ([03](03-seasonal-specials.md) §2.4). |
| Spring Herald | Game hook `springHerald(state, ctx) → Emitted<E>[]` | Returns one hint event per player (or one room event in shared mode). |
| Leaf Fall | Game hook `leafFall(state, ctx, { index, count, releasedBefore }) → Emitted<E>[]` | Removes `count` values that are no one's secret; an empty list ends the falls. `releasedBefore` is the views' Frost cut: answers to guesses received at or after it are not public yet (DECISIONS T112). |
| Halving | Game hook `halving(state, ctx, index) → Emitted<E>[]` | Halves the range around each secret; an empty list ends the halving. |

A season whose special the game does not implement still runs as a season round without a special. The host form says "This game has no Autumn special". The halving option is offered only for games that implement `halving`.

### 4.5 Rules every game module must pass

The platform runs one shared conformance test suite against every module in `games/registry` ([09](09-testing-strategy.md) §3, invariants P1–P6): determinism from the seed, no secret in any player or spectator view, views valid against `viewSchemas`, rejections free of side effects, `evolve` replay equal to live state, and special hooks that change the same things for every player.

### 4.6 Adding a game

1. Create `games/<game>/` with `src/` (module, settings defaults, tests) and `web/` (screens, strings). The web half gives
   - the player's main area and input row apart (the platform places them and puts its cooldown ring into the row),
   - the spectator and result panels,
   - the running round's layout (`GameWeb.layout`, required): `'board'` (the game's board in the stage, the info column beside it), `'split'` (Seasonal Mind Games' strip over the stage, 02e §11) or `'scene'` (the game's scene, [02](02-game-guess-the-number.md) §12.1); the platform has no layout of its own for a game that names none (the list stage of owner decision O109 is gone, O209),
   - and optionally its room (`GameWeb.room`, the class of its scene's room, @smg/ui `.smg-room`), in which "Before the round" stands ([02](02-game-guess-the-number.md) §2, O213 M3) and which is the result's ground, the result room with the podium and the game's reveal as its object (apps/web round/RoomResult, [02](02-game-guess-the-number.md) §9, O214 N5); a room's class sets its tokens, `--smg-scene-on-bg` among them for text on its ground (O214 N6); without one the waiting area stands on the kit's surface and the result is the kit's frame,
   - and optionally what stands behind the result's podium (`GameWeb.Stage`, the result panel's props and the platform's `podium`; drawn only where someone placed), which it places in its own backdrop ([02](02-game-guess-the-number.md) §9, O213 M4; Guess The Number's spotlights),
   - the rows of the round's one list (`GuessRow`s from its player or spectator view, and `FeedLine`s for its events), which the platform draws (owner decision 20; DECISIONS T62, T74),
   - and optionally the line about the best of the rest that the result page shows where the winning margin goes when there is none (`runnerUp`, owner decision 22; DECISIONS T77; a game with "Closest to winning" gives none, owner decision O111),
   - and optionally the round intro's line on the secret (`intro`, owner decision 36; DECISIONS T109),
   - and, with the module's `closest`, a row of "Closest to winning" in its words (`best(resultView, row)`: the guess as the list draws it, and how close it came, a solve in the game's own word; owner decision O110).
   - A `FeedLine` marked `special` is a special's own row, which the platform draws on the season's tint with its icon; the panels learn whether the round's special is on (`specialOn`), so a game can show a special's own parts only then (DECISIONS T115).
   - The player and spectator panels get the open round's end by its time limit (`endsAt`, server time; null without a limit or once the round is not open) and the server's time (`now`, corrected by the measured offset, [06](06-data-model-api-realtime.md) §4.1), so a game can draw the round's clock in its scene as the bar reads it (Bomb Defusal's timer, [02c](02c-game-bomb-defusal.md) §11.1); the game counts nothing with them.
   - A `GuessRow` whose guess is not a number gives it as `text` ("0427", "red, blue, green, white", "(12, 34)"), and an answer other than higher/lower as `answer` (`text`, a `tone` for its colour and optional `pegs`), which the platform draws in the same row, always with its words (DECISIONS T119).
   - A game whose special works differently from the platform's sentence words it itself (`GameText.specialRule(season)`, used on the intro screen and in the top bar's info note; DECISIONS T119).
   - A game with its own words for finding the secret gives them (`GameText.found`, "hit the target"): the result's headline and margin, the all-solved headline, a solve's row in the round's list, the already-solved refusal and a solved player's notice use them in place of the platform's "found it" and "found their number" (owner decisions O136, O137); the module's `found` gives the same words to the chat's round-end line. A board game's input drawn with `done` shows the board alone, read-only: the platform draws it so for a solved player in individual mode, beside the notice (T78, O136).
   - **Fitting the screen** (owner decision O111): the platform scales a game screen to the space it has with one mechanism (the shared kit's `useFitScale('mini-games', …)` since 2026-11-23, with its `afterFonts` option on the result screens and the start card). The screen's root names its fixed parts (`data-sk-fit-fixed`) and finds its box (the nearest that clips or scrolls); the scale, the largest value ≤ 1 at which the fixed parts fit (never below 0.6), is the CSS custom property `--fit` on the root, measured anew only when the box's size or the screen's content changes or web fonts finish loading (they swap in after the first paint and can wrap a line anew, DECISIONS T404), never in a loop (the kit fits again on a new size and, with its `afterFonts` option the result screens use, after web fonts load; the start card passes the same option, T425; only the result frame's count stays the game's, T423). A game's own CSS inside a scaled screen multiplies its type and spacing by `var(--fit, 1)`, each with its floor, the kit's `--sk-floor-text` (13 px), `--sk-floor-display` (24 px), `--sk-floor-row` (22 px) and `--sk-floor-target` (40 px touch targets on a phone) under `data-sk-game="mini-games"` on `#root`; at 1 nothing changes. **No page zoom; the kit's fit is the one scale** (owner decision O221, replacing O214 N1's page zoom): there is no `zoom`, no `--screen-zoom` and no scale of our own on any screen. A screen scales only through the kit's fit (`--fit`, 0.6 to 1.5, growing as the kit's fit does, K158), the kit's tokens and its view marks on `<html>` (`data-sk-view`, `data-sk-low-strip`, K167); no media query of our own depends on a width or a height (K155), and the one layout switch is the kit's view (desktop or phone, in root-font steps). Pages use the window's own units (`100dvh`, the kit's `--sk-visible-height`, `100vw`). A game's round scene marks its picture with `data-composition`, draws @smg/ui's `PictureBox` in it (the fit's fixed part: the picture's own box, so a list that scrolls inside it never shrinks it) and gives its design size in rem (`--composition-width`, `--composition-height`, at 1280 × 720, O211); the frame it stands in is a fitted root of the kit (a scene game's stage, apps/web round/RoundBody; Mind Games' scene body), which scales it, and the picture is written in its own unit (`--u`, `--fit` rem; `--px`; `--scene-text`, 1.25 `--u`, never under the kit's text floor), so it is drawn as real lengths the kit's probe measures (apps/web round/useComposition only reads the scale and the ground, for the info column over a split game's edge). The docked chat strip has one height on every desktop, `--sk-dock-strip-height` 116 px (K159, O218 3). A screen that does not fit even at the floor is marked `data-sk-fit="scroll"` by the kit; the probe's `fitScrolls` at 1024 × 600 or larger is a defect of the screen's design (a growing list gets its own scrolling box with a floor of items), never a size rule (K168).
2. Add one line to each half of `games/registry` (`src/index.ts` and `web/index.ts`).
3. Add its settings to [08](08-admin-settings.md) and its rules to a new spec section.

No file in `packages/` or `apps/` changes. If a game needs something the contract does not offer, the contract is changed first in its own task with its own spec change, and is never worked around inside the game.

### 4.7 The guess engine (architect decision 2026-11-01, DECISIONS T117; closes T21 and R7)

Guess The Number ([02](02-game-guess-the-number.md)), Seasonal Safecracker ([02b](02b-game-safecracker.md)), Seasonal Bomb Defusal ([02c](02c-game-bomb-defusal.md)) and Seasonal Target ([02d](02d-game-seasonal-target.md)) are one kind of game: a secret per round or per player, guesses answered by a rule, the first correct guess received wins. `packages/guess-engine` (`@smg/guess-engine`) holds what they share; each game plugs in its own rules and stays a `GameModule` of §4, so the platform sees no difference.

| The engine gives | The game gives |
|---|---|
| Secrets per round or per player: one draw per secret under the label `secret/shared` or `secret/<playerId>` (§5.4), never stored, never in the state (`deriveSecrets`, `secretOf`, `allSecrets`) | `drawSecret(rng, config)`: one secret of its kind |
| The guess list per player with receive number, receive time, value, answer and comment; the events `FeedbackGiven` (to the guesser, `feedback: true` so Frost holds it) and `GuessFed` (the room's line at the round's visibility: `own` that someone guessed, `numbers` also the guess, `full` also the answer and comment; individual mode only that someone guessed); folding them into the state | its value type and its zod schema, its own checks before the engine's repeat check, `answer(value, secret)` (the feedback rule), `solved(answer)`, its own state parts and events |
| The closeness tiers from way off to correct, the trend between two tiers, and picking a comment line from a game's catalogue with the round's DRBG under `comment/<receiveSeq>`, with no line of a pool again before the pool is used up (02 §6.3, DECISIONS T71, T72) | `tier(state, value, secret, answer)` and its catalogue of lines per tier and trend pool |
| Views: the viewer's own guesses, the others' newest 60 at the round's visibility, answers and comments held back while Frost holds them (`releasedBefore`), the result's guesses | the rest of each view (range, map, hints, fallen values) and the view schemas, built with the engine's guess schemas |
| The closest miss: the best wrong guess of anyone but the winner, the earlier on a tie (02 §9) | how far a guess is from the secret, where the game shows a closest miss |
| Each player's best guess for "Closest to winning" (`bestGuessesBy`; the module's `closest` when the game gives a `distance`, owner decision O110) | `distance(guess, secret, state)`: how far a guess is from the guesser's secret, 0 when it solved |
| The round screen's ranking, one row per player in the view's `ranking` (`boardOf(state, ctx, viewer, rank)` and `boardSchema`, owner decision O208; order and visibility as [02](02-game-guess-the-number.md) §12.1) | `rank`: `score(guess)` (higher is better, null where an answer gives nothing to rank by) and `solved(guess)` |
| The Leaf Fall candidate rule (owner, decision 37): the answers every player can see (a shared secret with `full` visibility, delivered by the Frost cut) or none, the values guessed so far, and a uniform draw of distinct values from a list | which values are its candidates (numbers, digits, wires, cells) and what is still possible given the public answers |
| Optional `extraCooldownMs` from the game's rules on an accepted guess (§4.2) | when it applies (Bomb Defusal's explosion) |
| Optional `heat`: the room's line `GuessFed` names under `full` only the answer's tier, never the guess, the answer or its comment (owner decision O213 M5) | whether its guesses stay their guesser's during the round, and the tier of an answer (Seasonal Target: `heatOf`; its views reduce the others' guesses and the ranking to that heat too, 02d §6) |
| The shared setting definitions `round.feedbackVisibility`, `round.comments`, `comments.trendPercent`, `round.repeatGuessRejected` ([08](08-admin-settings.md) §3), each game wording their help in its own terms | its own keys |
| `guessModule(game)`: the `GameModule` of §4 from these parts (validate: the game's checks, then repeat; decide; evolve: the engine's events, then the game's) | specials hooks, `reveal`, dev bot and conformance kit as for every game |

Guess The Number runs on the engine with no change in behaviour: the same events, views, secrets, Leaf Fall drops and comment lines for the same seed and guesses, proven by a golden test recorded before the move ([09](09-testing-strategy.md) §2). A game that is not "find the secret by guessing" implements `GameModule` directly and does not use the engine.

### 4.8 Timing class `phased` (contract change for Seasonal Mind Games; DECISIONS T284–T287)

**Status:** built ([11](11-roadmap.md) §4); the contract change is complete.

- Rules 1–6 and 9: `packages/game-sdk/src/phased.ts`, `packages/domain/src/round/phased.ts`, `apps/server/src/round/delayedRoom.ts` (DECISIONS T288–T295).
- Rule 7 and the `series` hook: `apps/server/src/match/series.ts`, `apps/server/src/http/routes/series.ts`, migration 0017 (DECISIONS T296–T298).
- Rule 8, the `prefs` hook and the Quick Test of a phased game: `apps/server/src/match/prefs.ts`, `apps/server/src/http/routes/prefs.ts`, `apps/server/src/dev/phasedBots.ts`, migration 0018 (DECISIONS T299–T303); a game's `GameEntry` may also give `devPrefs` for the Quick Test's bots.

It holds what Seasonal Mind Games ([02e](02e-game-mind-games.md)) needs and nothing else, in terms that a later timed game can use.

**Shape added to §4:**

```ts
meta.timing: 'cooldown' | 'phased';
meta.secretModes: [];              // a phased game may have no secret; its rounds store secret_mode 'shared',
                                   // and its round bar says neither Shared nor Individual (T347)
phased?: {                         // present exactly when meta.timing is 'phased'
  plan(cfg: Cfg): PhasePlan;       // from the round's frozen config
  series(cfg: Cfg): { rounds: number; pauseMs: number } | null;  // read from the match's first round
  prefs?: {                        // one small value per player per match (pre-picks)
    schema: ZodType<P>;
    action(prefs: P, roundIndex: number, cfg: Cfg): A | null;     // the action it makes at a round's opening
    accountKeys?: readonly string[];  // top-level keys kept per account (O116)
  };
  outcome(state: S): ReadonlyArray<{ playerId: string; won: boolean; points: number }>;  // no action count (T342)
};
interface PhasePlan {              // milliseconds after opensAt
  entryEndMs: number;              // a player not yet in the round may enter until then
  actionsEndMs: number;            // no action is accepted at or after it (≥ entryEndMs)
  endMs: number;                   // the round ends (≥ actionsEndMs)
  viewDelayMs: number;             // everyone but the actor sees an action this much later; 0 = live
}
```

**Rules the platform applies to every `phased` round:**

1. **Phases.** The plan is computed once when the round is created and stored in `RoundCreated`; the countdown makes its times absolute from `opensAt`. The end is a `scheduled_actions` row (`round_time_up` at `opensAt + endMs` plus the hold before the result of rule 5, in place of the longest round time); the entry and action ends need no timer, because they are checks at the receive time (rule 2). The views get the plan, so the client shows the phases; it never decides one.
2. **Checks, in this order** (as [02](02-game-guess-the-number.md) §5.1, the first failure decides): `ROUND_NOT_OPEN` / `ROUND_OVER`; `NOT_IN_ROUND` when the actor is not an active player of the match at the receive time; `PLAY_OVER` at or after `actionsEndMs`; `JOIN_CLOSED` for an actor not yet in the round at or after `entryEndMs`; then the game's `validate`; then `decide`. There is no `TIMED_OUT`, `ALREADY_SOLVED` or `COOLDOWN_ACTIVE`. A player's first accepted action puts them in the round: the platform logs `PlayerEntered` before the action. Every refusal is free and private (P4).
3. **Players.** There is no roster frozen at the countdown: every active match player may enter while the entry window runs, players who join the match during a round included (in place of 02 §2's "they watch it and play from the next round"); `RoundInput.roster` holds the match's players at the countdown for information only. No teams unless `meta.teams` (Mind Games: none).
4. **No cooldown, Heatwave, Frost or inactivity limit.** The round has no cooldown and no `cooldownEndsAt`; the host form offers no special for a `phased` game (its document has no `round.specialOn`), so Heatwave and Frost never run; no player is timed out (its document has no `round.inactivityLimitS`). Its acknowledgement is `{ ok: true }` only, without `receiveSeq`: a receive number would tell a player how many actions others made since their last one.
5. **The delayed room view.** With `viewDelayMs` = `D` > 0, the round's state at any time `now` before the end is public only as it was at `now − D`:
   - every player and spectator view is built with `ViewCtx.releasedBefore = now − D` (the field Frost uses, §4.1), and the game shows another player's action only if it was received before it; only the viewer's own actions and own data may be live in their own player view;
   - events addressed to the `room` or the `host` are held until `receivedAt + D` and released by the round actor's tick, once a second, all due events in log order in one room frame; within two seconds of the round's time-up each falls due and is released at its own time instead, never earlier, and the views' cut moves just past it, so the last moves of play reach every page before the result (DECISIONS T380); a `phased` round's time-up is its plan's end plus the host's hold before the result (`round.resultHoldS`, 1–20 s, default 5 s, a platform key only a `phased` game's document holds, frozen into the round, DECISIONS T384), in which the game screen stands with that last state; the client reads the time-up as the round's public `endsAt` (`PhasedTiming.endsAt`); a release writes no event, because what is released follows from the log and the clock, so a restart releases the same events at the same times;
   - a `phased` round's room frames and `GET …/state?since=` are numbered by their own release sequence, never by the log's `seq`, which would count the actions not yet released ([06](06-data-model-api-realtime.md) §4.4);
   - the platform's own parts of the round state follow the same cut: a player is listed in the round, and counted, only once their `PlayerEntered` is older than `D`;
   - `player:<id>` events go to that player at once. After the end the result view shows everything.
   - The player client gives every match player of the round the game's input while the round is open and before the plan's play end, also before the delayed roster lists them; the server decides every action (DECISIONS T326). A phased game's panels get the round's public timing (`timing`: `opensAt`, the plan and the server's time) and the player's input their own part of the match (`own`: the round's number, their match value with its saving, a pre-pick refused at the opening as `prefs.refused` told it); the round's list shows each row's age (DECISIONS T327, T328).
6. **Round end and result.** At the round's time-up (the plan's end and the hold, rule 5), or when the host ends the round, the platform asks `outcome(state)` and writes `round_results` from its rows: `place` NULL for everyone (several players share a win, and the unique place rule stays as it is), `won`, `points`, and `guesses` = the row's `actions`, which the game decides ([06](06-data-model-api-realtime.md) §2.4).
   - The end reason is `host` when the host ended it, `noPlayers` when no row exists, else `timeUp`.
   - Match standings count `won` as a round win; the leaderboard is fed as for every game ([06](06-data-model-api-realtime.md) §2.6). `Solved` and `RoundShouldEnd` are not used.
   - The result view is built at the end also for a game without a secret (its `deriveSecrets` gives null; DECISIONS T324), and the chat's round-end line names the winners from `won` in the game's words (`reveal`; "Round 3: Winter was the least chosen (3 players).", "Round 3 ended: nobody won."; DECISIONS T325).
7. **Series.** When `series(cfg)` of a match's first round is not null, the match is a series of that many rounds: after each round the platform schedules the next one at its end plus `pauseMs` (`match_autostart`), creates it then from the host's saved next-round settings (else the last round's) and starts its countdown; the host's Start next round now runs that action at once. A next round the server refuses as full (`SERVER_BUSY`, [08](08-admin-settings.md) §4) stays due: the scheduler tries again every 2 s, uncounted, until a running round has ended, the host's Start next round now answers `SERVER_BUSY`, and the pause's countdown stays at 0 meanwhile (owner decision O139).
   - `match.minPlayersPerRound` applies to the first round only.
   - After the last round's pause the match closes itself with its summary ("All 6 rounds are played.", close reason `complete`, [06](06-data-model-api-realtime.md) §2.1). End match works as always.
8. **Match-level player data.** A game with `prefs` gets one value per player per match, checked against its `schema`, at most 2 KiB:
   - the player reads and replaces their own (`GET`/`PUT /matches/:code/prefs`, intent `match.prefs`, [06](06-data-model-api-realtime.md) §3.1, §4.3);
   - it is in that player's own match details and nowhere else, and it is deleted when the player leaves the match or is removed.
   - The top-level keys the game names in `prefs.accountKeys` hold per account across matches instead (owner decision O116): the platform keeps them with the account (`account_game_prefs`, [06](06-data-model-api-realtime.md) §2.2) and puts them into the player's value wherever it is read; the rest stays per match.
   - At each round's opening the platform asks `prefs.action` for every active match player who has a value, in join order, and runs each returned action through the round's queue as that player's action received at `opensAt`, with every check of rule 2; a refused one is told to that player alone (`prefs.refused` with its code). The values it applies are read in the transaction that commits the opening, under a per-match lock every save holds shared: a value saved before that commit plays in the round, one saved after it from the next round on (owner decision O117, DECISIONS T402).
9. **Conformance.** P1, P3–P5 apply as to every game; P2 holds trivially without a secret, P6 without specials. A `phased` module with a view delay must also pass **P7 Delay** ([09](09-testing-strategy.md) §3).

## 5. The round engine

### 5.1 Commands

Platform commands on a round: `createRound`, `startCountdown`, `openRound`, `submitAction` (a guess), `fireSpecial`, `deliverHeld` (Frost), `endRound`, `abortRound`. Platform commands on a match: `openMatch`, `joinMatch`, `leaveMatch`, `chooseTeam`, `closeMatch`, `abortMatch`. All of them follow `decide`/`evolve` (Bingo 02 §5.1).

### 5.2 One ordered queue per round

- Every round in `countdown` or `open` has one **round actor** on exactly one server instance. The actor holds the round state in memory and a FIFO queue.
- The WebSocket gateway validates the message shape and rate limit, then appends the intent to the round's queue **synchronously, in the order the process reads it from the sockets**. No `await` comes between reading and appending, so no reordering can happen inside the process. Scheduler firings (specials, round end) enter the same queue.
- The actor takes one item at a time. It sets `receivedAt` when it takes an item, runs the checks in the order of [02](02-game-guess-the-number.md) §5.1 (the platform's state, roster and solved checks, the game's `validate`, the cooldown last; §4.2), gives an action that passed them the next `receiveSeq`, then runs the game's `decide` and folds the events. Because the queue is FIFO and the actor is single, the receive order is the queue order, and two guesses can never share a position (owner, decision 4).
- HTTP fallback guesses (`POST …/guesses`) enter the same queue.

### 5.3 Persistence: group commit

- Processing results (events) are appended to `round_events` in **batches**: a batch closes after 20 ms or 200 events, whichever comes first, and is written in one transaction.
- Acknowledgements, feedback and broadcasts for a batch are sent **only after its transaction commits**. A crash can therefore lose at most guesses that were never answered. It can never undo a winner who has already been announced.
- The room broadcasts of a round are merged over a short window (`SMG_ROOM_FRAME_MS`, 100 ms): the first frame after a quiet window goes out at once, the next ones together at the window's end. Acknowledgements and a player's own feedback are not merged (DECISIONS T49). Every frame carries the change as parts of each viewer's view (built on the server, per viewer) and a per-recipient frame counter, so a page loads only at its first load, a reconnect, a gap and its own actions ([06](06-data-model-api-realtime.md) §4.4); a round's end is sent after its transaction has committed and after the match's `ended` push.
- While a batch is being written, the actor keeps processing into the next batch. Order is preserved because batches commit in sequence.
- A Frost release (the held answers that fall due, recorded as `HeldDelivered`) has no commit of its own: it joins the open batch with whatever is queued beside it, and when nothing else is queued, releases that fall due within one batch window share one batch (owner decision O113). The released answers go out after that batch committed, never before it and never before their due time; the log keeps one `HeldDelivered` per release, in order.
- Recovery: the round actor is rebuilt from the latest snapshot plus the tail of `round_events` (Bingo 02 §5.2). Guesses whose batch did not commit never happened; their senders get no acknowledgement and resend.

### 5.4 Randomness and the round seed

- At `createRound` the platform draws a 256-bit **round seed** from the `SecureRandom` port (`crypto.randomBytes`, a CSPRNG).
- All round randomness comes from an HMAC-SHA256 counter DRBG keyed by that seed with domain-separation labels, as Bingo's per-match DRBG (Bingo 01 §9, Bingo `packages/domain/src/draw/drbg.ts`).
  - The labels are `secret/shared`, `secret/<playerId>`, `spring/<shared|playerId>` (Seasonal Target's Spring Herald), `springHerald/<shared|playerId>` (Safecracker's), `leafFall/<k>`, `halving/<k>/<playerId|shared>`, `comment/<receiveSeq>` (the comment line of a guess game, §4.7) and `teams/tiebreak`.
  - The development bots of a Quick Test draw from a generator of the same kind keyed by the Quick Test's own seed (`sha256("smg-quicktest:" + text)`), under `quicktest/<round index>/<bot>/<part>` and `quicktest/prefs/<bot>` (`apps/server/src/dev/phasedBots.ts`); production rounds have no such label.
  - The last one only breaks ties when the round engine itself places a roster player given without a team; in a team match the server has already placed every such player in the match's smallest team before the round starts, ties broken by a hash of the round id and the player key ([03](03-seasonal-specials.md) §5; DECISIONS T82, T264).
- Uniform integers use rejection sampling, never a modulo.
- The seed is stored encrypted (AES-256-GCM, key from `SMG_ROUND_KEY`) and decrypted only inside the round engine. Secrets are **derived** from the seed when needed and are never stored as a column ([05](05-security-threat-model.md) §3).
- With the fairness proof on, `sha256(seed)` is published at creation and the seed at the end ([02](02-game-guess-the-number.md) §10).

### 5.5 Time

- **Cooldown has no timer.** The actor stores `cooldownEndsAt` per player and compares it with `receivedAt` (§5.1 check 7 of [02](02-game-guess-the-number.md)). With 500 players there are no 500 timers. That is the "no global tick" of owner decision 3 in code.
- **Scheduled:** round open (`opensAt`) and the round's end (the longest round time; in a `phased` round the plan's end plus the hold before the result) are `scheduled_actions` rows (`round_open`, `round_time_up`), so they are restart-safe; a special's due times are not rows: the actor's one timer below fires them, and after a restart the round catches up with them from its state (DECISIONS T40).
- **Inactivity has no timer per player either** (owner, decision 71). Each roster player's limit is a time computed from the state (the open, or their last accepted guess's cooldown end and Frost delivery, [02](02-game-guess-the-number.md) §5.3).
  - The actor's one timer for the round's next due time (`nextDue`: the open, a special, the next limit, the end) runs a tick through the queue; that tick, or any earlier command, first catches the round up, logging each limit whose 2 s grace has passed (owner decision 72) as `PlayerTimedOut` with the limit plus the grace as its time, in time order with the specials (DECISIONS T274).
  - A late timer or a restart therefore writes the same events (DECISIONS T267).
- **Frost deliveries** are in-memory timers on the actor (due `receivedAt + delay`). After a restart, and after a failed commit, every held event that was not delivered is recomputed from the log and sent at its due time, or at once if that time has passed (DECISIONS T405).
- All times are server-clock milliseconds from the `Clock` port. The client shows times corrected by its measured offset ([06](06-data-model-api-realtime.md) §4.1).

### 5.6 Scale-out (documented, not built in v1)

One round runs on one instance under a lease (the `scheduled_actions` lease pattern, Bingo 02 §8). At scale step 1, Caddy routes every socket of a match to the instance holding the lease (sticky by match code). Room broadcasts go through the Socket.IO Redis adapter. An intent that arrives at the wrong instance is refused with `RESYNC` and the client reconnects. It is never forwarded, because forwarding would add a second ordering point.

## 6. Bounded contexts (differences from Bingo 02 §4)

| Context | Responsibility here |
|---|---|
| **Match & Round** | Matches, roster, teams, rounds, round actor, cooldowns, receive order, placings, standings, specials scheduling. Hosts game modules. |
| **Seasons** | The In Season feed, halving calendar, season of a round. New. |
| **Configuration** | Versioned settings documents, per-game settings ([08](08-admin-settings.md)). No rulesets or patterns. |
| **Leaderboard** | As Bingo, plus the team standing ([03](03-seasonal-specials.md) §5). |
| Identity & Access, Chat & Moderation, Notification, Audit | As Bingo 02 §4. |

Events between contexts: there is no event bus; the round's committed batches go to their subscribers in the server (`Rounds.onCommitted`): `RoundEnded` writes the results, match standings and league awards in the same transaction (`round/pgRoundStore.ts`), and the gateway, the chat's round lines and the series listen to the committed events (`realtime/gateway.ts`, `chat/roundLines.ts`, `round/runtime.ts`).
