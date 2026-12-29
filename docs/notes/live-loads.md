# Live loads: what every push carries and what every page reloads

## Purpose

This note records, as facts with file and line, how the live layer of Seasonal Mini Games works today across all five games (Guess the Number, Safecracker, Bomb Defusal, Seasonal Target, Mind Games): every socket push and what it carries, every page load a push triggers and what it costs the server, every place a page reloads what the push already carries, every mitigation that exists only because of that, and what a page needs on first load and after a reconnect. It also answers why the series runner created Mind Games round 2 late.

It is the input for the rebuild spec of the live layer (written separately by the planner). It contains no design and no code change. Where a claim comes from reading code it says so ("code"); where only a trace of a played match could show it, it says so ("trace needed"). Costs are counted from the code, not measured.

Read at branch `chore/kit-0.68.0` (HEAD 8976e568). Paths are relative to the repository root; line numbers will move.

The live layer is one layer for all five games: the four guess games share `@smg/guess-engine` (their `views.ts` import `boardOf`, `othersGuesses`, `ownGuesses`, `resultGuesses`), Mind Games is the one phased game (`delayedRoom`, series). The web side of every game is pure rendering of `state.game`: the only file under `games/*/web` that mentions a socket, `api(` or a timer is `games/bomb-defusal/web/bombClock.ts` (a clock), so no game screen loads or listens by itself. Everything below on the web side therefore holds for every game.

---

## 1. Every socket push and what it carries

One Socket.IO namespace `/play` (`apps/server/src/realtime/gateway.ts:47-98`), WebSocket only. Rooms a socket is in: `session:<id>` (joined at connect, gateway.ts:174), `match:<matchId>` (public), `match:<matchId>:player:<key>` (own), `match:<matchId>:host`, `chat:<roomId>`.

| Event             | Where sent                                                                                                 | Room (audience)                          | Payload                                                                                                                                               | Rate / merging                                                                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `events` (public) | gateway.ts:78-80 (`toRoom`), from `sendCommitted` gateway.ts:117-123 and `sendReleased` gateway.ts:152-155 | `match:<id>`, every watcher incl. guests | `{ roundId, s, events[] }`, `late: true` for Frost's released events. Each event `{ s, at, event }`, players named by match number (`toPublic`, T104) | Merged per round over `SMG_ROOM_FRAME_MS` (default 100 ms, `config/env.ts:28`, `:110`): first frame at once, the rest of the window as one frame (`realtime/roomFrames.ts:35-58`, window = `perKeyAtMost`). A `late` frame is never merged (roomFrames.ts:45). |
| `events` (own)    | gateway.ts:124-128                                                                                         | `match:<id>:player:<key>`, one player    | `{ roundId, events[] }` (no `s` on the frame; each event has `s`). The player's private game events (feedback, individual hints)                      | One per committed batch that has events for that player. Not merged.                                                                                                                                                                                           |
| `events` (host)   | gateway.ts:129-133 and 156-160                                                                             | `match:<id>:host`                        | `{ roundId, events[] }`, the game's host-audience events                                                                                              | One per committed batch (guess games) / per release (phased).                                                                                                                                                                                                  |
| `match`           | gateway.ts:94-96                                                                                           | `match:<id>`                             | `{ matchId }` only (no change description)                                                                                                            | At most one per second per match, the first at once, calls inside the window folded into one at its end (`realtime/perKeyAtMost.ts:16-33`, window `1_000` at gateway.ts:95).                                                                                   |
| `prefs.refused`   | gateway.ts:89-91                                                                                           | `match:<id>:player:<key>`                | `{ roundIndex, code }`                                                                                                                                | Once per refused pre-pick at a phased round's opening (`match/prefs.ts:154-162`).                                                                                                                                                                              |
| `chat`            | gateway.ts:81                                                                                              | `chat:<roomId>`                          | a full `ChatEventView` (message, deleted, room)                                                                                                       | Per chat event. Applied by the page without a reload (see 3.5).                                                                                                                                                                                                |

Who triggers `match` ("match changed"): everything that calls `Play.changed(matchId)` (`match/play.ts:111-113`). That is:

