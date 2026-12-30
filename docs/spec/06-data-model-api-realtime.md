# 06 — Data Model, API and Realtime Events

> Part of the Seasonal Mini Games specification. Index: [README](README.md). Bingo references: see [README](README.md) §2.

## 1. Adopted from Bingo

| Topic | Bingo reference | Difference here |
|---|---|---|
| Conventions: PostgreSQL 17, UUID keys (v4: `gen_random_uuid()` and `randomUUID()`; Bingo's v7 not adopted), `timestamptz` UTC, snake_case, `text` + `CHECK` instead of enums, `jsonb` only for documents and event payloads, **no monetary columns**, DB roles | Bingo 04 §1 | Schema `smg`. On an installed server two roles beside the superuser (kit K90, DECISIONS T436): `smg_owner`, which migrates, and `smg_app`, the running game, which only reads and writes rows (the event logs append-only, the migration record read-only). Development and tests use one role. |
| Identity and access tables (`accounts`, `sessions`, `identity_providers`, `external_identities`, `roles`, `role_permissions`, `role_assignments`, `totp_factors`, `recovery_codes`, token tables, `player_profiles`, badges) | Bingo 04 §3.1 | `player_profiles` and badges are not built. No profile counters: a public profile is computed from the league awards, so it always agrees with the boards (DECISIONS T87). `identity_providers.kind` is `jwt_handoff` or `proxy_header` (the website, owner decision 66); `accounts.steps` holds a website member's Discord steps (a JSON array, at most three, `[]` standalone); `accounts.figure` the player figure code stored at a website sign-in (the website's `X-Acting-User-Figure`, else the random figure of the website user id; null standalone, where the views draw the random figure of the account id; migration 0024, DECISIONS O212 K2). |
| Configuration tables (`settings_documents`, `settings_versions`, `embed_origins`) | Bingo 04 §3.2 | No `rulesets`, `ruleset_versions` or `patterns`. Per-game settings are settings documents with id `game.<gameId>` ([08](08-admin-settings.md)). |
| Leaderboard tables (`leaderboard_periods`, `league_entries`, `league_awards`, `leaderboard_adjustments`) | Bingo 04 §3.4 | `league_entries` counts `wins` and `solves` instead of `season_completes`. `league_awards` hold a match's standing per board and account (replaced as its rounds end); `leaderboard_adjustments` are append-only, with one change allowed: when an account a row names (the corrected one, or the staff who made it) is deleted, the row stays and loses that name (`account_id` and `actor_account_id` may be empty; DECISIONS O171). Adds `team_league_awards` and `team_league_entries` (§2.6). |
| Chat and moderation tables | Bingo 04 §3.5 | None. |
| Notifications, uploads, `audit_log`, `jwt_replay_cache` | Bingo 04 §3.6 | Notifications and uploads are not built. |
| `scheduled_actions` with leases | Bingo 04 §3.3 | The `kind` values differ (§2.5). |
| Integrity rule: event logs, published versions and the audit log are immutable by trigger | Bingo 04 §4 | Applies to `round_events`. |
| Migrations: hand-written SQL, checksummed own migrator, applied on start (on an installed server by the migration step before the app, DECISIONS T436); seed on first install | Bingo 04 §6 | The seed has no rulesets. It holds the settings documents from defaults and the `game.guess-the-number` document. |
| API conventions: `/api/v1`, zod contracts, OpenAPI generation, RFC 9457 problems, cursor pagination, `Idempotency-Key`, session cookie plus CSRF or bearer embed token, rate-limit headers | Bingo 05 §1 | None. |
| Session, auth and profile routes | Bingo 05 §2.1, §2.2 | `POST /dev/sign-in` as Bingo (development builds only). `GET /session` adds `authMode` (`local` or `website`) and `signInPath` (`<base>auth/website` in website mode, else null). In website mode (owner decision 66) `POST /auth/register`, `POST /auth/login`, `POST /me/password` and `POST /dev/sign-in` do not exist; the sign-in is `GET <base>auth/website` and `GET <base>auth/website/login`, outside `/api` ([07](07-integration.md) §7). |
| Leaderboard, chat, notification and misc routes (`/config/public`, `/assets`, `/healthz`, `/readyz`, `/metrics` internal only) | Bingo 05 §2.4, §2.5 | Notification routes, `/config/public` and `/assets` are not built. In website mode `/readyz` also answers `websiteFeed.lastSuccessAt` ([07](07-integration.md) §7.3). Leaderboards add `GET /leaderboards/:periodId/teams`; pages are `?offset=` steps of 50. The public profile is `GET /players/:displayName` (Bingo 05 §2.2); its last rounds carry their match's `gameId`. A board shows the period's total over every game; `?game=<id>` on `GET /leaderboards/:periodId`, `…/me` and `…/teams` shows one game's board instead, summed from the awards of that game's matches (owner decision 44; staff adjustments count in the total only; DECISIONS T126). An award belongs to a match, and the match names its game (T121). |
| Admin route layout, permissions per route, audit on every write, step-up | Bingo 05 §3 | Rulesets, patterns and the simulator are replaced by settings documents and `halving-days` (§3.2). |
| Realtime transport (Socket.IO over WebSocket only, `/ws`, namespaces `/play` and `/admin`, connection state recovery, frame limits) | Bingo 06 §1 | None. |
| Handshake and auth, session revocation push | Bingo 06 §2 | A socket may be in at most 3 match rooms. |
| Message envelope, client `seq` replay protection, server `s` gap detection and resync, acknowledgements | Bingo 06 §4 | The intent and event sets are in §4. |
| Backpressure and limits; observability | Bingo 06 §8, §10 | Guess limits in [05](05-security-threat-model.md) §5. Metrics in §4.6. |

