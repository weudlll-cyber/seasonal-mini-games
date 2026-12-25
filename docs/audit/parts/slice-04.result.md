## LEDGER

apps/server/src/integration/jwt.ts | read | no finding
apps/server/src/integration/keys.ts | read | S04-18
apps/server/src/integration/outbound.test.ts | read | S04-6
apps/server/src/integration/outbound.ts | read | no finding
apps/server/src/integration/providers.ts | read | no finding
apps/server/src/integration/publicQueries.ts | read | S04-7
apps/server/src/integration/webhookDelivery.test.ts | read | no finding
apps/server/src/integration/webhookDelivery.ts | read | no finding
apps/server/src/integration/webhookEvents.ts | read | no finding
apps/server/src/integration/webhooks.ts | read | S04-17
apps/server/src/kitOpsPin.test.ts | read | no finding
apps/server/src/league/awards.ts | read | S04-23
apps/server/src/league/boards.ts | read | S04-8
apps/server/src/league/openingStandings.test.ts | read | no finding
apps/server/src/league/profiles.ts | read | no finding
apps/server/src/league/rules.ts | read | no finding
apps/server/src/league/standingsTies.test.ts | read | no finding
apps/server/src/league/standingsTies.ts | read | no finding
apps/server/src/main.ts | read | no finding
apps/server/src/match/accountPrefs.ts | read | no finding
apps/server/src/match/idleClose.ts | read | S04-19, S04-23
apps/server/src/match/idleMinutes.test.ts | read | S04-19
apps/server/src/match/matches.ts | read | S04-1, S04-5, S04-7
apps/server/src/match/play.ts | read | S04-10, S04-20, S04-23
apps/server/src/match/playError.ts | read | no finding
apps/server/src/match/playerFigures.ts | read | S04-1
apps/server/src/match/playerSteps.ts | read | S04-1
apps/server/src/match/prefs.ts | read | S04-11
apps/server/src/match/presence.ts | read | no finding
apps/server/src/match/publicIds.ts | read | S04-1
apps/server/src/match/rosterRules.test.ts | read | no finding
apps/server/src/match/rosterRules.ts | read | S04-1
apps/server/src/match/roundCreation.ts | read | no finding
apps/server/src/match/series.ts | read | S04-16
apps/server/src/match/summary.ts | read | no finding
apps/server/src/match/teams.ts | read | no finding
apps/server/src/match/website.ts | read | S04-7
apps/server/src/privacyData.test.ts | read | no finding
apps/server/src/realtime/chatIntents.test.ts | read | no finding
apps/server/src/realtime/chatIntents.ts | read | no finding
apps/server/src/realtime/gateway.ts | read | S04-4, S04-10, S04-15
apps/server/src/realtime/inOrder.test.ts | read | no finding
apps/server/src/realtime/inOrder.ts | read | S04-4
apps/server/src/realtime/intents.ts | read | S04-4, S04-9, S04-14
apps/server/src/realtime/perKeyAtMost.test.ts | read | no finding
apps/server/src/realtime/perKeyAtMost.ts | read | S04-3, S04-4
apps/server/src/realtime/roomFrames.test.ts | read | no finding
apps/server/src/realtime/roomFrames.ts | read | S04-3, S04-4
apps/server/src/round/actor.test.ts | read | no finding
apps/server/src/round/actor.ts | read | S04-2
apps/server/src/round/batch.ts | read | no finding
apps/server/src/round/delayedRoom.test.ts | read | no finding
apps/server/src/round/delayedRoom.ts | read | S04-2
apps/server/src/round/frost.ts | read | S04-2
apps/server/src/round/gameRunner.ts | read | S04-22
apps/server/src/round/guessLimits.test.ts | read | no finding
apps/server/src/round/guessLimits.ts | read | S04-12, S04-13
apps/server/src/round/liveRound.ts | read | S04-2
apps/server/src/round/pgResults.ts | read | S04-21, S04-23
apps/server/src/round/pgRoundStore.ts | read | no finding

## FINDINGS

### S04-1 [duplication]