- `Play.join` after a player joined (play.ts:134); `createRound` (play.ts:168); `startRound` when teams were placed (play.ts:221); `chooseTeam` (play.ts:233); `leave`/`kick` via `departed` (play.ts:254); `close` (play.ts:290).
- The gateway itself: a committed batch that contains `RoundEnded` or `RoundAborted` (gateway.ts:135-137); a socket joining a match room as a player (`intents.ts:219`, presence enter) or leaving it (`intents.ts:232`, presence leave); a socket disconnecting from a room as a player (gateway.ts:197-203).
- `SeriesRunner.roundEnded` after it wrote the next step (`match/series.ts:101`), i.e. a second `match` for every ended Mind Games round, about a second after the one of gateway.ts:136 (the one-per-second window folds them into a trailing one).
- `http/routes/adminRounds.ts:146`, `http/routes/matches.ts:197` (website switch).
- A listener in `dev/quickTest.ts:146-156` runs on every `changed` of a Quick Test match and does one `currentRoundId` query (it is not behind the one-per-second cap, since `Play.changed` calls every listener, play.ts:111-113; only the gateway's listener is wrapped).

What the committed events are (all games). Platform events (`packages/domain/src/round/types.ts:118-197`): `RoundCreated`, `CountdownStarted`, `RoundOpened`, `GuessAccepted`, `Game`, `SpecialFired`, `CooldownChanged`, `PlayerSolved`, `RoundEnded` (with results), `RoundAborted`, `MarginNoted`, `PlayerTimedOut`, `HeldDelivered`, `PlayerEntered`, `MemberChanged`. Their public form (`round/views.ts:167-183` `roomForm`): `GuessAccepted` is reduced to `{ playerKey, receiveSeq, cooldownEndsAt }`, a `Game` event goes to the room only if its audience is `room`, `RoundEnded` is `{ ...event, result }` where `result` is the game's whole result view (secrets after the end), every other event goes out whole. Private `Game` events go to `player:<key>` or `host` (round/views.ts:212-236 `framesOf`). Under Frost the room gets only the `s` of a held event and the event itself at its release (views.ts:221-224).

Per game, what the game puts into those frames (game events with their audience):

- Guess the Number: the engine's `FeedbackGiven` (own, with value, feedback, comment) and `GuessFed` (room, with player, guess count, value, feedback, comment) per accepted guess (golden file `games/guess-the-number/src/golden.recorded.jsonl:5`; the other three guess games use the same engine, not re-verified one by one); `HintGiven` (room, or own in individual mode), `NumbersRemoved` (room), `RangeHalved` (room, or own) (`games/guess-the-number/src/specials.ts:48-100`).
- Safecracker: engine events as above; `HintGiven` (room / own), `DigitsFallen` (room) (`games/safecracker/src/specials.ts:35-53`).
- Bomb Defusal: engine events as above; `HintGiven` (room / own), `WiresHarmless`, `HarmlessOver` (room) (`games/bomb-defusal/src/specials.ts:40-58`).
- Seasonal Target: engine events as above; `HintGiven` (room / own), `AreaHalved` (room / own), `CellsFell` (room) (`games/seasonal-target/src/specials.ts:103-158`).
- Mind Games (phased): `ChoiceMade` (own: playerKey, choice, from, hidden, hide) and `ChoiceFed` (room) per choice (`games/mind-games/src/rules.ts:67-88`). The room never gets `GuessAccepted`, `MemberChanged`, `HeldDelivered` (round/views.ts:189-198 `phasedPublic`).

Phased delivery (Mind Games), the part that differs:

- `sendCommitted` skips the room for a phased round (gateway.ts:123 `if (!round.phased)`) and sends only each player's own events, renumbered with the delayed room's release sequence (`round/liveRound.ts:81-87` `ownFrames`; `frame.s` is undefined on those frames).
- The room's and host's frames come from `DelayedRoom` (`round/delayedRoom.ts`): lifecycle events (countdown, open, end) are released at once when committed (delayedRoom.ts:108-110, `phasedPublic` default branch `delayed: false`); `ChoiceFed` and `PlayerEntered` are held for `viewDelayMs` and released by a once-a-second tick (delayedRoom.ts:28, :64-66), plus exact timers in the last two seconds before `endsAt` (delayedRoom.ts:133-146). The round's end flushes everything held and then sends the end's own form (delayedRoom.ts:100-105). The release goes through the same `toRoom` merge (gateway.ts:85-87 -> 152-155).
- Order inside `gameRunner`: the delayed room sees a batch first, then the commit listeners (gameRunner.ts:152-156). So the room's `RoundEnded` frame is sent before `match.changed` (gateway.ts:136).

---

## 2. Every page load a push triggers, endpoint and server cost

Two hooks, mounted once per match page (`apps/web/src/match/MatchPage.tsx:75-76`): `useMatch` and `useRound`, plus `useSteadyRound` on top. Every page of every viewer (player, host, spectator, guest, the embed host page) does this; there is no server-side per-viewer subscription state beyond the rooms.

| Trigger                                                                      | Page action                                                                                | Endpoint                       | Code                                                                                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| any `events` frame for the shown round (public, own or host)                 | reload the round state 250 ms later, at most four per second (`debounce.keep`, first wins) | `GET /api/v1/rounds/:id/state` | `web/src/live/useRound.ts:148-153`, `FRAME_DEBOUNCE_MS` :52                                                   |
| `connect` / reconnect of the socket                                          | reload the round state at once                                                             | same                           | useRound.ts:154-158                                                                                           |
| mount, or the round id changes                                               | reload the round state                                                                     | same                           | useRound.ts:143-147                                                                                           |
| a state that has Frost's delay and is open                                   | one more state load after `frostDelayMs + 250`                                             | same                           | useRound.ts:137-142, :54                                                                                      |
| a state that is `countdown`                                                  | one more state load `opensAt + 750 ms`                                                     | same                           | useRound.ts:173-189, :56                                                                                      |
| a refused / failed state load (429, 5xx, no answer)                          | retry 1 s later                                                                            | same                           | useRound.ts:113-115, `retry.ts:22,34-37`                                                                      |
| own guess answered (`useAct`)                                                | reload the round state (the caller's own, in addition to the debounced one)                | same                           | `web/src/round/InputRow.tsx:98-109` (:105)                                                                    |
| `match` event                                                                | reload the match                                                                           | `GET /api/v1/matches/:code`    | `web/src/live/useMatch.ts:67-73`                                                                              |
| `connect` / reconnect                                                        | `match.watch` intent, then reload the match                                                | intent + same                  | useMatch.ts:60-71                                                                                             |
| state says the round is over and the match does not yet                      | one match reload per ended round                                                           | same                           | `web/src/live/useSteadyRound.ts:34-38`                                                                        |
| join / leave / host menu / waiting area / website switch / saving a pre-pick | `refresh()` = reload match and round state; pre-pick save reloads the match                | both                           | MatchPage.tsx:150-153, `match/GamePrefs.tsx:65`, `JoinLeave.tsx:44`, `HostMenu.tsx:150`, `WaitingArea.tsx:70` |
| a refused load / watch                                                       | retry 1 s later                                                                            | same                           | useMatch.ts:52, :63                                                                                           |

Every load of either endpoint goes through `oneAtATime` per hook instance (`web/src/live/oneAtATime.ts:15-35`): at most one in flight, at most one more queued behind it. So per page at most two round-state requests and two match requests are in flight at a time, and a page asks for as many as the frames and `match` events let it (4/s for the state, 1/s for the match, by the two caps).

### 2.1 Cost of `GET /api/v1/rounds/:id/state` (`http/routes/rounds.ts:147-166`)

- Request hook (every `/api/` request, `auth/sessionPlugin.ts:98-117`): `findSession`, one `UPDATE smg.sessions ... RETURNING` with three subselects (`auth/sessions.ts:115-132`): one write and one pool query per request. It runs before the rate check (sessionPlugin.ts:101 then :107-111), so a request refused with 429 has already cost this query. The per-session limit is 120 calls a minute (`auth/rateRules.ts:24`), i.e. two a second.
- `rounds.get` (in memory for a live round; `round/rounds.ts:227-241` loads from the database only for a round not in memory).
- `viewOf(round, viewer)` -> `roundView` (`round/views.ts:114-151`): in memory, per viewer. Platform part with the whole roster (`rosterPart` :41-66, every player) plus the game's own view for that viewer (`views.player` / `views.spectator`).
  - Guess games (`packages/guess-engine/src/views.ts:40-70`, `board.ts:109-139`): `othersGuesses` flattens every player's guesses, sorts them all and keeps the newest 60; `boardOf` rates every player over all their guesses and sorts. Work grows with total guesses of the round, per viewer, per load, on the one Node event loop.
  - Mind Games (`games/mind-games/src/views.ts:111-143`): `linesBefore`, `finalsBefore` and `seatsBefore` scan all moves of the round per viewer per load.
  - Secrets: the views take the viewer and the release cut (Frost's or the phased room's), and `role: 'result'` with the results/secrets only once the round is `ended` and announced (`round/views.ts:125-139`). Filtering is therefore per viewer inside the view code, not cached across viewers.
- `playerCards(pool, rosterKeys)` (`match/playerCards.ts:49-73`): one query (`accounts WHERE id = ANY(...)`) for every rostered player's name, figure and steps. It is read again on every load although names and figures do not change during a round.
- `numbers.ready` (in memory after the first load; `match/publicIds.ts:88-90`), then `forViewer` -> `toPublic`, a recursive walk of the whole answer replacing every account key by the player's number (publicIds.ts:28-41), per viewer.
- So: 2 pool queries (session, cards; 1 for a guest without account keys) plus CPU that grows with players and guesses.

### 2.2 Cost of `GET /api/v1/matches/:code` (`http/routes/matches.ts:106-110` -> `http/routes/matchDetails.ts:75-119`)

All sequential awaits on the one pool. For a signed-in player in a guess game, counted from the code:

1. session `UPDATE` (hook)
2. `findMatch` (matches.ts:70)
3. `activePlayers` (matchDetails.ts:81)
4. `playerCards` for all players + host (:85)
5. `currentRoundId` (:87)
6. `teamLocked` (:95, only a signed-in player; a JSONB containment query over `round_events`, `match/teams.ts:40-48`)
7. `teamStandings` (:106)
8. `standingsOf` -> `matchStandings` (`league/boards.ts:42-64`): 1 query + a second `playerCards`; if none ended yet and a round has begun, a second `activePlayers` (boards.ts:122-128)
9. `phasedParts` (:63-73): `series.state` runs `seriesOf` (one query on `rounds`, series.ts:51-59) for every game, a phased series adds `stateOf` (series.ts:67-83); `prefs.own` (one query, prefs.ts:100-111) runs for every signed-in player of every game, because the condition is `youPlayer && viewer !== null` (matchDetails.ts:71) and does not ask whether the game has pre-picks.
10. Host only: `settings.view` (a store load with a 1 s cache, `admin/pgSettingsStore.ts:10-11, 27-56`); closed/aborted match only: `matchEnd` (2 queries, `match/summary.ts:43-77`).

That is 11 to 12 queries for a player (13 in a phased series), about 8 for a guest, each waiting its turn on a pool of 10 (`db/pool.ts:27` `max: 10`; no setting changes it). In memory: `rounds.get`, presence, `numbers.ready`. The `round.status` in the answer is the in-memory status (:105), which runs ahead of the database (see 4.3).

The planner's "about 12 sequential queries" matches.

### 2.3 What a round end loads

At a round end every page gets (a) the room's `RoundEnded` frame -> a state load 250 ms later, which for an ended round builds the result view (`round/views.ts:125-139`; for Mind Games `resultOf`, `games/mind-games/src/views.ts:151-170`), (b) the `match` event from gateway.ts:136 -> a match load, (c) `useSteadyRound`'s own match load (useSteadyRound.ts:34-38, coalesced by `oneAtATime`), and for Mind Games (d) the second `match` from `series.roundEnded` about a second later. So per page at a round end: at least 1 state load plus 1 to 3 match loads, about 13 to 37 queries per page, issued within a second or two, while the server is also writing the round's results (section 5).

### 2.4 Rate of loads while a round runs (code, per page)

State loads: bounded by 4 a second per page, in practice one per 250 ms for as long as frames come. For the guess games a frame comes at least every `roomFrameMs` (100 ms) while anyone guesses, so a page in a busy round sits at its cap. For Mind Games the room frames come once a second at most (tick) plus lifecycle frames, and each player's own frame triggers the same load on that player's own page. Match loads: bounded by 1 a second (gateway cap) and by `oneAtATime`; they come with presence changes, joins and round ends, not with play. With P pages watching one match the server sees up to `4P` state requests a second (`8P` pool queries a second plus the views' CPU), which the per-session limit of 2 requests a second turns into 429s for a page that exceeds it (each still costing its session query).

---

## 3. Where a page reloads instead of applying what the push already carries

### 3.1 The rule in the client

`useRound.onFrame` (useRound.ts:148-153) does two things with a frame: it puts the frame's events into `feed` (shown only after the state holds their `s`, `heldBy` useRound.ts:85, T124) and it starts the 250 ms reload. The state itself (`roster`, `cooldownEndsAt`, `guesses`, the game's `game` view, `seq`, `status`, `results`) is never changed from a frame; it comes only from the reload. The feed is not an input of the views: it feeds `RoundLog` and the banners (`round/RoundBody.tsx:125-129`). So the frame is currently a "something changed, reload" signal plus a log line. `useMatch` does the same with `match`: the push has no content (`{ matchId }`), the page reloads everything.

Frames carry information the page could use: the `GuessAccepted` room form has `playerKey`, `receiveSeq`, `cooldownEndsAt` (round/views.ts:169-175); the `RoundEnded` frame carries the end event and the whole result view (views.ts:178-179). The page uses none of it for state.

### 3.2 The four guess games (Guess the Number, Safecracker, Bomb Defusal, Seasonal Target)

- Every accepted guess of anyone: a room frame (merged per 100 ms) to all pages -> each page loads the whole round state again (2 queries plus a per-viewer view over all players and all guesses plus `toPublic` over the answer).
- The guesser's own page loads in addition at once after the answer (InputRow.tsx:105), then once more through its own debounce (the frame of its own guess), so one guess can make the guesser's page load twice within about 300 ms (both through `oneAtATime`, so they do not overlap).
- A player's private events (feedback) also trigger a load on that player's page (own frame, same `onFrame`).
- Specials (hints, falls, halvings) are frames like any other; each one is another full load on every page. `HeldDelivered` and Frost's release are `late` frames plus the Frost follow-up load (useRound.ts:137-142), a second load per answer under Frost.
- The room's own result at the end: the frame carries the whole result; the page reloads it anyway (2.3).
- Differences between the four are only in the game views (each is the engine's `boardOf`/`othersGuesses` plus game fields: GTN range, fallen numbers, hint; Safecracker digits; Bomb Defusal wires; Target area and cells) and in which special events exist (section 1). The load pattern is identical.

### 3.3 Mind Games (phased)

- Room frames arrive only from the delayed room: lifecycle at once, `ChoiceFed` and `PlayerEntered` as released by the once-a-second tick (delayedRoom.ts:64-66, :133-146). Each release is a frame -> each page loads the state 250 ms later. The state view itself is built "at the cut" of the same delayed room (`liveRound.ts:102-108`, `delayed.cut()`/`seq()`), so it holds what the frame holds, plus the counts and lines the view computes from the moves (`games/mind-games/src/views.ts:133-143`). The data of a released `ChoiceFed` frame is therefore the same data the reload then fetches again.
- A player's own `ChoiceMade` goes to that player's room as an own frame -> a load on that page. `useOwnPart` saves a pre-pick and then reloads the match (`GamePrefs.tsx:65`).
- Opening: `play.prefs.apply` runs one `round.prePick` per active player, each awaited before the next (`match/prefs.ts:154-162`); each pre-pick is one actor submit that answers only after its batch commit, so an opening with many stored pre-picks is that many sequential batch commits (each a pool connection and a transaction; `round/actor.ts:152-176`, :243-269). Each commit also sends an own frame to that player.
- Round end: the room's `RoundEnded` frame and the first `match` as for the guess games, then a second `match` from `series.roundEnded` (series.ts:101), then the next round's creation and start: `changed` from `createRound` (play.ts:168), `CountdownStarted` frame (every page loads state of the new round), `RoundOpened` frame, and `match` -> match load (new `round.id`, so `useRound` switches round and loads its state, useRound.ts:143-147).
- The series runner's own state (`series.played`, `nextAt`) reaches the page only inside the match load (`matchDetails.ts:70`, `series.state`). There is no push for "the pause ends at T". The pause countdown on the page is computed from `nextAt` of the last match load.

### 3.4 Series runner and the match page

`SeriesStatus` and `NextRound` only post the host's "start next round" (`web/src/match/SeriesStatus.tsx:43`); they read `match.series`. A page gets news of the next round only by `match` -> reload.

### 3.5 What is applied without a reload (the counter-examples)

- Chat: `chat` frames are applied to the list in place (`web/src/chat/useChat.ts:80-119`, `apply` :63-70); `chat.join` fetches the history once and again after each reconnect.
- The embed host page only reads `events` frames for `RoundEnded` and posts a message to the host site (`web/src/embed/embedHost.ts:125-144`); no load.
- `prefs.refused` is applied to state in place (`GamePrefs.tsx:44-58`).
- The clock offset comes from three `time.sync` intents per connect (`web/src/live/socket.ts`, `syncClock`).

---

## 4. Server side: who sends, per viewer work, and the series runner

### 4.1 Sending is cheap, the loads are not

The push side is one `emit` per room plus one per player with own events (gateway.ts:104-138); `toPublic` runs once per frame (not per viewer) for the room, once per own frame. The cost per viewer sits on the load side (2.1, 2.2). The server does no per-viewer work when it sends, and Socket.IO fans the room frame out. This is also why the `roomFrames` cap exists: with 500 players a batch commits every 20 ms and the socket writes were two thirds of the server's time (roomFrames.ts header).

### 4.2 Other work a committed batch or round end does on the same pool

On every committed batch of a phased round: `delayed.add` (in memory). On a committed `RoundEnded`, listeners that all use the one pool (`db/pool.ts`):

- `round/pgRoundStore.ts:149-180` `append`: the transaction itself (4.4).
- `round/runtime.ts:104-118`: `recordWords` (1 `UPDATE`, `match/summary.ts`) and `series.roundEnded` (4 queries: `matchById`, `seriesOf`, `stateOf`, the `INSERT ... scheduled_actions`; series.ts:86-102).
- `chat/roundLines.ts:109-120` -> `post` :92-107: `chat.provider()`, a round-index query, `displayNames` of the winner (guess games), `chat.ofMatch`, `chat.systemLine` (insert plus a `chat` frame).
- `integration/webhookEvents.ts:80-94`: `roundFacts` and `placings` queries, then an enqueue.
- Quick Test matches: one `currentRoundId` per `changed` (quickTest.ts:146-156).

Each of these is fired without waiting for the others, and all queue on the same pool as the page loads.

### 4.3 The server's view runs ahead of the database

The actor applies a command to the in-memory session when it is submitted (`round/actor.ts:159`), and writes the batch after `batchMs` (default 20 ms, `config/env.ts:106`) or `batchMax`, in order, one transaction per batch; frames and replies go out only after the commit (actor.ts:243-257). So `GET state` and the `round.status` inside `GET matches/:code` already say "ended" while the end's transaction is still waiting for a connection or running. The match's standings, `series.played` (a `count` of rounds with `status = 'ended'`, series.ts:71-83) and the scheduled next step only exist after that commit. The client has a guard for this (`useSteadyRound`, 5.1), and the round route says so in a comment ("The view runs ahead of the log by the batches still being written", rounds.ts:201).

### 4.4 The round-end transaction (code)

`PgRoundStore.append` (pgRoundStore.ts:149-180):

- `leagueRules()` first (a settings read, outside the transaction) when the batch ends the round (:150).
- `inTransaction` begins with `await pool.connect()` (`db/pool.ts:48`): the batch waits for a free connection like every query.
- Inside, one connection, sequential statements: `insertEvents`, the `rounds` update, `scheduled_actions` updates; `writeResults` (`round/pgResults.ts:30-61`): one `INSERT` per player result (:36-53), one per team (:54-59), then `refreshMatch`: read of all results, a game-id read, `DELETE FROM match_standings`, then one `INSERT` per player (:88-99), then team standings; then `awardMatch` (`league/awards.ts:72-104`): two `DELETE`s, `eligible`, `periodsFor`, two `INSERT`s per period, a distinct-accounts read and `refreshEntries` (awards.ts:131-156), which deletes and rebuilds `league_entries` for the touched accounts and `team_league_entries` for the whole period (:149).
- With P players that is about 2P + 25 statements on one connection held for the whole transaction, after the wait for the connection. `refreshEntries` deletes and re-inserts rows other round ends of the same period also delete: two round ends of different matches in the same league period can wait on each other's row locks while each holds a pool connection (SQL fact; whether it happened in a run is trace needed).
- `onCommitted` listeners (frames, `match.changed`, `series.roundEnded`, chat line, webhooks) run only after `append` returned, so every one of them is late by the transaction's full wait.

### 4.5 The series runner and why round 2 can come late

The path (all code):

1. Round 1 ends. Actor commit -> `onCommitted` -> `seriesOf` listener (`round/runtime.ts:104-118`) -> `series.roundEnded(round)` (`match/series.ts:86-102`). It runs only after the end's transaction committed (4.4), then does 4 pool queries in sequence, the last inserting `scheduled_actions(kind = 'match_autostart', due_at = ended_at + pauseMs)`. `ended_at` is the round's own end time (`INSERT ... r.ended_at + make_interval`, series.ts:94-100), not the insert time, so a late insert does not move `due_at`; it only makes the row overdue the moment it exists.
2. The scheduler (`round/scheduler.ts`) is one loop on the same `pool` (runtime.ts:142 passes the same `pool` the whole runtime uses; there is one pool per server, pool.ts:27). Every `SMG_SCHEDULER_POLL_MS` (default 100 ms, env.ts:108) it runs one `UPDATE ... WHERE id IN (SELECT ... FOR UPDATE SKIP LOCKED)` claim query (scheduler.ts:79-92), a pool query like any other, then runs the claimed rows strictly one after another in write order (`for (const row of rows) await this.runOne(row)`, scheduler.ts:91), and the next tick is scheduled only after the whole tick finished (scheduler.ts:61-69, `finally` -> `setTimeout`).
3. `runOne` for `round_open` / `round_time_up` awaits `round.run(...)` (scheduler.ts:98-101), which resolves after that round's batch commit (actor.ts:257). So one slow commit of any round of any game holds the whole scheduler, including every `match_autostart`, until it finishes.
4. For the series row: `series.due` claims the row (1 query, series.ts:105-116) and awaits `fire` (series.ts:163-181): `matchById`, `runningRound` (`currentRoundId`), `next_settings` read, then `Play.createRound` (`runningRound` again, `newRound`: `seasons.inSeason`, `settings.view`, `settings.values`, `Rounds.create` -> `PgRoundStore.create`, a transaction with `pool.connect()`, `setMatchStatus` on a `lobby` match, `rememberNext`, `changed`; `match/roundCreation.ts:60-101`, play.ts:156-170), then `Play.startRound` (`activePlayers`, `numbers.load`, `rosterFor`/`admit`, `settings.values`, `round.run(startCountdown)` which awaits the batch commit, and `fixTeams`; play.ts:203-224). About 15 to 20 sequential pool operations, 2 to 3 of them `pool.connect()` for transactions, then the scheduler writes `done_at` (scheduler.ts:104).
5. Pool queueing: the pool has 10 connections (pool.ts:27). When more requests are waiting than connections, `pg-pool` serves the waiting requests in arrival order (library behaviour, not in this repository). Every sequential await in 4 therefore re-enters the back of the queue that the page loads of 2.1 to 2.3 are filling. A task of N sequential awaits takes about N times the queue wait, not one wait. Together with the long round-end transactions of 4.4 holding connections, this is how seconds of queue wait become minutes for a task with 15-20 steps.
6. If the pool is not the cause: `SERVER_BUSY` (rounds running >= `match.maxConcurrentRounds`, default 20, `packages/contracts/src/settings/platform.ts:75-79`, `Rounds.create` rounds.ts:205-209) makes `series.due` throw `NotYet` and the row comes again every 2 s (scheduler.ts:38, :108-114, series.ts:115, :135-146). With five games running at once it is unlikely to reach 20, but it is the one other code path that delays round 2 without the pool.

What the code proves: the series step shares the pool with the page loads (one pool, one scheduler loop, strictly sequential, no priority); the next round needs 15-20 sequential pool operations after a scheduler claim that itself queues; `series.played` and the series' next-step row exist only after the round-end transaction commits, and that transaction first waits for a connection and then runs about 2P + 25 statements; `series.roundEnded` runs only after that commit with 4 more queries. Nothing in the live layer (no request abort handling, see 5.3) reduces the load when the pool is behind.

What only a trace could show: how long the round-end transaction waited for its connection and ran (`pool.connect()` wait versus statements); which pool queries were queued at that time and for which endpoint (there is no pool metric today: `waitingCount`/`totalCount` are not read anywhere in `apps/`); whether `runDue` was blocked by an earlier row (a `round_time_up` of another round) and for how long; whether `league_entries` row locks serialised two round ends; whether `NotYet` fired. The two numbers in the run (round 2 about 215 s after due, `series.played` changing 100 s after round 1 ended) are both consistent with a queue wait of the commit followed by a second queue wait for the 15-20-step creation, but the code cannot split them. Note on measurement: `series.played` is read through `GET /matches/:code` (the driver's `series()` loop, `e2e/play/driver.ts:141-148`, polls it every 2 s), so the time it was seen includes that request's own wait (2.2) as well as the commit.

---

## 5. Mitigations that exist only because of this

| Mitigation                                                                            | Where                                                                             | What it compensates                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One `match` a second per match, the first at once, the rest folded                    | `gateway.ts:92-96`, `realtime/perKeyAtMost.ts:16-33`                              | Every `match` makes every page reload the whole match; "a thousand players entering would otherwise mean a thousand reloads per page" (found by the 1 000-player load check). The cap bounds match loads per page to 1 a second; it does not shrink what one load costs (12 queries). |
| Room frames merged per 100 ms window                                                  | `realtime/roomFrames.ts:35-58`, `SMG_ROOM_FRAME_MS` env.ts:28,110                 | The socket writes were two thirds of server time at 500 players (every committed batch = one write per watcher). Compensates frames being sent per batch; unrelated to loads except that it bounds frames per second per page to about 10.                                            |
| State load debounce, 250 ms, first call wins                                          | `web/src/live/useRound.ts:52,152`, `useTimerSlot.ts:39-44` (`keep`)               | Every frame makes the page reload the state; without it a busy round means one load per frame. Bounds to 4 loads a second per page.                                                                                                                                                   |
| `oneAtATime` for the state load and for the match load                                | `web/src/live/oneAtATime.ts:15-35`, used at useRound.ts:107 and useMatch.ts:46    | A page told of changes faster than the server answers stacked requests, took all browser connections, and the round state waited behind the match loads ("measured: 6-8 at once on each of 12 pages", useMatch.ts comment).                                                           |
| `LIVE_LOAD_TIMEOUT_MS = 30_000` for both loads (kit default 10 s)                     | `web/src/live/retry.ts:24-29`, passed at useRound.ts:111 and useMatch.ts:49       | A load cut at 10 s and retried 1 s later left the server still working on the first request, "so the queue never empties and no page gets the result (measured: 15 pages, 29 bots, none within 120 s)". Compensates the loads being slower than the cut.                              |
| Retry of a failed load 1 s later (`RETRY_MS`), also on 429, 5xx and "no answer"       | `retry.ts:22,34-37,43-52`; useRound.ts:113-115; useMatch.ts:51-52                 | The per-session API budget (120 a minute) spent by the burst of loads (T185: "Opens in 0 s" stayed), and loads that got no answer (the kit's status 0). Each retry is another request.                                                                                                |
| Retry of a refused `match.watch`                                                      | `useMatch.ts:60-66`                                                               | The socket's limit of 10 intents a second (`realtime/intents.ts:108`) hit when a page changes match; the watch is what makes the page receive anything.                                                                                                                               |
| `useSteadyRound`: keep the last state until the match was loaded after the end        | `web/src/live/useSteadyRound.ts:22-43`                                            | State and match are two loads at two times; the state says "ended" (in memory, 4.3) before the match shows the standings. Compensates the two-load design; adds one more match load per round end.                                                                                    |
| Feed events shown only once the loaded state holds their `s`                          | `useRound.ts:82-86` (`heldBy`)                                                    | "A frame arrives before the reload that brings its effects" (T124): list and panels disagreed for 250-310 ms. Compensates that the frame's content is not applied to the state.                                                                                                       |
| Frost follow-up load, countdown follow-up load, load on connect                       | `useRound.ts:137-142`, :173-189, :154-158                                         | A frame can be missed (reconnect, countdown frame lost); the page never trusts frames, so it loads again by timers. Each is a full load.                                                                                                                                              |
| Server: `Rounds` keeps live rounds in memory, `numbers` in memory, settings cache 1 s | `round/rounds.ts:227-241`, `match/publicIds.ts`, `admin/pgSettingsStore.ts:10-11` | Hot-path queries of the loads. Reduce but do not remove per-load queries.                                                                                                                                                                                                             |
| Server: Delayed room tick of 1 s and room merge                                       | `round/delayedRoom.ts:28,64`, as above                                            | Limits Mind Games' frames to about one a second (also the reason Mind Games' load rate per page is lower).                                                                                                                                                                            |
| Scheduler leases, `NotYet` every 2 s                                                  | `round/scheduler.ts:28-30,35-38,107-114`                                          | Not caused by the loads; it is the path of 4.5 point 6 (server busy).                                                                                                                                                                                                                 |

---

## 6. What a page needs on first load and after a reconnect

These stay full loads (the state of a thing the page never saw). Facts of what is fetched today:

First load of a match page:

- Shell: `GET /session` (`web/src/shell/session.tsx:94`), `GET /games` (`web/src/lobby/games.ts:32`, loaded once per page), chat config (`useChat.ts:45`, `GET /chat/config`), embed config on an embed page (`embedHost.ts:45`).
- Socket connect, then three `time.sync` intents for the clock offset (`web/src/live/socket.ts` `syncClock`).
- `match.watch` intent (`intents.ts:203-224`: one `findMatch`, for a player an `activePlayers`, join of `match`, `player:<key>`, `host` rooms, presence enter + `changed` for a player), then `GET /matches/:code` (full details: roster with names, figures, steps, standings, team standings, series, own pre-picks, host defaults).
- `GET /rounds/:id/state` for the round in `match.round` (full view of the viewer: platform part, roster, the game's view, results after the end).
- `chat.join` (history of the room, `intents.ts` -> `chatIntents.ts`).
- For the match form, `GET /seasons/current` when the host form opens (`match/roundFields.tsx:228`).

After a reconnect (`connect` event again; the socket client does not look at `socket.recovered`; `connectionStateRecovery` with a 2 minute window is configured on the server, gateway.ts:54):

- `useMatch`: `watch()` again, then match reload (useMatch.ts:60-71). `useRound`: state reload (useRound.ts:154-158) and the Frost follow-up. `useChat`: `chat.join` again (useChat.ts:110-111). `useClockOffset`: three `time.sync` again (socket.ts). `useOwnPart`: nothing.
- Events missed while away are not replayed to the page. The page recovers state by the reload; the feed (log lines, banners) misses what happened in the gap. Frames carry `s`, but the client does not compare it to detect a gap.
- Not verified here: whether `connectionStateRecovery` restores `socket.data.rooms` of the gateway after a recovered reconnect (the rooms themselves are restored by Socket.IO; `rooms` in `SocketData` is the gateway's own bookkeeping for presence and `unwatch`, gatewayTypes.ts).

What a page can only get from a full load (not from any push today): the roster's names, figures and steps; the match's players and teams; standings and team standings; the series state; the host's next-round defaults; the viewer's own pre-picks; the viewer's own view (own guesses, own deadlines `ownInactivity`, the plan, `commitment`) of a round it had not seen; the secret after the end (the result). What pushes already carry that a load re-fetches: the events since the last load (public forms, own events), the end with its result, the fact and kind of a change (`match` only says "changed").

---

## 7. Summary of the counts (from code, not measured)

- Per page, while a round runs: up to 4 state loads a second (2 queries plus a per-viewer view over all players/guesses/moves plus `toPublic`).
- Per page, at a round end: 1 state load + 1 to 3 match loads (11 to 13 queries each), within about two seconds, while the end's transaction (about 2P + 25 statements, one connection) and 8 to 10 more queries of the end listeners are running on the same 10 connections.
- Per player or host action in the room: none beyond the above (no per-action push to each page except the room frame, which every page answers with the load).
- Series runner: 4 queries after the end commit, then 15 to 20 sequential pool operations to create and start the next round, behind the same queue.

---

## 8. Open questions

1. Time split of the late round 2 and the late `series.played`: how much was the wait for a pool connection in the round-end transaction, how much the statements, how much the `runDue` loop being held by an earlier row, how much the 15-20 sequential waits of `fire`. Needs per-request server duration plus the pool's `waitingCount` over time (no such metric exists, see 4.5), or timestamps around `inTransaction` in the trace.
2. Whether concurrent round ends serialised on `league_entries` / `team_league_entries` row locks (awards.ts:131-156) in the played match (five games ended close together), and whether any `SERVER_BUSY` / `NotYet` happened (scheduler log is silent on it).
3. Whether a page's 30 s cut load stacked on the server: the code allows it (the browser's `AbortSignal` ends the fetch, kit `apiClient.js:52,101-106`; nothing under `apps/server/src/http` observes an aborted request, no `signal` or `close` handling, and the pg queries of the handler cannot be cancelled by it; the retry starts 1 s later, retry.ts:22, useRound.ts:114). The count and times on a runner need the trace. The addenda on this are the planner's; recorded here only as code fact.
4. How many pages and which sessions a played match has: the per-session limit of 120 calls a minute (2 a second) is below the state load cap of 4 a second, so a page in a busy round gets 429s (each costing the session `UPDATE`) and retries. Whether the played-match pages are limited this way needs the trace.
5. Whether the state's `seq` and `s` of frames are enough to apply a frame to the state without a reload for each game (the guess games' `GuessAccepted` public form carries only `playerKey`, `receiveSeq`, `cooldownEndsAt`; `GuessFed` carries player, count, value, feedback, comment; the board's ranking, others' log and the fallen special views are computed server-side from all guesses). This is a design question for the spec, not answered here.
6. `prefs.own` for every signed-in player of every game (matchDetails.ts:71) and `seriesOf` for every game (series.ts:51-59): both are queries that return nothing for games without a series or pre-picks. Recorded as fact; whether to keep them is the spec's.
7. The e2e driver's own polling (`e2e/play/driver.ts:113-129` `untilResult`: match + round state every 2 s per game, `series()` :141-148: match every 2 s) is load on the same server and the same per-session limit; its share is not part of this survey.

---

## 9. The model: Bingo's live protocol, and what fits our games

Source: `weudlll-cyber/seasonal-bingo-royale`, branch `chore/kit-0.68.0` (c8f4877c), read through a temporary shallow fetch outside every project folder (nothing written to that repository, folder removed afterwards). Paths below are in that repository.

### 9.1 What Bingo does (facts)

- One log per match, one `seq` per event. The server holds per match a shared replay in memory and extends it with the published events, with no log read per step (`apps/server/src/realtime/liveSteps.ts` header, `step()` :103).
- Events published within `STEP_WINDOW_MS = 40` become one step (liveSteps.ts:31). A step is built once and sent twice: the room frame `events` to `match:<id>` (liveSteps.ts:109) and one `own` frame per socket (liveSteps.ts:130). Room frame = `{ s, since, events[], match?, view{...} }` (`apps/server/src/view/stepFrames.ts` `roomFrame`); parts that did not change are left out (`leaveOutUnchanged`); the player list, cuts and stage points ride in only when the step changes them. Own frame = the viewer's own part (own cards, effect timeline, followed player's watched cards).
- The page holds the state and applies each step to it: `onEvents` keeps the room frame, `onOwn` pairs it by `s` and calls `applyStep` (`apps/web/src/game/matchRoom.ts:45-65`, `packages/contracts/src/view/liveHeld.ts:118-153`). No request per step.
- Gap rule: `applyStep` returns null if `step.since !== held.seq` or `own.s !== step.s` (liveHeld.ts:123) or the viewer's timeline does not fit (:107); the page then calls `load(false)` (matchRoom.ts:55-59), which fetches only `GET /matches/:code/state?since=<held seq>` (`useLiveMatch.ts:53-57`; server `apps/server/src/http/routes/matches.ts:66-88`, `matchViews.ts` `events = replay.renamed.slice(since)`), merged by `mergeAnswer` (liveHeld.ts:64-77, a delta keeps the player list and cut facts it leaves out). A frame at or below the held seq is dropped (matchRoom.ts:46).
- Fetches never overlap; one delta waiting is enough, because it fetches everything since the held seq (`useLiveMatch.ts:44-52`).
- Full load only at first load and at every (re)connect: `watch()` resets the held step, sends `match.watch` and calls `load(true)` (matchRoom.ts:40-44, :71-72); `useLiveMatch.reload` is the other full load (explicit).
- `match` carries the summary and replaces it in the held state (host flag kept, matchRoom.ts:66-76). A clock-driven change has a timer fallback "so the screen never depends on a push it may have missed" (`useLiveMatch.ts` `useRefreshAtStartTime`, one delta load a second after the announced start).
- Invariant, stated in the header and tested on the server (`apps/server/test/liveSteps.integration.test.ts`): after every step the held view equals a full state answer at that seq. The held data is display data only (client computes nothing the server decides).

So per step the server does one in-memory build plus one cheap per-socket own frame, and a page does no request; requests occur only for a gap or a (re)connect.

### 9.2 What fits our games

1. Round state, as a sequence. We already have the pieces: a per-round `seq` in the log (`round/actor.ts:228-231`), frames with `s` and events with `s` (gateway.ts:117-122, views.ts:225), a state answer with `seq` (`round/views.ts:124`, `liveRound.ts:107`), and a client that already drops an answer older than the shown one (`useRound.ts:62-80` `take`). What is missing is the pairing and the rule: frames carry no `since`, the page never compares `s` to what it holds (it only reloads), and there is no "events after seq" request. The rule "apply a step in order, otherwise fetch only after the held seq, full only on (re)connect" has the same shape here.
2. Per-socket own frame. Bingo's `own` frame has its counterpart in our own-audience frames (gateway.ts:124-128, `match:<id>:player:<key>`): the server already builds a per-player part. Today it is a separate unpaired emit (no `s` on the frame, no pairing with the room frame), so the page cannot know a step is complete; Bingo pairs room and own by `s` (matchRoom.ts:55).
3. Phased rounds (Mind Games). The delayed room already is a step source with its own sequence: released events are numbered by a release sequence `rs` (`round/delayedRoom.ts:76-79`, :162-173), views use the same sequence and cut (`liveRound.ts:81-87,102-108`), "a state answer never shows more than the frames did" (delayedRoom.ts header). That is exactly the invariant Bingo states (held view equals a full answer at that seq). The view's parts are folds of released events (counts, lines, seats from the moves before the cut, `games/mind-games/src/views.ts:111-143`), so a page could hold them and apply releases.
4. `match` with content. Bingo's `match` replaces the held summary; ours is `{ matchId }` only (gateway.ts:95). The match details are mostly small facts that change by identified events (join, leave, team, status, round created) and a round end (standings, series). Carrying them in the push is the same move as Bingo's `match` and room-frame `players` (stepFrames.ts, `changesPlayers`).
5. Reconnect. Same as ours today in kind: full load on `connect` (useMatch.ts:70-71, useRound.ts:154-158). What Bingo adds is that a gap during a session is a delta, not a reload, and the reset of the held step at connect.
6. Timer fallbacks stay. Our `useOpening` (useRound.ts:173-189) and the Frost follow-up (:137-142) are the same idea as `useRefreshAtStartTime`: a clock-driven change must not depend on a push.
7. Batching. Bingo's 40 ms step window against our 100 ms room merge (`roomFrames.ts`, env.ts:28) and the 1 s `match` cap: the batching exists on both sides; Bingo's keeps the content, ours (in the `match` case) folds calls into a content-less signal.

### 9.3 What differs, and why it matters for the rebuild

1. The state is a view, not a fold the client can replay. Bingo's held state is the event list plus small facts (`QuickTestResult`: events, players, cuts, `ownerStatus`), and the screens derive display from it ("Display data only"). Ours is built server-side per viewer: secrets, Frost cut, the phased cut, the board ranking over all players' guesses, `ownGuesses` / `othersGuesses` (the newest 60 of all players, `packages/guess-engine/src/views.ts:40-70`, `board.ts:109-139`). The repository rule is that the client never computes feedback, placings or standings (CLAUDE.md, Architecture). So in our case "apply the step to the held state" means the step must carry the changed parts of the view (a patch per viewer), not just the events; a pure event append is enough only for the log and banners (which the feed already does).
2. Seq is not monotonic for the room under Frost. A held event sends the room only its `s` with `event: null`, and its content later in a `late` frame that repeats earlier seqs (gateway.ts:115-116, views.ts:221-224, roomFrames.ts:45). Bingo's `since === held.seq` rule assumes a strictly advancing room seq. A Frost round needs its own rule (the `late` frame is a patch at an earlier seq, not a gap).
3. Own frames carry the same `s` for different events in a phased round: `ownFrames` stamps every own event with the delayed room's current release sequence (`liveRound.ts:81-87`), not a seq of its own, and a player's own choice (`ownOf`, `games/mind-games/src/views.ts:146-149`) is live while the room is delayed. They cannot be used for gap detection; the own part needs its own counter or must be keyed differently from the room's.
4. The match has no event log or seq. Bingo's match is one log; ours is rows (players, teams, standings in `match_standings`, team standings, series count from `rounds`, prefs) read by 11-13 queries (section 2.2). The nearest thing to a seq is `smg.matches.version` (bumped in `setMatchStatus`, `match/matches.ts:262-267`), which counts status changes only. A "delta since seq" for the match needs a defined version or changed-parts list; the current `changed()` call sites (section 1) are the list of reasons.
5. Per-viewer content in the match answer: `youHost`, `youPlayer`, `teamLocked`, `myPrefs`, `nextRoundDefaults` (matchDetails.ts:89-95,113,71). Bingo keeps `youHost` out of the room frame and keeps the held value (matchRoom.ts:72, applyStep `youHost: held.match.youHost`). Ours has more of these, and `you` numbering (`forViewer`, T104) must also apply to anything pushed to the room.
6. Round end writes the standings in a database transaction, and the round state is ahead of it (section 4.3). Bingo publishes events after the engine stored them; ours publishes after commit as well (actor.ts:243-257) but the match's standings are DB rows built in that commit (`pgResults.ts:60-99`). A pushed end must carry or follow the standings, or the page must be told which part is still to come; `useSteadyRound` exists today for exactly this ordering.
7. The series is DB state (`series.ts:67-83`), with a scheduled next step and `nextAt`; Bingo has nothing like it in the frame. `nextAt` is known at the moment `roundEnded` writes the action (series.ts:94-100) and could ride the end; `played` equals the count of ended rounds after the end's commit. Not a fold of round events, so it needs its own piece in the push.
8. Where the cost sits. Bingo moves the work to a single in-memory build per step (+ a cheap own frame per socket) and removes the request. In ours the per-viewer work is today on the load side (section 2.1); a patch push would move per-viewer view building to the sender (O(sockets) per step, like Bingo's own frames), so the number of per-viewer builds per step, not the number of requests, becomes the thing to bound. Bingo accepts per-socket own frames at its step rate; our step rate is the guess rate (100 ms merge) for guess games and about 1 s for Mind Games.
9. Games differ in how much a step changes. Guess games: each accepted guess changes the guesser's own list and cooldown and every viewer's others-log and board (`log`, `ranking`), so the room patch is wide for the board and narrow for the rest. Mind Games: a release changes counts, lines, seats, `inRound`; own part only `own`. Round end: everything (results, secrets, standings) for every game, which is a full load by Bingo's own standard (a part that does not fit fetches).
10. Frames are not the only input: `state` and `match` today answer requests that also happen after the viewer's own actions (guess answer: InputRow.tsx:105, joins, prefs saves, host menu). Bingo's model has the same kind (explicit `reload`, full); those stay explicit loads.

### 9.4 Open questions from the comparison

1. Is a viewer-specific patch per step acceptable for the guess games' board and log, or does the board/log stay a (cheaper, per-round cached) load? (Section 9.3 points 1, 8, 9.)
2. What is the match's sequence: the match `version`, a per-match counter bumped by every `changed` reason, or a list of changed parts in the push? (9.3 point 4.)
3. Frost: patch at an earlier seq or a new seq for the delivery? (9.3 point 2.)
4. Phased own frames: separate counter from the release sequence? (9.3 point 3.)
5. Round end: one push that carries the end, the standings and the series step in order, or the end first and the standings when written? (9.3 points 6, 7.)

---

## 10. Decisions (2026-12-29)

Aim: pushes carry the change; a page does a full load only on first load, on (re)connect and when it detects a missed push. The cushions that exist only because every push made every page reload (`gateway.ts:92-96` one "match changed" a second, `apps/web/src/live/oneAtATime.ts`, `LIVE_LOAD_TIMEOUT_MS` 30 s in `retry.ts:24-29`) go once nothing needs them. The model is Bingo's `matchRoom.ts` (section 9). Answers to the open questions of sections 8 and 9.4:

1. Per-viewer views stay built by the server, never folded on the client. After each committed batch the server builds the round's public view once and each recipient's own part (own events, hidden fields, Frost and phased cuts) and pushes them in the frames it already sends (room frame, player frame, host frame). No page loads for a push.
2. Gap detection uses a per-recipient frame counter (round frames per round, match frames per match), not the event seq: Frost repeats and phased own frames share seqs. A page that sees a counter jump does one full load of that thing.
3. The match gets a revision counter that goes up on every match change. The "match" push carries the new revision and the changed public parts (players, connected, round, team standings, standings, series, ended). Viewer-specific parts that change in play (`teamLocked`, `myPrefs`, `youPlayer` after a join or leave) go in that viewer's own frame. `youHost` and `nextRoundDefaults` stay in the full load.
4. Round end is pushed too: after the end transaction commits, the push carries the round's result and the new standings and series state. No page loads at a round end. The series runner's next round is a push as well.
5. Order at round end: the result push follows the commit; a page that gets the next round's frame before the result treats it as a gap (full load once).

Pieces (one commit each): this note; server round pushes and frame counters; web `useRound` applies pushed state; match revision and match pushes with `useMatch`; round end and series (including the late creation of Mind Games' round 2); removal of the cushions nothing needs; `matchDetails` queries together if they are on the first-load path.

---

## 11. Frame protocol (piece 2)

This is what the server sends since piece 2 and what pieces 3 to 5 follow. The old fields (`roundId`, `s`, `events`, `late`) are unchanged; a page that ignores the new ones works as before (it still reloads on every frame until piece 3). Code: `packages/contracts/src/http/frames.ts` (the shapes and the rules a page runs), `apps/server/src/round/roundPush.ts` (counters and pushes), `apps/server/src/realtime/roundOut.ts` (what goes out when), `apps/server/src/realtime/roomFrames.ts` (the merge, which now hands the round on).

### 11.1 The frame

Every round frame on the `events` message has four more fields:

- `ch`: the channel, `room` (everyone in `match:<id>`), `own` (one roster player, `match:<id>:player:<key>`) or `host` (`match:<id>:host`).
- `e`: the epoch, a short id of the server's round object. A recovery creates a new object, so a new epoch; every count then starts again.
- `n`: the counter of this channel for this round, one frame after the other (1, 2, 3, ...).
- `view` (room and own frames only): the push of the viewer's round view, `{ seq, set, gone?, full? }`. `set` holds the parts that changed, each whole, by name: the platform keys (`status`, `roster`, `endsAt`, `ownInactivity`, `role`, ...) and the game's own view split by its keys (`game.log`, `game.ranking`, `game.counts`, ...); a game view that is no plain object is the one part `game`. `gone` names parts that no longer exist. `seq` is the view's own `seq` after the push (the state answer's). `full: true` says `set` is the whole view and replaces the held one (it keeps only what the state answer adds: `names`, `steps`, `figures`, `you`, `frames`). Players are named by their number in the match, as in every frame (T104). Parts are absolute, never relative, so applying one twice does no harm.

`applyView(held, push)` in the contracts does the application; `splitView(view)` is the cut into parts.

### 11.2 The counter (what gap detection uses)

The counter is not the event `s`: Frost's `late` frames repeat earlier seqs and a phased round's own frames share the release seq. It counts frames, per round and per recipient audience:

- `room`: one count for the round, shared by everyone in the match room. It counts the frames that actually go out, after the 100 ms merge (a merged frame is one, a `late` frame is one). Everyone in the room receives every one of them, so the count is the same for all.
- `own`: one count per roster player. It counts the own frames sent to that player. A player with no socket in their room is skipped and not counted (nobody could have received it).
- `host`: one count for the round's host frames.

A page holds, per channel, `{ e, n }` of the last frame it applied (or the counter its state answer was built at). `frameStep(held, frame)` decides: `apply` when the epoch is the same and `frame.n === held.n + 1`; `stale` when the epoch is the same and `frame.n <= held.n` (drop it); `gap` for anything else (another epoch, a jump, or nothing held yet). A `gap` is one full load of the round state.

### 11.3 Reconnect and first load

`GET /rounds/:id/state` now carries `frames: { e, room, own, host }`: the counters at the moment the view was built (read in the same step, with no await between, so a frame is either counted in the answer or comes after it). `own` is the viewer's own count when the viewer is on the roster, else `null`. The page sets its held counters from the answer; the next frame on a channel is `n + 1`. Frames that arrive before the answer (the page already joined the room) are dropped by `stale`; those that arrive while the answer is still on the way must wait for it and then go through the same rule (piece 3 buffers them). Socket.IO's reconnect is a full load as today: the page resets its held counters at `connect` and loads the state again; nothing is replayed to it. A page whose role changes (a spectator who joins the roster) sees an own frame it holds no counter for, which is a gap, and loads once.

### 11.4 Who gets which view

Two layers, never mixed:

- A spectator, guest or host who is not on the roster takes the view only from `room` frames.
- A roster player takes the view only from their own `own` frames. Their view differs from the room's: their own guesses, the log without their own lines, their row and best guess on the board, their deadlines, in Mind Games their `own` choice and the `own` flag of the lines. They still get the room frames, for the events (feed, banners) and the room counter, but not for the view.
- At the end (`role: 'result'`) the room's push is the whole result view, once (`full: true`), and it is everyone's: an own frame at the end carries events and no view. A page that holds the player layer takes the result from the room frame and drops the own layer.

### 11.5 What a frame carries, per game

The parts are what the game's views produce; nothing is game-specific in the protocol (a game plugs in as before).

- Guess games (Guess the Number, Safecracker, Bomb Defusal, Seasonal Target). Room frame, after each merged window: the platform parts that changed (`roster` with the guess counts and cooldowns, `status` and times at lifecycle changes) and the spectator's `game.log` (everyone's newest 60), `game.ranking` (the board), the game's specials (`game.removed`, `game.newest`, `game.hint`, fallen cells and the like). Own frame to each listening player at the same moment: what changed in their own view (`game.log`, `game.ranking` with their row, ...). The own frame of a batch with the player's own events (the feedback of their guess) goes out at once with `game.guesses` and `ownInactivity`, not after the window. A part that did not change is left out.
- Mind Games (phased). Room frames come only from the delayed room's releases (lifecycle at once, choices once a second): the view is built at the delayed room's cut, so `game.counts`, `game.entrants`, `game.inRound`, `game.lines`, `game.seats` and `roster` show what the release showed and no more. A player's own frame goes out at their commit (their `game.own`, at once, with the view at the cut) and at every release (the feed parts with the `own` flags). The own events keep the release sequence as their `s`, as before; the counter is the own count.
- Frost. A held answer sends the room only its `s`; its content comes in a `late` frame, which is a frame like any other (its own `n`) with the view built at that moment, so the delivery shows in `game.log` and the board. The page needs no follow-up load for it.
- The end. The room's end frame carries the whole result view (`full`), as the event `RoundEnded` already carried the result. What happens to the match at the end (standings, series) is piece 5.

### 11.6 What is built once and what per socket

Once per merged room frame: the spectator view of the round (`LiveRound.view(null)`), its split into parts, the compare with the last parts sent (by their JSON), the translation to numbers of the changed parts. Per listening roster player, at each room frame and at each commit that holds their own events: the player's own view (`LiveRound.view(key)`), the same split and compare against what was sent to that player, and the translation of what changed. A player whose room has no socket is not built (`forgetOwn` forgets what was sent, so their next frame carries every part). The expensive pieces of a view are the guess engine's board and log, computed per viewer from all guesses: this per-socket cost moves from the page load (up to 4 a second per page, plus the queries) to the sender (at most 10 a second per listening player, bounded by the room window). A shared computation of the board and log per state (one sort, then each viewer's own row) is the follow-up if the load check shows the sender is the bottleneck.

### 11.7 Known limits and what is left

- The state answer is built from memory that runs ahead of the commit by up to one batch (4.3), so a held view can be a batch ahead of its counter. Parts are absolute and each frame is built after its commit, so the next frame brings the held view level, with one exception: a part that changed in the uncommitted batch and changed back in the next one is not in the frame (it equals the last part sent) and the page keeps the value it loaded. It needs two batches inside one merge window that undo each other; the round's end (full) corrects it.
- The match has its own revision and counters (section 13).
- The end's push of standings and the series step, and the late creation of round 2, are piece 5.
- Piece 3 must: hold `{ e, n }` per channel from the state answer; buffer frames that arrive while the first answer is on the way; apply `view` by the layers of 11.4; keep the timer fallbacks for clock-driven changes (the countdown's opening, Frost's delivery by its `late` frame) until a push makes them unnecessary.

---

## 12. Web (piece 3)

`useRound` (`apps/web/src/live/useRound.ts`) no longer reloads on a frame. The holder `holdRound` (`apps/web/src/live/heldRound.ts`) is the whole rule; `stepRound` is its pure part (`frameStep` and `applyView` of the contracts).

What the page holds: the last state answer and the counters it was built at (`frames`, per channel `{ e, n }`). A frame on `room`, `own` or `host` is `apply` (the next one: its `view` goes onto the held state, its events into the feed, the held `n` moves), `stale` (dropped) or `gap`. The view comes from two layers: a viewer with no own counter (spectator, guest, host off the roster) takes it from room frames; a roster player (own counter not null) takes it from own frames only. At `role: 'result'` the room's one whole push (`full`, `set.role === 'result'`) replaces everybody's view and own frames no longer change it. The held `seq` never goes back (11.7). Frost's `late` frame is a frame like any other.

When it loads (all full loads of `GET /rounds/:id/state`, one at a time through `oneAtATime`):

- first load and a change of round (`useRound.ts:122`); frames that arrive while no counters are held (before the first answer, after a reconnect, after a gap) wait (at most 200) and go through the rule once the answer is taken (`heldRound.ts` `take`);
- every (re)connect of the socket (`useRound.ts:125-128`): the counters are forgotten, the waiting frames dropped, the state loads;
- a gap (counter jump, other epoch, an own frame the page holds no counter for): the frame is dropped, the counters are forgotten, one load is asked for (`heldRound.ts` `receive`); frames that follow wait for the answer, so one gap is one load;
- explicit loads stay: `reload()` after the viewer's own guess (`round/InputRow.tsx:105`), joins, pre-picks, the host menu and the waiting area (`refresh()` in `match/MatchPage.tsx`); the answer replaces the held state and counters (an older one is dropped);
- the retry of a refused load, a second later (`retry.ts`, unchanged).

What was removed from `useRound.ts`: the reload after every frame and its 250 ms debounce (`FRAME_DEBOUNCE_MS`, the `debounce` timer slot), and the Frost follow-up load (`FROST_SLACK_MS`, `reloadAndFollow`): the server pushes Frost's delivery as a `late` frame with its view (11.5), and a reconnect is a full load that already holds what was released. `useTimerSlot` stays for the retry only. `RoundStateView.frames` and the frame's `ch`, `e`, `n` are required in the contracts now.

What keeps a timer: `useOpening` (`useRound.ts:144`), one load at `opensAt + 750 ms` while the state is a countdown. The opening itself is pushed (`RoundOpened` frame with `status`), but the page's room watch (`useMatch`) can join after the state answer, and a frame between the two is never seen: no later counter shows a gap until the next frame, which in a quiet countdown can be a long time (T127). It is Bingo's `useRefreshAtStartTime`: a clock-driven change must not depend on a push the page may have missed. If a load still finds the countdown (clocks apart) the new state arms it again.

Left for the later pieces:

- The end (piece 5): the room's full push replaces the view, so the page needs no state load at the end. `useSteadyRound` (`useSteadyRound.ts:37-39`) still loads the match (and, through `refresh`, the round state) once per ended round because the match standings and series are not pushed yet; it goes with piece 5.
- A room frame whose events do not change a roster player's own view leaves that player's `seq` where it was, so the feed waits for the next own frame (`heldBy`): nothing wrong is shown, an event can show a frame later. `heldBy` stays until the feed is built from applied frames in one step.
- `oneAtATime` and `LIVE_LOAD_TIMEOUT_MS` were still used by the state load; both are gone (piece 6, section 15).
- The match side (`useMatch`) applies pushes too (section 13).

---

## 13. Match (piece 4)

The `match` message is no longer a signal. Code: `packages/contracts/src/http/frames.ts` (`MatchCounters`, `stepMatch`), `play.ts` (`MatchPushView`, the part names), `apps/server/src/match/matchParts.ts` (the parts, built for the answer and for the push), `matchPush.ts` (counters and the compare with what was sent), `apps/server/src/realtime/matchPublisher.ts` (one build per change, in order) and `matchOut.ts` (reads and sockets), web `apps/web/src/live/heldMatch.ts` and `useMatch.ts`.

### 13.1 Revision, counters, epoch

- `Play.changed(matchId, { why, who? })` names its reason: `joined`, `left`, `kicked`, `presence`, `team`, `created`, `started`, `ended`, `series`, `website`, `admin`, `closed` (the call sites of section 1). `matches.version` is not used: it counts status changes only.
- The revision is the room's count of `match` pushes, kept in memory per match (`MatchPush.roomN`). One push is one revision; a push carries every change since the one before, so the count has no gaps and every watcher sees every revision. A change goes up by one only if it changed a public part: a change that changes nothing sends nothing and counts nothing. Changes of one window fold into one build and so into one revision (the reasons are all served, the count is of pushes).
- Each player has an own count (their own parts, section 13.3). A page holds `{ e, room, own }` (`MatchDetailsView.frames`); `own` is null for a viewer who is not a player. `frameStep` of the contracts judges both channels (`stepMatch`): the next one is applied, a held one is dropped, a jump, another epoch or an own push the page holds no count for is a gap (one full load).
- The epoch is a short id of the server's record of the match. It is new after a restart (the record is in memory only, no migration) and after the record was forgotten, which happens after the last push of a closed or aborted match; a page that holds the old epoch sees a gap on its next push or at its next load.
- `GET /matches/:code` (`matchDetails.ts`) reads the counters first, with no await before, then builds the parts. A push after that read comes to the page as the next one; what a push before it changed is in what is read next. The parts are built by the same functions as the push, so `held = answer` after each push (tested on a fake world, `matchPublisher.test.ts`). Limit, as in 11.7: a public part that changed and changed back between the answer's read and the next build is not sent (it equals what was last sent) and the page keeps the value it loaded until that part changes again.

### 13.2 What the room's push carries

`{ code, ch: 'room', e, n, set }`, `set` holding the public parts that differ from what was last sent, each whole: `status`, `showOnWebsite`, `host`, `players`, `connected`, `round` (id and status), `teamStandings`, `standings`, `series`, `ended`. Built once per change (`publicParts`, about 10 queries once for the match, not once per page), compared by JSON with the last parts sent and translated to numbers once (T104, `toPublic`). The first push of a match carries every part. `forViewer` of the answer and `toPublic` of the push use the same numbers.

### 13.3 What a player's own push carries

`{ code, ch: 'own', e, n, set }` to `match:<id>:player:<key>`, only with `you` (number), `youPlayer`, `teamLocked`, `myPrefs`, and only for the players a reason can change: `started` (everyone who listens: the team is fixed, O26), `left` and `kicked` (that player). A player nobody listens for is skipped and not counted (`forgetOwn`: their next own push carries every part). This is one count per player, not the room's: a page that is no player has no own count and an own push for it is a gap. `youHost` and `nextRoundDefaults` are not pushed (full load). A pre-pick saved by the viewer is an explicit load (`GamePrefs.tsx:65`); account pre-picks are not pushed.

### 13.4 Web

`useMatch` holds the answer and its counters (`holdMatch`), applies pushes (`stepMatch`) and shows the result, with no request. Pushes before the first answer, after a reconnect or after a gap wait (at most 200) and go through the rule once an answer is taken. An answer whose room count is behind what pushes already brought (two loads crossing) keeps the held public parts and takes only `youHost`, `youPlayer`, `you`, `teamLocked`, `myPrefs`, `nextRoundDefaults` from it (they are the viewer's own, newer by their action).

Loads that remain (all `GET /matches/:code`, one at a time through `oneAtATime`):

- first load, and every (re)connect of the socket (`useMatch.ts:79-82`, `watch`, which forgets the counters first);
- a gap (`useMatch.ts:53`, `heldMatch.ts` `receive`);
- explicit `reload` after the viewer's own actions: join, leave, host menu, waiting area, website switch, pre-pick (`JoinLeave.tsx:44`, `HostMenu.tsx:150`, `WaitingArea.tsx:70`, `WebsiteSwitch.tsx:35`, `GamePrefs.tsx:65`, `MatchPage.tsx:151`): the viewer's own join or leave changes `youPlayer`, `you` and their own room, which the page enters by its rewatch (`useMatch.ts` `useRewatch`), so a push cannot bring it;
- `useSteadyRound.ts:37-39`: one match load per ended round, while the round state says ended and the match does not yet. Piece 5.

Where a push cannot cover a case: `youHost` and `nextRoundDefaults` (a host's own action reloads); the viewer's own join (the page is not in its own room yet); a player who left on this page can get one own push that is a gap if it is sent before the rewatch (one extra load).

### 13.5 Server cost and the window

The cap of one build a second per match stays (`matchOut.ts` `MATCH_WINDOW_MS`, `perKeyAtMost`): it no longer protects pages from reloads, it bounds the server's builds (`publicParts` is about 10 queries) when many players enter at once, and builds of one match run one at a time (`matchPublisher.ts`). Piece 6 should keep it. Own parts cost two queries per listening player once per round start (`teamLocked`, `myPrefs`): bounded, but a round with a thousand players asks 2 000 at its start; a batched query is the follow-up if the load check shows it. A failed build sends and counts nothing and logs; the own targets it had claimed are lost (the next change of the public parts is unaffected).

### 13.6 Left for pieces 5 and 6

- Piece 5: `useSteadyRound.ts:37-39` and the round end: the end's room push and the match's `ended` push are two pushes (the match's follows the commit, the round's end frame is before it, gateway order 1: `roundOut.ts` `sendCommitted`); `series` carries `nextAt` only with the `series` change that `SeriesRunner.roundEnded` makes after its inserts, a second push per ended Mind Games round.
- Piece 6 (done, section 15): `oneAtATime` and `LIVE_LOAD_TIMEOUT_MS` in `useMatch` removed.

---

## 14. Round end and series (piece 5)

### 14.1 The end order

Code: `apps/server/src/round/roundEnd.ts` (the order), `rounds.ts` (`onEnding`, `afterEnd`), `gameRunner.ts` (starts it at the commit of an ending batch, before the delayed room sees it), `apps/server/src/realtime/roundOut.ts` (what waits), `gateway.ts` (the match step), `matchPublisher.ts` (`ended` is built at once, `built()` says when).

After the transaction that ends (or aborts) a round has committed, steps run one after the other: (1) `SeriesRunner.roundEnded` writes the next step (`match_autostart`), (2) the match change `ended` is built and pushed at once, outside the 1 s window, with `round`, `standings`, `teamStandings`, `series` (`played`, `nextAt`) and `ended` in the one push. Everything the round sends for that batch (the room's end frame with the whole result, the own and host frames, a phased round's delayed-room release) waits behind the steps, in its order (`afterEnd`). So the match push comes first and the result after it: the page holds the match with the round's end before it holds the result, which equals what a fresh load gives. Guarantee: per round, the frames of the end batch never go out before the match push of the end was sent; a failed step is logged and the next goes on; the wait is bounded (`END_WAIT_MS` 5 s), after which the frames go out and the match push follows as the next one (a page applies it, no gap). The `series` change reason is gone: `roundEnded` tells nothing itself, the end's push carries the series state, so a Mind Games end is one match push, not two.

### 14.2 Web

- No page load at a round end. `useSteadyRound` lost the "ahead" guard and its match and round reload (the match is never behind the result); it keeps one job: the last round's state stays while the next round's state loads (no loading line between two rounds).
- A frame of another round while the held round is not over (the next round's frame before the result) is a gap: the held counters are forgotten and the held round loads once (`heldRound.ts`). After the result it is ignored.
- Next round: the match push of `created` names the new round (`round` part); the page switches and loads that round's state once (first load of a round it never saw; this load stays). The round's own frames follow with counters.
- What stays and why: `heldBy` (`useRound.ts`) serves T124 (events shown once the state holds their `s`), not the end order, so it stays. `useOpening` stays (clock-driven opening).

### 14.3 Loads that remain at and around a round end

Per page: the first state load of the next round (`useRound.ts` first load on a round change); explicit loads after the viewer's own actions; a gap; a reconnect. No load for the end, the standings or the series. Not covered: a page that loads (first load or explicit `refresh`) inside the few milliseconds between the round's in-memory end and the commit can read standings that are one round behind (4.3); the end's match push (standings changed) corrects it.

### 14.4 Late creation of Mind Games round 2

First, the contention source: the page loads at a round end (1 state load and 1 to 3 match loads, 13 to 37 queries per page, section 2.3) are gone since pieces 3 and 4 and now this one; what the server still does at an end per match is the end transaction, `roundEnded` (4 queries), one match build (about 10 queries, once per match, not per page), the chat line and webhook queries.

What code proves for the lateness that is independent of page loads:

- `scheduler.ts:91` (before): the claimed rows ran strictly one after the other and each `round.run` awaited its batch commit, so five rounds timing out together queued their end transactions behind each other, and the series' `match_autostart` row waited behind them. Fixed: the rows of one round still run in order, different rounds side by side (`scheduler.ts` `runDue`). Test: `scheduler.test.ts`.
- `pgResults.ts:36-59, 93-99, 122-128` (before): one INSERT per player result, per team and per standings row, so the end transaction held its pool connection and row locks for 2P+25 round trips. Now one multi-row statement (`unnest`) per table: about 25 statements whatever P. Behaviour identical (same rows, same order). Covered by the Postgres integration tests that end rounds (for example `test/resultWon.integration.test.ts`, series and league suites); CI is the first run of this SQL, it was not run locally.
- Proven by code only as a count, not as time: these statements are milliseconds on a local database, so they cannot by themselves explain 215 s. The one mechanism in code that can is waiting for a pool connection (`db/pool.ts:27`, 10 connections) behind many page loads, which pieces 2 to 4 removed. Whether row locks on `league_entries` / `team_league_entries` (`league/awards.ts:131-156`) serialised concurrent round ends of matches sharing accounts in the played match, and how long `pool.connect()` waited, only a trace can show (no pool metric exists).

Not changed: `SeriesRunner.fire` (`series.ts`, 15 to 20 sequential operations through `Play.createRound` and `startRound`, each with in-memory effects): merging it into one transaction is a larger change, to be decided with a trace taken after pieces 2 to 5. The scheduler's `SERVER_BUSY` path (4.5 point 6) is unchanged.

### 14.5 Left for the next session

- Piece 6 and 7: done, section 15.
- A trace of a played match after this piece: round 2 creation delay, `pool.connect()` waits, lock waits on `league_entries`.
- `fire()` in fewer round trips, only if that trace shows it matters.
- The played-match proof that closes the BACKLOG row "Live loads".

---

## 15. Cushions (piece 6) and the first load (piece 7)

Each cushion of section 5, judged on the code as it is after pieces 2 to 5. A page now loads only at first load, reconnect, a gap and its own actions, so a cushion that bounded loads per push has nothing to bound.

Removed:

- `oneAtATime` (`apps/web/src/live/oneAtATime.ts`, used by `useRound.ts` and `useMatch.ts`): removed. It stopped a page stacking loads that every push asked for. Now at most a handful of loads exist (first, reconnect, gap, the viewer's own action), and a gap forgets the counters so later frames wait: one gap is one load. Crossing loads cannot corrupt held state: `holdMatch.take` keeps the held public parts when an answer is behind its room count (`heldMatch.ts` `behind`, `withViewerOf`); `holdRound.take` drops an answer with a lower `seq` than the held state (`heldRound.ts:136`); an answer with the same `seq` and older counters only sets the counters back, which the next frame shows as a gap and one more load puts right (no wrong state is shown). The test that proved sharing is now one that proves each asked-for load is made (`useMatch.test.tsx`).
- `LIVE_LOAD_TIMEOUT_MS` 30 s (`retry.ts`, passed at `useRound.ts` and `useMatch.ts`): removed; the loads take the kit's own limit (`DEFAULT_TIMEOUT_MS = 10_000`, kit `dist/apiClient.js:50-52`, by not passing `timeoutMs`). The reason for 30 s was a retry 1 s after a cut load that left the server's request running (nothing under `apps/server/src/http` observes an aborted request, 8.3), stacked by loads at every push. A load that gets no answer in 10 s is still a failed load and still retried 1 s later (`retryable`, status 0): that is the T185 retry and it stays, for the first load and the reconnect load. A hung request is therefore retried by us at most once a second, with no storm behind it.

Kept:

- Retry of a failed load 1 s later, and of a refused `match.watch` (`retry.ts:22`, `useMatch.ts` `watchRetry`): they serve a failed first load or reconnect load (T185).
- `useTimerSlot` (`live/useTimerSlot.ts`): now only the retry's slot; nothing else needs it.
- `useOpening` (`useRound.ts`): clock-driven opening that a missed frame must not hold up (T127), not a reload cushion.
- `heldBy` (`useRound.ts`): T124, events shown once the state holds their `s` (note 12, 14.2); not a reload cushion.
- Room frame merge, 100 ms (`realtime/roomFrames.ts`, `SMG_ROOM_FRAME_MS`): bounds socket writes per watcher (two thirds of the server's time at 500 players), unrelated to loads; it is batching.
- The match window, 1 s (`realtime/matchOut.ts` `MATCH_WINDOW_MS`, `perKeyAtMost`, `matchPublisher`): kept, renamed in its comment as batching. It folds the changes of one match into one build (`publicParts` is about 10 queries): without it forty bots' presence at a round start would be forty builds and forty pushes. It no longer protects pages from reloads. `perKeyAtMost` stays (also used by `roomFrames.ts`); the `ended` change bypasses it.
- Rate limits (`auth/rateRules.ts` `api` 120 a minute, the socket's 10 intents a second, `round/guessLimits.ts`): protections with their own reasons, and settings defaults do not change here; pages no longer reach them by loading (state loads were 4 a second per page against 2 a second allowed).
- Server memory (`Rounds`, `numbers`, settings cache 1 s) and the delayed room's 1 s tick: not reload cushions.

Piece 7, `matchDetails` on the first-load path (full load at first open and every reconnect): the independent queries run together, same parts. `publicParts` (`match/matchParts.ts`): after `activePlayers`, `playerCards` and the latest round, `teamStandings`, `series.state` and `matchEnd` start together (at most five queries), then `standingsOf`, which needs the cards and the round. `ownParts`: `teamLocked` and the pre-picks together, and a game without pre-picks (`Rounds.hasPrefs` false) asks for none (`Prefs.save` refuses them for such a game, so no row can exist; the answer was `null` before too). `matchDetails.ts`: the viewer's own parts, the host's defaults and the match's numbers together (at most four). Bound: five at once, then four, on a pool of 10: one full load never takes the pool whole, and the waiting requests behind it are served in arrival order. The push build uses `publicParts` too, so its ten queries are also shorter in time. Not changed: `seriesOf` still runs for every game (skipping it needs the game's series capability, which is not a pure no-op to prove here). Test: `match/matchParts.test.ts` (fakes show the queries start together).

## Fix after the first CI run

CI run 52609216808 (45c3c78d): two Mind Games journeys (39, 40) showed `p3 chose Summer` for the players' names. Cause: `names`, `steps` and `figures` come only with a state answer (`rounds.ts:163`, `applyView` keeps them as `ANSWER_ONLY`, `contracts/src/http/frames.ts:95`), and the roster is empty while a round is `created` and is frozen at `startCountdown` (`domain/round/lifecycle.ts:145`). A page that took its answer at `created` (the match push names the round, the page loads it once) got the roster by a frame, with no names; before the rebuild every frame loaded the state again, which hid it. Fix at the cause: `holdRound` (`web/src/live/heldRound.ts` `unnamed`, `shown`) asks for the one full load when an applied frame brings a roster player the held `names` do not name; the frames after it wait for the answer, as at a gap. A roster that is known stays quiet, so it loads once per round at most. The guess games have the same frozen roster, so they are covered by the same rule. Test: `live/useRoundPush.test.tsx` (a roster arriving after a `created` answer loads once, a frame waiting for the answer shows the names). The piece-2 tests compared the held view with a state answer built by the server, which carries the names the push never does; the missing case was a roster that changes after the answer.

## Fix after the standalone played match

Standalone played match 52624120556 (head 921beed7): every match ran to its end and every page showed every result (1.2–4.8 s after the round's end for the games with a round end the clock sets, before the nominal end where the round ended early), the match answer loaded 0 times per page (1 in four matches), the round state 2 times per page in the four guess games, and **47–70 times per page in Mind Games** (about 16 a round, on all four pages alike, a load every 3–5 s while a round runs; re-run 52628594692 with the loads by second and status: all 200, so no refusal or retry). Cause: a phased round lists a player in the view's roster only after their first action (`views.ts` `rosterPart`, rule 5), the roster of the round itself holds every match player from `startCountdown`; the state answer named only the view's roster (`rounds.ts` `rosterKeys(view)`), so each player entering during the round was a roster player the held `names` did not name, and the `unnamed` rule of the fix above asked one full load for each. The statement above ("at most once per round") held for the guess games only. Fix at the cause: the state answer names every player of the round's roster (`round.rosterKeys()`, with the view's keys for a finished round's results), so a page holds the name of a player before the player enters and the roster push needs no load. A player who joins after the roster was frozen (a late member, rule 3) is still new to the answer and loads once. Test: `apps/server/test/phased.integration.test.ts` (the first answer of a phased round with nobody entered names both match players).
