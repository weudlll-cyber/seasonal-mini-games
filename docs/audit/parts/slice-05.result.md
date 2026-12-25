## LEDGER

apps/server/src/round/rounds.ts | read | S05-8
apps/server/src/round/runtime.ts | read | S05-2
apps/server/src/round/scheduler.ts | read | S05-1, S05-6
apps/server/src/round/seal.test.ts | read | S05-9
apps/server/src/round/seal.ts | read | S05-9
apps/server/src/round/views.ts | read | S05-7
apps/server/src/seasons/seasons.test.ts | read | no finding
apps/server/src/seasons/seasons.ts | read | S05-5
apps/server/src/server.ts | read | no finding
apps/server/test/accountDeletion.integration.test.ts | read | S05-3, S05-10
apps/server/test/accountExport.integration.test.ts | read | S05-3, S05-10
apps/server/test/accountPrefs.integration.test.ts | read | S05-3
apps/server/test/admin.integration.test.ts | read | S05-3, S05-10
apps/server/test/adminHistory.integration.test.ts | read | S05-12
apps/server/test/adminLive.integration.test.ts | read | S05-3
apps/server/test/adminTwoFactor.integration.test.ts | read | S05-13
apps/server/test/auth.integration.test.ts | read | S05-3, S05-10
apps/server/test/authzChecks.ts | read | S05-14
apps/server/test/authzMatchRules.ts | read | no finding
apps/server/test/authzMatrix.integration.test.ts | read | no finding
apps/server/test/authzRoles.ts | read | no finding
apps/server/test/authzSetup.ts | read | S05-10, S05-15
apps/server/test/authzTable.ts | read | S05-14
apps/server/test/chat.integration.test.ts | read | S05-3
apps/server/test/chatKit.ts | read | S05-3
apps/server/test/chatProvider.integration.test.ts | read | no finding
apps/server/test/containers.test.ts | read | no finding
apps/server/test/dbRoles.integration.test.ts | read | no finding
apps/server/test/embed.integration.test.ts | read | no finding
apps/server/test/handoff.integration.test.ts | read | no finding
apps/server/test/harness.ts | read | S05-4
apps/server/test/inactivity.integration.test.ts | read | S05-3
apps/server/test/league.integration.test.ts | read | no finding
apps/server/test/leagueKit.ts | read | S05-3
apps/server/test/leagueSeasons.integration.test.ts | read | S05-12
apps/server/test/limits.integration.test.ts | read | S05-3, S05-10
apps/server/test/matchFlow.integration.test.ts | read | S05-3
apps/server/test/openRounds.integration.test.ts | read | no finding
apps/server/test/phased.integration.test.ts | read | S05-3

## FINDINGS

### S05-1 [dead-code] [patch-on-patch]

- Where: apps/server/src/round/scheduler.ts:38, :90-95 (also migrations 0004_matches_rounds.sql:146, 0017_series.sql:17)
- Today: `kind` admits `'special'`, and `runOne` skips it ("until then no row of that kind exists"; I found no writer of that kind in src, grep was cut off by a timeout so this is not a full proof). `match_autostart` is tested twice in four lines (`if (kind === 'match_autostart') autostart(...)`, then `kind === 'match_autostart' ? null : rounds.get(...)`), then a third test `kind !== 'special'` guards `round.run`. These came from three successive additions (specials, series).
- Simpler: one branch per kind (`switch`): `match_autostart` -> handler; `round_open|round_time_up` -> `round.run`; drop `'special'` from type, code and the CHECK in a new migration if really unwritten.
- Owner sees a difference: no
- Size: small

### S05-2 [stale-comment]

- Where: apps/server/src/round/runtime.ts:6-14
- Today: the "Responsibility" header is one run-on sentence that had clauses spliced in over time ("...the idle close of matches (O28), the series of a phased game's matches (../match/series); the game documents `game.<id>`..."). It no longer reads as a list of what the file does (it also builds `Seasons`, `Play`, `Presence`, prefs wiring, the words recorder).
- Simpler: rewrite as a short list of the objects `createRoundRuntime` wires and of `start`/`stop`.
- Owner sees a difference: no
- Size: small

### S05-3 [duplication] [tests]