## 2. New tables

### 2.1 `matches`

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| code | text UNIQUE | short public code (Bingo 02 §7) |
| game_id | text | a registered game module id, e.g. `guess-the-number`; CHECK against the registry at write time in the use case |
| title | text | |
| status | text | `lobby`, `open` (rounds may run), `closed`, `aborted` |
| visibility | text | `public`, `unlisted` |
| max_players | int | within `match.maxPlayers` bounds |
| counts_for_leaderboard | bool | default true |
| team_match | bool | default true: the season teams play (owner decision 34) |
| show_on_website | bool | default false in the table; a match opened from the form is shown unless its host unticks it, and the host switches it while the match is open: the website lists it as open for sign-up ([07](07-integration.md) §8, O124, O125); never true for a Quick Test |
| quick_test | bool | default false: true for the development Quick Test's match, which the website never lists (O125) |
| created_by | uuid FK accounts | the host |
| created_at, closed_at | timestamptz | |
| aborted_reason, aborted_by | text NULL | as Bingo D17 (`host` or `system`); for a closed match how it closed: the host with no reason, or `system` with `idle` (owner decisions 27, 28; DECISIONS T83) or with `complete`, a series whose last round is played ([04](04-software-architecture.md) §4.8 rule 7) |
| next_settings | jsonb NULL | a series only: the round settings the host saved for the next round during a pause ([02e](02e-game-mind-games.md) §2), validated like `POST …/rounds`; cleared when that round is created |
| version | bigint | optimistic concurrency |

### 2.2 `match_players`

`match_id`, `player_key text` (the account id, or `bot-NN` for bots of the development Quick Test), `account_id uuid NULL` (NULL for bots), `joined_at`, `left_at NULL`, `state` (`active`, `left`, `kicked`), `team text NULL` (`spring`/`summer`/`autumn`/`winter`), `team_chosen_at NULL`. PK `(match_id, player_key)`. Index `(account_id, match_id)`. This follows Bingo's built pattern (`player_id` as the key in Bingo's migration 0003), not the `(match_id, account_id)` key that Bingo 04 §3.3 states.

**match_player_prefs** (a game with `prefs`, [04](04-software-architecture.md) §4.8 rule 8; Seasonal Mind Games' pre-picks) — `match_id`, `player_key`, `prefs jsonb` (the game's schema, at most 2 KiB), `updated_at`. PK `(match_id, player_key)`, FK to `match_players`. The row is deleted when the player leaves the match or is removed. Only the round engine at a round's opening and that player's own requests read it.

**account_game_prefs** (the keys a game keeps per account, [04](04-software-architecture.md) §4.8 rule 8, owner decision O116; Seasonal Mind Games' "Hide my switches" box) — `account_id`, `game_id`, `prefs jsonb` (at most 2 KiB), `updated_at`. PK `(account_id, game_id)`, FK to `accounts` (deleted with the account; the website's deletion of a member, which keeps the account anonymised, removes them too, [07](07-integration.md) §7.3). Read together with the match's value, by the same readers.

### 2.3 `rounds`, `round_events`, `round_snapshots`