- Where: apps/server/src/match/matches.ts:292 (displayNames); match/playerFigures.ts:26; match/playerSteps.ts:22; match/publicIds.ts:73; match/rosterRules.ts:41 and :86
- Today: the rule "a key starting with `bot-` is a bot, anything else is an account id" is written out six times as `startsWith('bot-')`. Three functions (displayNames, playerFigures, playerSteps) each filter the keys the same way and then run their own `SELECT ... FROM smg.accounts WHERE id::text = ANY($1)`. `boards.matchStandings` calls all three in a row with the same keys.
- Simpler: one `isBotKey` / `accountKeys(keys)` helper (next to the player key definition), and one `playerCards(pool, keys)` query returning name, figure and steps in one round trip, which the three callers pick from.
- Owner sees a difference: no.
- Size: small

### S04-2 [two-mechanisms]

- Where: apps/server/src/round/frost.ts:23-76 (FrostHold); round/delayedRoom.ts:46-183 (DelayedRoom); round/actor.ts:119,215-226 (release rides in the batch); round/liveRound.ts:91-121 (`frostCut` versus `delayed.cut()`)
- Today: "keep a committed event back until its due time, then release in log order, and let views show only what was released" exists twice. Frost (guess games) holds events by `deliverAt` with one timer, writes a `HeldDelivered` event and sends a `late` frame. The phased room (Mind Games) holds by `at + viewDelay`, ticks once a second, has its own release sequence `rs`, an extra "last two seconds" timer set, and a `cut`. LiveRound.readers then picks the one or the other for views (`delayed === null ? frostCut() : delayed.cut()`, `actor.seq` or `delayed.seq()`). Two clocks (log seq versus release seq) and two release records (log event versus none, "follows from the log and the clock") for one job.
- Simpler: one hold/release component with a per-event due time and one view cut, used by both; Frost then is "a delay of N on guess answers" and the phased room "a delay of D on room events". At least one shared timer/release core and one `cut()` API.
- Owner sees a difference: no (if behaviour is kept); fewer places for timing bugs (T380/T384 are both patches in the phased one).
- Size: large

### S04-3 [duplication]