- Where: apps/server/test/accountDeletion.integration.test.ts:30-51 and accountExport.integration.test.ts:32-48 (identical `member()`: register, cookie, GET /session, csrf); admin.integration.test.ts:41-61 and auth.integration.test.ts:39-68 (`cookieOf`, `login`, `account`); sleep/wait/until copies: accountPrefs:42, adminLive:39, inactivity:59/:74, limits:27, chatKit.ts:82, phased:44/:77; "guess the shared secret until accepted, then wait for ended" in adminLive.ts:67-80 (`won`), matchFlow:127-139 (`win`), leagueKit.ts:88-98 (inside `wonMatch`); "watch the match with these players" loops in adminLive:46-51, inactivity:83-92, matchFlow:43-52, accountPrefs:85-93, authzSetup:92-97 (`watching`), handoff:247-249; "wait until opensAt" in adminLive:62, authzSetup:88, chat:259, embed:134, inactivity:109, phased:148.
- Today: each suite re-implements the same five or six helpers, with small differences in retry counts (80x100 ms, 50x100 ms, 60x100 ms, 40 s) so a flaky-test fix in one copy does not reach the others (chat.integration.test.ts:253-263 documents exactly such a fix for one copy).
- Simpler: put `registerMember`, `sleep`, `until`, `watchAll`, `waitOpen`, `winRound` into session.ts/socketKit.ts (socketKit already has `openMatch`, `secretsOf`, `send`) and import them; one retry policy.
- Owner sees a difference: no (tests only)
- Size: medium

### S05-4 [two-mechanisms] [kit-overlap] [FOR THE KIT?]

- Where: apps/server/test/harness.ts:74-86 (`asFromItsOwnPage`)
- Today: the harness monkey-patches `fastify.inject` to add `sec-fetch-site: same-origin` to every injected request, so the kit's `writeCheck` is satisfied. Tests then also set Origin/Sec-Fetch-Site by hand in places (embed, handoff) and rely on the patched inject being the only path (authzSetup passes `remoteAddress` through the same wrapper).
- Simpler: a kit test helper (an `inject` wrapper or a documented way for `writeCheck` to treat light-my-request as same-origin) so the game does not replace a method on the Fastify instance. Unsure whether the kit already has one; I did not search the kit for it.
- Owner sees a difference: no
- Size: small

### S05-5 [magic-number] [duplication]

- Where: apps/server/src/seasons/seasons.ts:78-79, :181-183, :192-196
- Today: `DEFAULT_POLL_S = 300` is a copy of the `inSeason.pollS` default in contracts (the comment admits it). `publicFeed` calls `this.inSeason(now)` (which reads `settings.values('seasons')`) and then reads `settings.values('seasons')` again in the same `Promise.all`; `halvingToday` reads it a third way. `since` of `InSeason` is typed number while `PublicSeasonFeed.since` is an ISO string, converted back and forth.
- Simpler: read the settings document once per call and pass it into a private helper; take the default from the contract's definition instead of a literal.
- Owner sees a difference: no
- Size: small

### S05-6 [magic-number] [two-mechanisms]

- Where: apps/server/src/round/scheduler.ts:28-33, :76-85, :102-117
- Today: lease `interval '30 seconds'` and `LIMIT 50` are literals inside SQL, `NOT_YET_S = 2` and `MAX_ATTEMPTS = 5` are constants; the retry delay is `attempts` seconds (1..5 s) hidden in `make_interval(secs => $2)` that reuses the attempts parameter. Rows are ordered by `due_at, id` in SQL and then re-sorted by `id` in JS (line 84), so the SQL order only decides which 50 are claimed.
- Simpler: name all four numbers as constants next to each other; keep one ordering (the id order the comment says is intended) and say why `due_at` matters only for the claim.
- Owner sees a difference: no
- Size: small

### S05-7 [patch-on-patch] [stale-comment]

- Where: apps/server/src/round/views.ts:39-66, :68-99, :109-112, :185-210, :225-233
- Today: phased handling was added to a guess-game view in several places: `rosterPart` returns a fake zeroed entry (`team: null, guesses: 0, cooldownEndsAt: 0, ...`) when `state.plan !== undefined`; `platformPart` sets `cooldownMs` 0 and spreads `plan` conditionally; `phasedPublic` is a second `switch` over event types beside `roomForm` and `framesOf` (event-type lists `GuessAccepted/MemberChanged/HeldDelivered` appear only here). `platformPart` has `const ended = ... ? 'open' : state.status` where the variable `ended` holds a status, not a boolean, and later `ended === 'ended'` is compared (misleading name). `inactivityLimitMs > 0 ? x : 0` serves "a round frozen before O71 has no key" (migration compat for old rounds).
- Simpler: split `views.ts` into the guess-round view and a phased view module chosen once by `state.plan`; rename `ended` to `shownStatus`; drop the O71 compat branch if no stored round lacks the key.
- Owner sees a difference: no
- Size: medium

### S05-8 [other] [two-mechanisms]

- Where: apps/server/src/round/rounds.ts:37-61, :102-142, :144-201
- Today: `Runner` re-exposes ten per-game facts that `add()` derives from optional `entry.module` fields (`phased?.series`, `phased?.prefs?.schema`, `phased?.prefs?.accountKeys`, `entry.devPrefs`, `meta.seasons !== false`, `meta.chatDock ?? 'panel'`, `meta.chatBar ?? 'field'`); `Rounds` then has ten thin methods (`hasGame, teams, series, checkSettings, hasPrefs, parsePrefs, accountKeys, devPrefs, documentKeys, hostKeys`) each of the form `runners.get(id)?.x ?? default`. This confirms the known item "game-sdk web.ts/meta grew one optional field per feature": every new feature added one optional field in the SDK, one `Runner` field, one `Rounds` method and one default here. `hasPrefs` is `parsePrefs !== null` while `parsePrefs` (Rounds) is a second path for the same schema.
- Simpler: keep the game's `module` and `meta` on the runner and let callers read `rounds.game(id)?.…`; put the defaults (`chatDock 'panel'`, `chatBar 'field'`, `seasons`) in the SDK's `meta` normaliser (for the kit/SDK) so each default exists once.
- Owner sees a difference: no
- Size: medium