**rounds**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| match_id | uuid FK | |
| round_index | int | 1, 2, 3 … per match; UNIQUE `(match_id, round_index)` |
| game_id | text | copied from the match |
| status | text | `created`, `countdown`, `open`, `ended`, `aborted` |
| secret_mode | text | `shared` / `individual`; `shared` for a `phased` game without secrets ([04](04-software-architecture.md) §4.8) |
| season | text | `spring` / `summer` / `autumn` / `winter` |
| season_source | text | `inSeason` / `manual` |
| special_on | bool | season special switched on |
| halving | bool | halving round |
| teams_on | bool | shared mode only (CHECK `teams_on → secret_mode = 'shared'`) |
| cooldown_ms | int | CHECK 3000–60000 (owner); the starting value |
| settings | jsonb | all frozen round settings, platform and game, validated by the contracts |
| seed_commitment | bytea NULL | `sha256(seed)` when the fairness proof is on |
| seed_enc | bytea | AES-256-GCM with `SMG_ROUND_KEY`; returned only for `ended` / `aborted` rounds |
| opens_at, ended_at | timestamptz NULL | |
| end_reason | text NULL | `solved`, `allSolved`, `timeUp`, `host`, `noPlayers`, `game` |
| aborted_reason, aborted_by | text NULL | |
| outcome_words | text NULL | a phased round only: what won in the game's words once it has ended, an empty text when nobody won (DECISIONS T333); NULL for every guess round |
| created_by | uuid FK | |

**round_events** — `round_id`, `seq bigint`, `type text`, `payload jsonb`, `occurred_at`, `actor_account_id NULL`. PK `(round_id, seq)`. **Append-only** by trigger: UPDATE and DELETE are rejected for every role. Payload types per type live in `packages/domain/src/round/types.ts` (platform) and in each game's module (its `E` events); `type` stores a game event as `game.<type>`. Matches and rounds made by tests are aborted, never deleted.

**round_snapshots** — `round_id`, `seq`, `state jsonb` (contains no secret: secrets are derived again on load), `created_at`. Every 200 events. The last 2 are kept, also after the end.

### 2.4 `round_results`