- Where: apps/server/src/realtime/perKeyAtMost.ts:16-33; apps/server/src/realtime/roomFrames.ts:27-65
- Today: both are the same leading-plus-trailing window throttle (first call at once, calls in the window folded into one at the window's end, `setTimeout(...).unref()`, an `open` map with an `again` flag). roomFrames adds merging of payloads and a `late` bypass.
- Simpler: build roomFrames on one windowed-fold primitive (key, accumulate, flush), and perKeyAtMost as its trivial case, or drop both for a kit part (see S04-4).
- Owner sees a difference: no
- Size: small

### S04-4 [kit-overlap] [FOR THE KIT]

- Where: apps/server/src/realtime/gateway.ts:25 ("Adapted from Bingo's gateway.ts"); realtime/intents.ts:20 ("Adapted from Bingo's intents.ts"); realtime/inOrder.ts; realtime/perKeyAtMost.ts; realtime/roomFrames.ts; realtime/chatIntents.ts (Bingo 06 §7)
- Today: the socket layer (per-socket strictly growing `seq`, 10 intents/s limit, envelope, per-socket in-order queue, merged room frames, "changed at most once a second", origin/cookie handshake, session-end disconnect) is a copy adapted from Bingo; only the intent list and the frames are Mini Games' own. I found no kit counterpart for these in node_modules/@seasonal/kit (kit has RateLimiter, SessionEnds, guardedFetch); I did not read the whole kit, so not verified.
- Simpler: for the kit: a generic realtime gateway part (handshake, envelope, replay and rate guard, inOrder, window throttle) that each project plugs its intents and frames into. Mini Games and Bingo then share one copy.
- Owner sees a difference: no
- Size: large

### S04-5 [stale-comment]

- Where: apps/server/src/match/matches.ts:266-273
- Today: comment says "The match's running round, else its latest one", but the SQL is only `ORDER BY round_index DESC LIMIT 1` (the latest round, running or not). The real "running round" logic is `Play.runningRound` (play.ts:150) which uses this id and then filters by status.
- Simpler: fix the comment (or rename to `latestRoundId`).
- Owner sees a difference: no
- Size: small

### S04-6 [stale-comment]

- Where: apps/server/src/integration/outbound.test.ts:48-57
- Today: comment says "the last two are 127.0.0.1 as IPv4-mapped IPv6, in hex and dotted"; the list now ends with a third entry, `https://localhost:1/`, so "last two" are no longer those.
- Simpler: "the two before `localhost`" or move `localhost` up.
- Owner sees a difference: no
- Size: small

### S04-7 [duplication]

- Where: apps/server/src/integration/publicQueries.ts:31-54 (openMatches, limit 50) and :67-93 (currentRound `players` from the CountdownStarted roster); match/website.ts:30-45 (LISTED, limit 20); match/matches.ts:145-157 (listMatches, limit 100)
- Today: three queries answer "which matches are open for joining", each with its own filter, limit and its own `count(*) ... match_players ... state = 'active'` subselect. `currentRound.players` counts the frozen roster in the countdown event, while `openMatches.players` counts active players, so the same word `players` means two numbers in the public API.
- Simpler: one open-matches query with the filters as parameters (or a view), one player-count expression. Decide whether `players` in a round is roster size and name it so.
- Owner sees a difference: no (maybe a public API field meaning gets clearer)
- Size: small

### S04-8 [patch-on-patch]

- Where: apps/server/src/league/boards.ts:172-186, 207-220, 223-236, 238-253; boards.ts:36-95
- Today: `entries(game)` / `teamEntries(game)` splice a placeholder text (`'$4'`, `'$3'`, `'$2'`) into the SQL, and every caller (boardPage, boardAround, teamBoard) must know which number the game parameter gets and build `game = board.game === null ? [] : [board.game]` and spread it. `openingStandings` repeats the row-to-MatchStandingView mapping (`withSteps`, `withFigure`, `points`, `wins`) of `matchStandings`.
- Simpler: always pass the game as a fixed parameter (`$N::text IS NULL OR m.game_id = $N`, or sum all games when null) so the SQL text does not change; one `toStandingView(row, steps, figures)` mapper.
- Owner sees a difference: no
- Size: small

### S04-9 [platform-does-game-work]

- Where: apps/server/src/realtime/intents.ts:53-65 (guessValue), :52 (comment)
- Today: the platform's wire schema for a guess is a union that lists the value shapes of today's games (a number, a short code, a list of names "wires", a small record "a cell's numbers; Mind Games' choice and box"), each with hand-picked bounds (32, 16, 16, 8, 4). A game with another shape needs a change here, which the architecture rule ("adding a game never changes platform code") forbids; the game's own schema runs after this one anyway (T122).
- Simpler: bound only by size and depth (`z.unknown()` plus a serialized-size and depth cap, which also covers every future game) and leave the shape to `module.actionSchema`.
- Owner sees a difference: no
- Size: small

### S04-10 [two-mechanisms]

- Where: apps/server/src/match/play.ts:74-75,108-119 (matchListeners, lifecycleListeners); realtime/gateway.ts:114-132 (chat.onEvent, rounds.onCommitted, rounds.onReleased, prefs.onRefused, onMatchChanged); integration/webhookEvents.ts:76-94
- Today: each feature added its own `onX(listener)` array and gateway/webhook code subscribes one by one. `Play` has two listener arrays (match changed, lifecycle) with different shapes for what are both "something about a match changed". Low confidence this is worth merging.
- Simpler: one typed event emitter on Play (`match.changed`, `match.opened`, `match.closed`) with named events.
- Owner sees a difference: no
- Size: small

### S04-11 [magic-number]

- Where: apps/server/src/match/prefs.ts:55-58
- Today: the advisory lock id is the literal `1936552048` (comment: "smpp"), and the shared variant is made by string-replacing `lock(` with `lock_shared(` in the SQL text.
- Simpler: two named SQL constants (or one helper `prefsLock(mode)`) and a named constant for the key.
- Owner sees a difference: no
- Size: small

### S04-12 [dead-code / test hook in production]

- Where: apps/server/src/round/guessLimits.ts:59-64 (aheadClock)
- Today: `aheadClock` ("a minute later at every read") is exported from the production limiter module only for the suites' harness and the e2e test server. Production code carries a test-only clock.
- Simpler: move to the test harness/tools and inject through the existing `now` constructor argument (already there).
- Owner sees a difference: no
- Size: small

### S04-13 [two-mechanisms]

- Where: apps/server/src/round/guessLimits.ts:66-85, 87-147, 149-160
- Today: limits use the kit's RateLimiter (account, http, team, host), but the two abuse counters use a hand-written per-minute counter (`counted` with `Map<string,{minute,n}>`, "signal once when n === over+1"). Settings are re-read from the database every second, and a changed value rebuilds the limiter (`apply`), losing its counters. `allow(accountId, playerKey, httpSession?)` takes the account twice on the socket path (`limits.allow(accountId, accountId)`, intents.ts:124).
- Simpler: use one counting primitive (kit RateLimiter or a kit counter) for the abuse signals as well; take settings from the settings service's change notification if it has one (not verified); drop the duplicated argument on the socket path.
- Owner sees a difference: no
- Size: medium

### S04-14 [patch-on-patch]

- Where: apps/server/src/realtime/intents.ts:204-206 (matchOr), :219-227, :106-111, :142-143
- Today: `matchOr` is a one-line alias for `findMatch`. In `watch`, `if (key !== null && isPlayer)` repeats a check that `isPlayer` already includes. The per-socket limiter lives in a module-level `WeakMap` and is created lazily, instead of in `SocketData` with the other per-socket state. `isPlayer` is also written again in match/prefs.ts:142 (`activePlayers(...).some`), loading the whole roster for one check. `chat.join` parses with `.parse` and relies on `handleIntent` catching the ZodError, while `guessIntent` uses `safeParse` and returns a code itself: two styles in one file.
- Simpler: use `findMatch` directly; one `isActivePlayer(pool, matchId, key)` query; the limiter created with the socket data; one validation style.
- Owner sees a difference: no
- Size: small

### S04-15 [duplication]

- Where: apps/server/src/realtime/gateway.ts:255-261 (cookieValue) versus the HTTP side (auth/sessionPlugin.ts, http/app.ts use a cookie plugin, not read here)
- Today: the socket handshake parses the Cookie header with its own function (including a `decodeURIComponent` that throws on a bad escape, which then reaches the client as the error text of the handshake) while the HTTP routes use the cookie plugin. Not verified that the plugin exposes a parse function.
- Simpler: use the same cookie parse as HTTP, catching malformed input to "no session".
- Owner sees a difference: no
- Size: small

### S04-16 [duplication]

- Where: apps/server/src/match/series.ts:94-101 (roundEnded), :76-91 (state), :66-74 (seriesOf)
- Today: `roundEnded` calls `seriesOf` (one query plus `rounds.series`) and then `state()` which calls `seriesOf` again (a second identical query), then counts played rounds.
- Simpler: give `state` the series as an argument, or return series and state together.
- Owner sees a difference: no
- Size: small

### S04-17 [kit-overlap]

- Where: apps/server/src/integration/webhooks.ts:28,83,141 (sealSeed/openSeed from ../round/seal)
- Today: webhook endpoint secrets are sealed with functions named and located as the round seed's seal (`round/seal`), used with a different derived key. The names say "seed" for a secret that is not one, and the integration module depends on the round module. Whether the kit has a general seal helper was not checked.
- Simpler: a neutral `seal(plain, key)` / `open(sealed, key)` (in config or the kit), used by rounds and webhooks.
- Owner sees a difference: no
- Size: small

### S04-18 [security]

- Where: apps/server/src/integration/keys.ts:95-105; also :65-80 and jwt.ts:162
- Today: when a fetched JWKS does not parse or the fetch yields no keys, `jwks()` stores an empty key list with the current time (`keys = []`, `sets.set(url, {keys, at})`), so for up to 10 minutes (TTL) every token for that provider fails, except that a token with a `kid` triggers a refetch after 30 s. A token without `kid` waits the full 10 minutes. A thrown fetch error is not cached (good) but leaves `keyFor` rejecting with a `FetchRefused`, not a `HandoffRefused`; the caller (not in this slice) must map it. The signature, algorithm, key-type, `crit`, issuer/audience, 60 s lifetime and skew checks in jwt.ts are complete and I found no flaw there.
- Simpler: do not cache an unparsable or empty answer (or cache it only for the 30 s refetch window), and throw one error type from `keyFor`.
- Owner sees a difference: no (sign-in recovers sooner after a bad JWKS answer)
- Size: small

### S04-19 [magic-number]

- Where: apps/server/src/match/idleClose.ts:37-50, :65-70, :82-84; match/idleMinutes.test.ts:19-45
- Today: the development override is spread over three pieces: `idleMinutes(setting, dev)` is only `dev ?? setting`; `devIdleMinutes(env)` has the literal `1_440` and a NODE_ENV test; `IdleOptions.devMinutes` is passed down and read through a `now` getter. The test needs three `loadEnv` variations to cover it.
- Simpler: compute the minutes once at wiring (env decides, a named constant for the day) and give `IdleClose` a single `minutes()` function.
- Owner sees a difference: no
- Size: small

### S04-20 [patch-on-patch]

- Where: apps/server/src/match/play.ts:184-213 (startRound), :140-148, :242-256; file is 282 lines with a 25-line header
- Today: `startRound` grew by features: an optional `roster` (Quick Test), an `auto` flag (series), phased versus guess branches (`round.phased ? everyone : present`, `roster === undefined ? setting : 1`, `round.phased ? 1 : minPlayers`) and a platform-side `NOT_ENOUGH_PLAYERS` check for phased rounds while guess games get the same check from the round's `startCountdown` command (`minPlayers`). The minimum is therefore enforced in two places by two paths. `departed` and `tellMember` also fork on phased. Play also owns teams, prefs, numbers, presence, series memory and lifecycle listeners; it is near the 300-line limit.
- Simpler: one minimum check (in the round command for both kinds, with the phased count passed in) and the three start variants as three small named functions (`startFromPresent`, `startGivenRoster`, `startNextInSeries`).
- Owner sees a difference: no
- Size: medium

### S04-21 [patch-on-patch]

- Where: apps/server/src/round/pgResults.ts:82-94, :49
- Today: to compute standings the code rebuilds domain `PlayerResult` objects from DB rows with filler fields (`solveSeq: null`, `guesses: 0`, `team: null`, `timedOut: false`) only so `scoredPlayers` accepts them; `won` is `r.won ?? r.place === 1` at write time, a fallback for games that do not say.
- Simpler: give `standings` the narrow input it needs (key, points, won, at) as the team standings already do (line 123-128), and make `won` mandatory in the game result contract.
- Owner sees a difference: no
- Size: small

### S04-22 [patch-on-patch]

- Where: apps/server/src/round/gameRunner.ts:133-176
- Today: `live()` builds the actor, the delayed room and the LiveRound through two mutable late-bound variables (`let round = null`, `let delayed = null`) that the actor's callbacks close over, plus a `restored` default object. The order (actor, then room, then `liveRound`, then `restoreHeld`) matters and is explained nowhere except by the code.
- Simpler: create the room first (it needs only `actor.current`, via a getter) and pass `delayed` into the actor deps; or give LiveRound a `setCallbacks` step. At least a comment on the order.
- Owner sees a difference: no
- Size: small

### S04-23 [duplication]

- Where: apps/server/src/league/awards.ts:57-59 and :85-87; round/pgResults.ts:78-79 and :116-119; match/idleClose.ts:58; match/play.ts:102 (`status IN ('created','countdown','open')` and the `RUNNING` set at :69); round/pgRoundStore.ts:236
- Today: the "result staff removed" anti-join (`NOT EXISTS (SELECT 1 FROM smg.round_result_removals x WHERE x.round_id = ... AND x.player_key = ...)`) is pasted in four queries; the list of running round statuses is written as SQL in four places and as a Set in one.
- Simpler: a view `smg.counted_round_results` (results minus removals) and one SQL constant for running statuses.
- Owner sees a difference: no
- Size: small