### S05-9 [security] [duplication] [FOR THE KIT?]

- Where: apps/server/src/round/seal.ts:15-28, seal.test.ts:1-35 (headers "Adapted from Bingo's match/codec.ts")
- Today: AES-256-GCM seal is a copy of Bingo's codec; it is now also used for TOTP secrets (header says so) but the functions are still named `sealSeed`/`openSeed`. No AAD is passed, so a sealed value copied from one row to another (a seed of round A into round B, a TOTP secret of one account into another) decrypts without error. The risk needs database write access, so I rate it low; I did not check the callers (pgRoundStore, auth/twoFactor) for any other binding.
- Simpler: if the kit has (or gets) a sealed-box helper used by Bingo, Cases and here, use it; otherwise rename to `seal`/`open` and add a row-identity AAD.
- Owner sees a difference: no
- Size: small

### S05-10 [config/ops] [security]

- Where: apps/server/test/accountDeletion.integration.test.ts:35, accountExport.integration.test.ts:37/:127, admin.integration.test.ts:36/:55, auth.integration.test.ts:32/:63 (and many more addresses), authzSetup.ts:49/:131, limits.integration.test.ts:162
- Today: test accounts use `@example.com`; the repo rule (CLAUDE.md Safety) says `example.org`. Cleanup code deletes `WHERE email LIKE '%@example.com'`, so the domain also drives deletion. Also hosts such as `site.example`, `host.example`, `evil.example` are used and are fine.
- Simpler: one constant `TEST_MAIL_DOMAIN = 'example.org'` in a shared helper (see S05-3).
- Owner sees a difference: no
- Size: small

### S05-12 [tests] [patch-on-patch]

- Where: apps/server/test/adminHistory.integration.test.ts:102-197 (migrations 0013 and 0021 run by reading `../src/db/migrations/…sql`), apps/server/test/leagueSeasons.integration.test.ts:1-64 (migration 0011)
- Today: three one-time data migrations are tested by re-executing their SQL file by name in integration suites that are otherwise about history/leagues; the header of adminHistory lists them as part of "settings history". Each starts a Postgres container for one test.
- Simpler: if those migrations have run on every install, delete the three tests (and the file for 0011); a migration that cannot be re-run needs no permanent test. Otherwise move them to one `migrations.integration.test.ts`.
- Owner sees a difference: no
- Size: small

### S05-13 [security] [patch-on-patch]

- Where: apps/server/test/adminTwoFactor.integration.test.ts:114-139 (and the lookup it exercises, in src/auth)
- Today: recovery codes are stored keyed, but the lookup still accepts a plain unsalted SHA-256 of the code for rows made before the kit/recovery key (kit K27, O149). A leaked table of old unkeyed hashes can be brute-forced offline (codes are `xxxx-xxxx`, 36^8 values).
- Simpler: a one-time migration that expires/rotates legacy rows (users get new codes at next step-up) and then the fallback and this test are deleted. I did not read the src side in this slice, so only the test evidence is confirmed.
- Owner sees a difference: only an admin with old codes would be asked to enrol codes again
- Size: small

### S05-14 [duplication] [magic-number]

- Where: apps/server/test/authzChecks.ts:26-46, authzMatrix.integration.test.ts:229 (`toBeGreaterThanOrEqual(13)`), authzTable.ts:64-236
- Today: the CSRF write list repeats 17 route strings by hand (`'POST /api/v1/auth/logout'`, ...) and filters `ROUTES` by that string; the matrix test asserts `>= 13` while the list holds 17, so removing four routes from the list would still pass. A renamed route silently falls out of the list.
- Simpler: a `csrf: true` flag on the `RouteCase` rows and assert `CSRF_WRITES.length === ROUTES.filter(csrf).length`.
- Owner sees a difference: no
- Size: small

### S05-15 [other] [tests]

- Where: apps/server/test/authzSetup.ts:238-265 (`registeredRoutes`, `treeNode`, `joinPath`)
- Today: the list of registered routes is rebuilt by parsing the text tree printed by `fastify.printRoutes()` with a regex over box-drawing characters and a depth stack. It breaks if Fastify changes the tree format.
- Simpler: collect routes with Fastify's `onRoute` hook while building the app (or `fastify.routes` map), no text parsing.
- Owner sees a difference: no
- Size: small