- **Columns:** `round_id`, `player_key` (account id, or `bot-NN` in development), `place int NULL` (NULL = took part / not solved; always NULL in a `phased` round, whose winners share the win), `won bool` (a round win: `place = 1` in the guess games, the game's `outcome` in a `phased` one), `solved bool`, `solve_receive_seq bigint NULL`, `solve_at timestamptz NULL`, `guesses int`, `team text NULL`, `points int`.
- **No secret column:** the result view and `/rounds/:id/verify` derive every player's secret from the sealed seed, as everything else does ([05](05-security-threat-model.md) §3; DECISIONS T265).
- **Keys:** PK `(round_id, player_key)`. UNIQUE `(round_id, place)` WHERE `place IS NOT NULL`, so two players can never share a place.
- Written in the transaction that appends `RoundEnded`.

**round_team_results** — `round_id`, `team`, `members int`, `points int`, `won bool`. PK `(round_id, team)`.

### 2.5 Projections and scheduling

- **match_standings** — `match_id`, `player_key`, `points`, `wins`, `first_win_at NULL`, `rank`. PK `(match_id, player_key)`. Updated with `RoundEnded`.
- **match_team_standings** — `match_id`, `team`, `points int`, `wins`, `first_win_at NULL`, `rank`. PK `(match_id, team)`.
- **scheduled_actions** (Bingo 04 §3.3) — `kind` values: `round_open`, `round_time_up` (in a `phased` round at the plan's end plus the hold before the result), `special` (allowed by the check, never written: the actor's timer fires the specials, DECISIONS T40), `match_autostart` (in a series also the next round after the pause, [04](04-software-architecture.md) §4.8 rule 7).

### 2.6 Seasons and leaderboard additions

- **season_feed_state** — single row: `season text NULL`, `token text NULL`, `since timestamptz NULL`, `fetched_at timestamptz NULL`, `last_error text NULL`.
- **halving_days** — `day date`, `token text`, `source` (`feed` / `admin`), `created_by NULL`, `created_at`. PK `(day, token)`. Edits are audited.
- **team_league_awards** — `period_id`, `team`, `match_id`, `points`, `wins`. PK `(period_id, team, match_id)`: a match's team standing on one board.
- **team_league_entries** — `period_id`, `team`, `points int`, `wins int`, `updated_at`. PK `(period_id, team)`.
- **How points reach the boards** (DECISIONS T87, T88): in the transaction that appends a round's `RoundEnded`, a match with `counts_for_leaderboard` and at least `leaderboard.minPlayersForPoints` distinct accounts over its ended rounds awards every account its match standing (points, round wins, solves, rank) and every team its team standing, to the all-time board and to the season board of the meteorological season (UTC, owner decision 30; DECISIONS T107) in which the match's first round ended. Entries are the sums of awards and adjustments. Aborting a match removes its awards unless `leaderboard.abortedMatchesCount` is on; a match ended normally keeps them (owner, decision 31).

### 2.7 Round event types (platform)

- `RoundCreated` (settings, commitment), `CountdownStarted` (roster, teams, `opensAt`), `RoundOpened`.
- `GuessAccepted` (`playerKey`, `receiveSeq`, `receivedAt`, `value`, `cooldownEndsAt`), `SpecialFired` (special, index, effect summary), `CooldownChanged` (new value), `PlayerSolved` (`playerKey`, `receiveSeq`, `place`).
- `PlayerTimedOut` (`playerKey`, `at`: the player's inactivity limit, owner decision 71, [02](02-game-guess-the-number.md) §5.3; stamped with the limit's time, never the time the server noticed it, so a late timer or a restart writes the same event, DECISIONS T267).
- `HeldDelivered` (Frost: `upTo`, the last log seq delivered; written by the round actor, DECISIONS T41).
- `RoundEnded` (reason, placings, team results, seed when revealed), `RoundAborted` (reason, by).
- `PlayerEntered` (`playerKey`, `at`: a `phased` round's first accepted action of that player, [04](04-software-architecture.md) §4.8 rule 2), `MemberChanged` (`playerKey`, `active`, `at`: a match player joined, left or was removed while a `phased` round ran, rule 3; DECISIONS T289).
- `MarginNoted` (`playerKey`, `ms`: the first would-be correct guess after a shared win inside `round.marginWindowS`, [02](02-game-guess-the-number.md) §9).
- A game event is logged as `Game` (`audience`, `feedback`, `event`).

Game events of Guess The Number:

- `FeedbackGiven` (`playerKey`, `receiveSeq`, `receivedAt`, `value`, `feedback`, `comment`; to the guesser, marked `feedback: true`).
- `GuessFed` (`playerKey`, `guesses`, plus `value` and `feedback` as the visibility allows, and `comment` exactly where `feedback` is; to the room, marked `feedback: true` when it carries an answer). A game with `GuessRules.heat` (Seasonal Target, O213 M5) gives instead `heat`, the answer's tier, under `full` only, and never `value`, `feedback` or `comment`.
- `comment` is the closeness comment ([02](02-game-guess-the-number.md) §6.3): `tier`, the line's `text`, and its `pool` and `index` in the catalogue, or null when the round has the comments off (owner decision 21, DECISIONS T73). No event carries a narrowed range (owner decision 17).
- `HintGiven` (Spring Herald: `playerKey` or null for the shared hint, `hint`), `NumbersRemoved` (Leaf Fall: `index`, `numbers`), `RangeHalved` (`index`, `playerKey` or null, `range` or null, `size`: the shared window, a player's own range, or the room's line with the size).

Game events of Seasonal Mind Games ([02e](02e-game-mind-games.md)): `ChoiceMade` (`playerKey`, `receivedAt`, `choice`, `from` or null for a first choice, `hidden`, `hide`: the chooser's box, DECISIONS T305; to the chooser), `ChoiceFed` (to the room, so held for the delay: `kind` `first` with `player` and `choice`, `switch` with `player`, `from` and `choice`, or `counts` for a hidden switch without either; always `counts` per option and `entrants` right after it, so the client never counts).

Rejected guesses are **not** events. They are counted in metrics and in the abuse score only.

### 2.8 Sizing

A shared round with 500 players, 10 s cooldown, lasting 5 minutes: at most 15 000 accepted guesses, about 45 000 events (`GuessAccepted`, `FeedbackGiven`, `GuessFed` per guess), about 9 MB. At 50 such rounds a day that is under 10 GB a month before compaction. The events of rounds older than 90 days are to be compacted (not built; `round_events` is append-only by trigger, §2.3, so the compaction needs a migration of its own): `round_results` stay, `round_events` of type `GuessAccepted`, `FeedbackGiven` and `GuessFed` move to a compressed archive table, and the hash of the moved rows stays in place so that the log remains verifiable.

### 2.9 Website mode (owner decision 66)

- **website_feed** — single row: `cursor text` (the website's account-changes cursor, `'0'` at first), `last_success_at timestamptz NULL`, `last_failure_at timestamptz NULL` ([07](07-integration.md) §7.3).

## 3. HTTP API

### 3.1 Player and host routes (base `/api/v1`)

Every public answer and frame names a player by their number in the match, `p1`, `p2`, … in join order (left and kicked players keep theirs), never by account id; the viewer's own number is `you` in the match details and the round state. Bots keep their keys. Only the admin routes (§3.2) show account ids (DECISIONS T104).

| Method | Path | Body | Who |
|---|---|---|---|
| GET | `/games` | — | anyone: registered games with name and supported modes |
| GET | `/matches?status=&game=` | — | anyone: public matches in the lobby or open, and those ended in the last day |
| POST | `/matches` | `{ gameId, title, visibility, maxPlayers, countsForLeaderboard?, teamMatch?, showOnWebsite? }` (`teamMatch` default true, owner decision 34; `showOnWebsite` default true, O125; `gameId` one of `GET /games`, chosen in the create-match form, owner decision 41: every round of the match is that game) | `match.create`; the host joins as the match's first player (owner decision 16); 422 `GAME_UNKNOWN` |
| POST | `/dev/quicktest` (development builds only) | `{ gameId?, mode?, bots?, cooldownS?, visibility?, …, settings? }`: the Guess The Number fields `rangeLow`, `rangeHigh`, `rangeVisible`, `comments` reach only a game that has those keys; `settings` holds the chosen game's own round settings by key (at most 40), checked like the host's (DECISIONS T121), and the inactivity limit and warning (owner decision 75) | signed in; 422 `GAME_UNKNOWN`, 422 `ROUND_SETTINGS_INVALID` (as for `/matches/:code/rounds`) |
| GET | `/matches/:code` | — | anyone: summary (`youHost`, `teamLocked` for the viewer, player count, current round summary, `teamStandings`, `nextRoundDefaults` for the host, `standings`, and `ended` once the match is closed or aborted: rounds played and how it ended, the summary taking the players' totals from `standings` and the teams from `teamStandings`; DECISIONS T85). Each of `players` and `standings` carries the player's `figure` code ([07](07-integration.md) §7, DECISIONS O212 K2) |
| POST | `/matches/:code/join` · `/leave` | `{}` | `match.join`; a player staff removed from the match is refused with 409 `KICKED` |
| POST | `/matches/:code/team` | `{ team }` | a match player, once per match: refused with `TEAM_LOCKED` once the player was on a started round's roster (owner decision 26), and with `TEAMS_LOCKED` during a countdown or open round; in a match without teams always with `TEAMS_OFF` (owner decision 34); a second change inside `rate.teamChoosePerMin`'s interval 429 `RATE_LIMITED` ([05](05-security-threat-model.md) §5) |
| POST | `/matches/:code/rounds` | `{ settings, startNow? }` (platform round settings of [02](02-game-guess-the-number.md) §3 and the game's settings) | the host (`round.manage`); 422 `ROUND_SETTINGS_INVALID` with `field` (the refused setting's key, or null for a game's own cross-key rule) and `detail` (the sentence to show under that field, from the setting's own check; owner decision 74, DECISIONS T276), 409 `ROUND_RUNNING`, 409 `NOT_A_HALVING_DAY`, 409 `IN_SEASON_UNAVAILABLE`, 503 `SERVER_BUSY` (`match.maxConcurrentRounds` rounds running, [08](08-admin-settings.md) §4), 429 `RATE_LIMITED` (the host's round commands, this one and `…/start`, `…/end`, `…/abort` and a series' `next-round` routes, one per `rate.hostRoundCommandsPerMin` interval, 05 §5) |
| POST | `/rounds/:id/start` · `/end` · `/abort` | `{}` · `{}` · `{ reason }` | the host |
| PUT | `/matches/:code/next-round` | `{ settings }` | the host of a series, during a pause: the next round's settings (`matches.next_settings`), refused as `POST …/rounds` is (422 `ROUND_SETTINGS_INVALID`); 409 `NOT_A_SERIES` |
| POST | `/matches/:code/next-round/start` | `{}` | the host of a series, during a pause: Start next round now ([04](04-software-architecture.md) §4.8 rule 7); 409 `NOT_A_SERIES`, 409 `ROUND_RUNNING`, 503 `SERVER_BUSY` (the server is full; the next round stays due, owner decision O139) |
| GET · PUT | `/matches/:code/prefs` | — · `{ prefs }` | a match player of a game with `prefs`, their own value only (§2.2; Mind Games' pre-picks, [02e](02e-game-mind-games.md) §7); 422 `PREFS_INVALID`, 409 `PREFS_OFF` for a game without them. `GET /matches/:code` gives the viewer's own value as `myPrefs`, nobody else's |
| GET | `/rounds/:id/state?since=` | — | anyone allowed to watch: the caller's view (player, spectator or result) and the event seq; `since` gives a delta; `figures` holds every roster player's figure code by player number, beside `names` (never an account id; [07](07-integration.md) §7, DECISIONS O212 K2). A `phased` round with a delay answers as of `now − D` and with its release sequence instead of the event seq ([04](04-software-architecture.md) §4.8 rule 5) |
| POST | `/rounds/:id/guesses` | `{ value }` | a roster player: the HTTP fallback, same queue and checks |
| GET | `/rounds/:id/result` | — | anyone, after the end: placings, team results, secret(s), seed if revealed, the players' display names by number (`names`, as in the state answer; never an account id) |
| GET | `/rounds/:id/verify` | — | anyone, after the end with the fairness proof on: seed, settings, roster, the accepted guesses in receive order |
| POST | `/matches/:code/close` · `/abort` | `{}` · `{ reason }` | the host; close is the host menu's End match (owner decision 27): a round set up or running is aborted, ended rounds keep their points. The system closes an idle match the same way (decision 28) |
| PUT | `/matches/:code/website` | `{ show }` | the host, while the match is open: "Show on the website" (O125, [07](07-integration.md) §8); 409 for a Quick Test or an ended match |
| GET | `/seasons/current` | — | anyone: the In Season answer if usable, today's halving status |
| GET | `/me/matches` | — | the signed-in account |
| GET | `/me/export` | — | the signed-in account, in both modes: its own data as one JSON file (`AccountExportView`, `Content-Disposition: attachment`, never cached; the rows [PRIVACY-DATA.md](../PRIVACY-DATA.md) lists for a person, without the password hash, the two-factor data, the sessions' token hashes and CSRF tokens; the moves only of rounds that ended). 401 `SIGN_IN_REQUIRED` without an account; limited like `DELETE /me` (5 an account and address in 15 minutes, a limiter of its own), 429 `RATE_LIMITED`. The account page's "Download my data" calls it |

### 3.2 Admin routes (`/api/v1/admin`)

As Bingo 05 §3 for dashboard, settings, integrations, accounts, moderation, uploads, audit and abuse. Additionally:

| Area | Routes | Permission |
|---|---|---|
| Matches and rounds | `GET /matches`, `GET /rounds/:id`, `POST /rounds/:id/abort`, `POST /matches/:id/kick`, `POST /rounds/:id/results/:playerKey/remove` (reason required) | `match.abort` / `match.manage` / `leaderboard.adjust` |
| Seasons | `GET /seasons/feed`, `POST /seasons/feed/refresh`, `GET/POST/DELETE /halving-days` | `season.manage` |
| Leaderboards | `POST /leaderboard-adjustments` (`{ periodId, displayName, delta, reason }`, reason required, audited, public on the profile) | `leaderboard.adjust` |
| Game settings | `GET/PUT /settings/game.<gameId>` with versions and rollback as Bingo; a refused value is 422 `SETTING_INVALID` with `field` and `detail` as for `ROUND_SETTINGS_INVALID` (owner decision 74) | `settings.game.edit` |

## 4. Realtime

### 4.1 Connection and clock offset

- Handshake as Bingo 06 §2.
- After connecting, the client sends `time.sync` three times. The server answers with its clock each time. The client keeps the offset of the reply with the shortest round trip. Every server time (`opensAt`, `cooldownEndsAt`, the viewer's own `ownInactivity.warnAt` and `ownInactivity.outAt` (owner decisions 71, 73, [02](02-game-guess-the-number.md) §5.3), special due times) is shown corrected by it. The offset is used for display only and never sent back.

### 4.2 Rooms

| Room | Members | Receives |
|---|---|---|
| `match:<id>` | everyone watching the match | match lifecycle, roster and team changes, round room events, standings |
| `match:<id>:player:<accountId>` | that player's sockets | own guess results, feedback, hints, own range changes |
| `match:<id>:host` | the host's sockets | host-only notices (e.g. "In Season not available") |
| `chat:<roomId>`, `lobby`, `admin:dashboard` | as Bingo 06 §3 | as Bingo |

### 4.3 Client → server intents

| `t` | Data | Notes |
|---|---|---|
| `match.watch` / `match.unwatch` | `{ code }` | As Bingo |
| `time.sync` | `{}` | Answers `{ serverTime }` |
| `guess` | `{ roundId, value }`: `value` a number, a string of up to 32 characters, up to 16 strings of up to 16 characters, or a record of up to 4 keys holding numbers, strings of up to 16 characters or booleans; its exact shape is the round's game's (Guess The Number a whole number, Safecracker a code, Bomb Defusal a list of wires, Seasonal Target a cell, Mind Games `{ choice, hide }`; DECISIONS T122, T284). The intent's name is the same for every game's round action | Acknowledged with `{ ok: true, receiveSeq, cooldownEndsAt }` or `{ ok: false, code, until? }`. Codes: `ROUND_NOT_OPEN`, `ROUND_OVER`, `NOT_IN_ROUND`, `TIMED_OUT` (out of the round for inactivity, [02](02-game-guess-the-number.md) §5.3), `ALREADY_SOLVED`, the game's own (Guess The Number: `OUT_OF_RANGE`, `NUMBER_REMOVED`; the others in 02b–02d), `ALREADY_GUESSED`, `COOLDOWN_ACTIVE` (with `until`), `RATE_LIMITED`, `ROUND_BUSY`, `RESYNC`. The ack comes after group commit ([04](04-software-architecture.md) §5.3). In a `phased` round the ack is `{ ok: true }` without `receiveSeq` or `cooldownEndsAt`, and the codes are `ROUND_NOT_OPEN`, `ROUND_OVER`, `NOT_IN_ROUND`, `PLAY_OVER`, `JOIN_CLOSED`, the game's own (Mind Games: `CHOICE_INVALID`, `CHOICE_UNAVAILABLE`, `SAME_CHOICE`, [02e](02e-game-mind-games.md) §5.2), `RATE_LIMITED`, `ROUND_BUSY`, `RESYNC` |
| `match.prefs` | `{ code, prefs }` | Same rule as `PUT …/prefs`; acknowledged `{ ok }` |
| `team.choose` | `{ code, team }` | Same rule as `POST …/team` |
| `round.start` / `round.end` / `round.abort` | `{ roundId, reason? }` | Host (a signed-in account: a guest never is, also not of a match whose host account is gone); same as the HTTP routes, their interval shared with them (`RATE_LIMITED`) |
| `chat.send`, `chat.typing`, `presence.ping` | as Bingo 06 §4.1 | |

### 4.4 Server → client events

On the wire, committed events arrive as `events` frames (Bingo 06 §4, as built; DECISIONS T35):

- The match room gets `{ roundId, s, events: [{ s, at, event }] }` with every seq of the batch, so a gap means a missed frame; an event not meant for the room is `null` there.
- A player's room gets `{ roundId, events }` with only that player's own events, the host room likewise.
- A `phased` round with a delay sends the match room `{ roundId, rs, events }` instead: only events released once `D` old, numbered by the round's release sequence `rs`, without any `null` place holder, so no number counts what is not released yet ([04](04-software-architecture.md) §4.8 rule 5); the frame's field is `s` as for every round, holding `rs`. Its player frames carry the player's own events at once, each with the current `rs` as its `s` (DECISIONS T291).

A push carries the change, so a page loads only at its first load, at a reconnect, at a gap and after its own join, leave or host action. The shapes and the rules a page runs are in `packages/contracts/src/http/frames.ts`:

- Every round frame also carries `ch` (`room`, `own` or `host`), `e` (the epoch, a short id of the server's round object, new after a recovery), `n` (the frame count of that channel for that round) and, on `room` and `own`, `view`: `{ seq, set, gone?, full? }`, the parts of the viewer's round view that changed, each whole and absolute, so applying one twice does no harm. The server builds each viewer's view; the page never computes one. The counter counts frames, not event seqs: the room's counts the frames that go out after the 100 ms merge (a Frost `late` frame is one), an `own` count is per roster player. A spectator takes the view from `room` frames, a roster player from their `own` frames; at the end the room's frame carries the whole result view (`full: true`).
- A page holds `{ e, n }` per channel. The next frame is applied when its epoch is the held one and `n` is the held `n + 1`; one with `n` at or below the held count is dropped; anything else (another epoch, a jump, a channel the page holds no count for) is a gap, and a gap is one full load. `GET /rounds/:id/state` carries `frames: { e, room, own, host }`, read in the same step as the view, so a frame is either counted in the answer or comes after it. A roster that brings a player the held `names` do not name is also one full load, since names, steps and figures come only with the state answer.
- The `match` message is `{ code, ch: 'room' | 'own', e, n, set }`: the public parts that differ from what was last sent (`status`, `showOnWebsite`, `host`, `players`, `connected`, `round`, `teamStandings`, `standings`, `series`, `ended`) and, to a player, their own (`you`, `youPlayer`, `teamLocked`, `myPrefs`). The match has a revision, the room's count of pushes, and `GET /matches/:code` carries `frames: { e, room, own }` read before its parts are built. One window of one second folds the changes of a match into one push; the `ended` change goes out at once.
- A round's end is pushed in an order: after the transaction that ends the round has committed, the series step is written, the match's `ended` push is sent, and then the round's end frames (the whole result, the own and host frames) go out, waiting at most 5 s (`END_WAIT_MS`). A page therefore holds the match with the round's end before it shows the result, and loads nothing at the end.

The `event` values are the projected public or per-player forms below. As built (audit of 2026-11-22): the table names what the frames carry, not their types; an `event` keeps the domain log's type (`GuessAccepted`, `Game`, `RoundEnded`, … in `packages/domain/src/round/types.ts`), projected per viewer (`apps/server/src/round/views.ts`). Beside `events` the server emits only `match` (the match's changed public parts, below), `prefs.refused` and `chat`; there is no `standings.updated`, the standings are a part of the match push; `resync` and the ack code `RESYNC` are not built (04 §5.6).

| Event | Room | Data |
|---|---|---|
| `match.updated` | match | status, player count, teams |
| `round.created` | match | round summary: season, special, halving, mode, cooldown, range (none while the range is hidden, DECISIONS T52), commitment; for a `phased` round its phase plan and, in a series, its index and the number of rounds |
| `round.countdown` | match | `opensAt`, roster size, teams |
| `round.opened` | match | — |
| `guess.feed` | match | per `feedbackVisibility` ([02](02-game-guess-the-number.md) §6.2): `{ player, guesses }`, plus `value` and/or `feedback` when allowed |
| `guess.result` | player | `{ receiveSeq, value, feedback }`; under Frost sent at `receivedAt + delay` |
| `hint` | player (individual) / match (shared) | Spring Herald text and type |
| `special.fired` | match | `{ special, index, summary }`, e.g. Leaf Fall's removed numbers, Heatwave's new cooldown, a shared halving window |
| `range.changed` | player | individual-mode halving: the player's own new range |
| `player.solved` | match | `{ player, place }` (individual) |
| `round.ended` | match | reason, placings, team results, secret(s), seed when revealed |
| `round.aborted` | match | reason, by |
| `standings.updated` | match | match standings and team standings (deltas, at most 2/s) |
| `prefs.refused` | player | a `phased` round's opening could not apply the player's own pre-pick: `{ roundIndex, code }` ([04](04-software-architecture.md) §4.8 rule 8) |
| `resync` | any | reload state |

### 4.5 Flow of one guess

```
client `guess` ─► gateway: schema, socket seq, rate limit ─► append to round queue (synchronous)
   round actor (one at a time): assign receivedAt
     ─► checks in 02 §5.1 order (platform, game.validate, cooldown last)
     ─► assign receiveSeq ─► game.decide ─► events + signals
     ─► platform: Solved? → placing / winner / end; cooldownEndsAt = receivedAt + cooldown
     ─► add events to current batch
   batch commit (≤ 20 ms) ─► ack to sender ─► `guess.result` to player room (or held for Frost)
                          ─► `guess.feed` / `player.solved` / `round.ended` to match room
```

Budget at 500 players and a 3 s cooldown: about 170 accepted guesses a second for one round, each one queue step of well under 1 ms. Targets are in [09](09-testing-strategy.md) §5.

### 4.6 Metrics (in addition to Bingo 06 §10)

- `smg_guess_total{result}`, `smg_guess_ack_seconds`, `smg_round_queue_depth`, `smg_round_batch_seconds`, `smg_special_lag_seconds`, `smg_frost_delivery_lag_seconds`, `smg_ws_rtt_seconds` (as the client measured it at its previous clock sync), `smg_rounds{status}`, `smg_season_feed_age_seconds` (−1 before the first good answer).
- From Bingo 08 §6: `smg_http_requests_total{method,route,status}`, `smg_http_duration_seconds{method}`, `smg_ws_connections`, `smg_ws_intents_total{type,result}`.
- Labels are route patterns and codes, never match codes or accounts (DECISIONS T96).
