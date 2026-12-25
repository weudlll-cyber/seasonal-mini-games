## LEDGER

apps/server/src/db/migrations/0011_meteorological_seasons.sql | read | no finding
apps/server/src/db/migrations/0012_team_match.sql | read | no finding
apps/server/src/db/migrations/0013_target_tiles.sql | read | no finding
apps/server/src/db/migrations/0014_website_mode.sql | read | no finding
apps/server/src/db/migrations/0015_drop_result_secret.sql | read | S03-8
apps/server/src/db/migrations/0016_result_won.sql | read | no finding
apps/server/src/db/migrations/0017_series.sql | read | no finding
apps/server/src/db/migrations/0018_player_prefs.sql | read | no finding
apps/server/src/db/migrations/0019_round_words.sql | read | no finding
apps/server/src/db/migrations/0020_account_game_prefs.sql | read | no finding
apps/server/src/db/migrations/0021_countdown_10.sql | read | no finding
apps/server/src/db/migrations/0022_open_rounds.sql | read | no finding
apps/server/src/db/migrations/0023_adjustment_names.sql | read | no finding
apps/server/src/db/migrations/0024_account_figure.sql | read | no finding
apps/server/src/db/migrator.ts | read | no finding
apps/server/src/db/pool.test.ts | read | no finding
apps/server/src/db/pool.ts | read | S03-17
apps/server/src/db/testDatabase.test.ts | read | no finding
apps/server/src/dev/bots.test.ts | read | no finding
apps/server/src/dev/bots.ts | read | S03-7
apps/server/src/dev/demoMatch.test.ts | read | no finding
apps/server/src/dev/demoMatch.ts | read | no finding
apps/server/src/dev/embedLoader.ts | read | no finding
apps/server/src/dev/phasedBots.ts | read | S03-7
apps/server/src/dev/quickTest.ts | read | S03-1, S03-7, S03-19
apps/server/src/http/app.ts | read | S03-14, S03-20
apps/server/src/http/integrationWiring.ts | read | no finding
apps/server/src/http/plugins/maintenance.test.ts | read | no finding
apps/server/src/http/plugins/maintenance.ts | read | no finding
apps/server/src/http/plugins/problem.ts | read | S03-20
apps/server/src/http/plugins/securityHeaders.test.ts | read | no finding
apps/server/src/http/plugins/securityHeaders.ts | read | no finding
apps/server/src/http/routes/accountExport.ts | read | S03-15
apps/server/src/http/routes/adminAccounts.ts | read | S03-3
apps/server/src/http/routes/adminAudit.ts | read | S03-3
apps/server/src/http/routes/adminGuard.ts | read | S03-15, S03-20
apps/server/src/http/routes/adminIntegration.ts | read | S03-3
apps/server/src/http/routes/adminRounds.ts | read | S03-2, S03-3, S03-4, S03-5
apps/server/src/http/routes/adminSettings.ts | read | S03-4, S03-18
apps/server/src/http/routes/adminWebhooks.ts | read | S03-3
apps/server/src/http/routes/auth.ts | read | S03-6, S03-15, S03-20
apps/server/src/http/routes/chat.ts | read | no finding
apps/server/src/http/routes/chatModeration.ts | read | no finding
apps/server/src/http/routes/clientError.test.ts | read | no finding
apps/server/src/http/routes/clientError.ts | read | no finding
apps/server/src/http/routes/cors.ts | read | no finding
apps/server/src/http/routes/devSignIn.ts | read | S03-15
apps/server/src/http/routes/embed.ts | read | no finding
apps/server/src/http/routes/handoff.ts | read | S03-15
apps/server/src/http/routes/health.ts | read | no finding
apps/server/src/http/routes/heatwaveBody.ts | read | no finding
apps/server/src/http/routes/inactivityBody.ts | read | no finding
apps/server/src/http/routes/leaderboards.ts | read | S03-3
apps/server/src/http/routes/matchDetails.ts | read | no finding
apps/server/src/http/routes/matches.ts | read | S03-1, S03-2
apps/server/src/http/routes/metrics.ts | read | S03-9, S03-16
apps/server/src/http/routes/openRounds.ts | read | S03-11
apps/server/src/http/routes/password.ts | read | S03-15, S03-20
apps/server/src/http/routes/placeholder.ts | read | S03-12
apps/server/src/http/routes/prefs.ts | read | S03-4
apps/server/src/http/routes/publicApi.ts | read | S03-5, S03-11
apps/server/src/http/routes/quickTest.ts | read | S03-1, S03-4, S03-19
apps/server/src/http/routes/roundBody.test.ts | read | no finding
apps/server/src/http/routes/rounds.ts | read | S03-1, S03-2, S03-4, S03-5
apps/server/src/http/routes/seasons.ts | read | S03-3
apps/server/src/http/routes/series.ts | read | S03-2, S03-4
apps/server/src/http/routes/serverPageStyles.ts | read | S03-12
apps/server/src/http/routes/settingsBody.ts | read | no finding
apps/server/src/http/routes/twoFactor.ts | read | S03-3, S03-15, S03-20
apps/server/src/http/routes/webClient.ts | read | S03-20
apps/server/src/http/routes/websiteSignIn.ts | read | S03-13, S03-15
apps/server/src/index.ts | read | no finding
apps/server/src/integration/accountChanges.ts | read | no finding
apps/server/src/integration/accountFeed.ts | read | no finding
apps/server/src/integration/embedOrigins.ts | read | S03-10
apps/server/src/integration/handoff.ts | read | S03-6
apps/server/src/integration/jwt.test.ts | read | no finding

## FINDINGS

### S03-1 [duplication, magic-number]

- Where: apps/server/src/http/routes/rounds.ts:36 (SEASONS), apps/server/src/http/routes/matches.ts:36 (TEAMS), apps/server/src/http/routes/quickTest.ts:59 (inline z.enum), apps/server/src/dev/quickTest.ts:40 (SEASONS typed Season). Verified by search: the same four names are also in match/teams.ts:25, realtime/intents.ts:66 and seasons/seasons.ts:28 (outside this slice), so seven copies in apps/server/src.
- Today: each module declares its own list of the four seasons (as zod enum, tuple or array); `Season` already exists in @smg/game-sdk (used at dev/quickTest.ts:30).
- Simpler: one exported `SEASONS` tuple (contracts or game-sdk) and one `z.enum(SEASONS)`; all seven import it.
- Owner sees a difference: no.
- Size: small

### S03-2 [two-mechanisms, duplication]

- Where: apps/server/src/http/routes/rounds.ts:88-104 (`hostOf`), apps/server/src/http/routes/matches.ts:164-178 (`hostOnly`), apps/server/src/http/routes/adminRounds.ts:105-108 (third variant, host or admin.view), apps/server/src/http/routes/series.ts:38-55 (`hostMatch` = hostOf + series check + rate limit). Also `(request.params as { code: string }).code` is written 8 times (matches.ts x6, rounds.ts:123, series.ts:43, prefs.ts:47).
- Today: "signed in, match exists, caller is host" is coded twice with different order (hostOf takes an already loaded match; hostOnly loads it itself). Both build a pointless `const actor = { accountId }` (rounds.ts:94, matches.ts:170) only to read `.accountId` back. `hostOf` is exported from rounds.ts and imported by series.ts, while matches.ts does not use it.
- Simpler: one `hostOfMatch(request, reply, code)` helper (match load plus checks) used by matches, rounds, series; a typed `:code` params schema instead of the cast.
- Owner sees a difference: no (error order 401/404/403 could differ slightly today; the helper fixes one order).
- Size: small

### S03-3 [duplication]

- Where: adminAccounts.ts:41-126, adminIntegration.ts:57-180, adminWebhooks.ts:54-100, seasons.ts:43-110, leaderboards.ts:104-133, adminRounds.ts:73-151, adminAudit.ts:21-31 (all under apps/server/src/http/routes/); constants `PERMISSION = 'integration.manage'` and `idParams = z.object({ id: z.uuid() })` are declared in both adminIntegration.ts:32-34 and adminWebhooks.ts:23-24 (idParams also in chat.ts:32, chatModeration.ts:34).
- Today: every admin write repeats the same 6 steps by hand: `permitted` -> `safeParse` -> `400 VALIDATION_FAILED` -> action -> `audit.append(actor, {action, targetType, targetId, diff})` -> status. Only adminAccounts.ts (`audited`) and twoFactor.ts:74 (`audited`) wrap the audit call; the others spell out the 5-line object each time (about 18 places).
- Simpler: a small `adminRoute({permission, body?, audit})` wrapper or a shared `audited(deps, actor, {...})` plus shared `idParams`; each route then holds only its action.
- Owner sees a difference: no.
- Size: medium

### S03-4 [two-mechanisms, patch-on-patch]

- Where: rounds.ts:60-70 (`STATUS` code->HTTP map), adminSettings.ts:46-51 (`STATUS`), prefs.ts:27-32 (`PREFS_STATUS`), adminRounds.ts:40 (`REMOVAL_STATUS`); the 422 refusal of a bad round setting is mapped three times: rounds.ts:134-139 (PlayError: `detail: error.detail`), quickTest.ts (routes):112-116 (same), series.ts:70-76 (RoundSettingsError: `detail: error.message`).
- Today: four separate code->status tables, and two error classes (PlayError, RoundSettingsError) for the same refusal answered with the same body `{code, detail, field}` in three handlers. `rounds.ts STATUS[...] ?? 409` hides unknown codes as 409.
- Simpler: one `statusOf(code)` table (or the error carries its own `httpStatus`) and one `refusal(error)` mapper used by rounds, series and Quick Test; ideally series.ts also throws PlayError so only one class remains.
- Owner sees a difference: no.
- Size: medium

### S03-5 [duplication, patch-on-patch]

- Where: rounds.ts:106 (`announced`), rounds.ts:176-178, rounds.ts:212, adminRounds.ts:62, publicApi.ts:87 (`(round.view(null) as { role: string })`).
- Today: `LiveRound.view()` returns an untyped value and five call sites cast it to the slice they need (`role`, `roster`); "result announced" is implemented twice (rounds.ts `announced`, publicApi.ts:87 inline) with a comment copied each time.
- Simpler: type `view` (or add `round.announced()` and `round.roster()` on LiveRound) so no cast is needed, and one definition of "announced".
- Owner sees a difference: no.
- Size: small

### S03-6 [duplication, magic-number]

- Where: apps/server/src/http/routes/auth.ts:70-77 (`/^[\p{L}\p{N}_.-]{3,24}$/u`), apps/server/src/integration/handoff.ts:46-59 (`nameCandidates`: `.slice(0, 24)`, `>= 3`, `n <= 20`, `slice(0, 17)`, `tries > 30` in newAccount at :75), jwt.test.ts:187 (same regex); the same rule is also in the website path (auth/websiteAccounts, outside this slice, uses `nameCandidates`).
- Today: the display-name rule (3-24 letters, digits, `_.-`) is written as a regex in the register route and as hand-made cleaning code with unrelated magic limits (17 = 24 minus 7 for "-" plus 6 hex, 20, 30) in the handoff.
- Simpler: one `DISPLAY_NAME` constant (pattern, min, max) in contracts; `nameCandidates` derived from it.
- Owner sees a difference: no.
- Size: small

### S03-7 [two-mechanisms, magic-number]

- Where: apps/server/src/dev/bots.ts:34-49 (`BotPlan.pick` and `BotDraws.pick`), :109 (`plan?.pick(key) ?? draws.pick(key)`), apps/server/src/dev/phasedBots.ts:30-39 (own `roundRng(seed).child('quicktest', idx, key, part)`), apps/server/src/dev/bots.ts:61 (`child('quicktest','bots', idx, key, part)`), dev/quickTest.ts:129-154 (`botsFor` builds both `draws` and `plan` and passes both to runBots).
- Today: a bot's picks come from two seeded streams with different paths (BotPlan for phased games, BotDraws for guess games); in a phased game both are passed and `plan.pick` silently wins for picks while `draws.pause` still decides pauses. Magic numbers: 200/1_301 pause, 250 re-look, 500 end margin, 20 PREPICK_ROUNDS, 2_000 ARRIVAL_MS. `botsFor` also re-reads `round_index` from the database (quickTest.ts:137) for a round that is already in memory (unsure whether LiveRound exposes it).
- Simpler: one `BotDraws` with `pick`, `pause`, and an optional `firstAfterMs`; `plan` becomes a field of it, one rng path.
- Owner sees a difference: no for the owner; seeds would produce different moves once (the preview "compare capture" fixed seed changes).
- Size: medium

### S03-8 [stale-comment]

- Where: apps/server/src/db/migrations/0015_drop_result_secret.sql:10-11.
- Today: "Numbered 0015 because `feat/website-mode` holds 0014; the two only add or drop their own parts, so either order ... gives the same schema" - 0014 is long merged, the branch is gone.
- Simpler: delete the sentence. NOTE: do not touch the file: migrations are immutable by checksum (migrator.ts:56-60), so a comment edit would make every installed database refuse to start. Leave as is or record it in docs only.
- Owner sees a difference: no.
- Size: small (and probably "leave")

### S03-9 [security]

- Where: apps/server/src/http/routes/metrics.ts:192-200 (`/metrics`), apps/server/src/http/routes/placeholder.ts:46 (links to /metrics).
- Today: `/metrics` is unauthenticated and protected only by "request has no X-Forwarded-For". Anyone who reaches the app port directly (dev, a published container port, a proxy that does not add the header, an internal scanner via another service) reads process metrics, route labels and queue depth. A client cannot strip a proxy's header, but the guard is "absence of a header", i.e. fail-open.
- Simpler: serve metrics on a separate internal-only listener or require a bearer token from env; fail closed.
- Owner sees a difference: no (scraper config changes).
- Size: small-medium. Also a candidate FOR THE KIT (the kit has no metrics part; searched node_modules/@seasonal/kit/dist: no match), see S03-20.

### S03-10 [security]

- Where: apps/server/src/integration/embedOrigins.ts:74-76.
- Today: a failed background refresh logs the whole error object (`console.error('[smg] embed allowlist refresh failed:', error)`), while pool.ts:30-34 and :44 deliberately log the message only because "the error object holds the connection's settings".
- Simpler: `error instanceof Error ? error.message : 'unknown'`, as in accountFeed.ts `reason()`.
- Owner sees a difference: no.
- Size: small

### S03-11 [security]

- Where: apps/server/src/http/routes/publicApi.ts:42-45 (`shared`), :47-91; apps/server/src/http/routes/openRounds.ts:63.
- Today: (a) all public read routes (open matches, current round, leaderboard, season, round result) and `GET /api/public/open-rounds` have no per-address rate limit, although they hit the database per request (other public-ish routes, handoff/login, are limited by RateLimiter). (b) `shared()` sets `cache-control: public, max-age=60` before the handler decides, so 404, 400 and `409 ROUND_NOT_ENDED` answers are cached by shared caches for a minute too (a result then shows up to 60 s late). (c) openRounds.ts:63 builds the join URL from `request.hostname` (Host header) when SMG_PUBLIC_URL is unset; the header comment says development only, but the code has no dev check (unsure whether env validation makes the variable mandatory in production).
- Simpler: add a limiter plugin for the public prefix; set cache-control only on 200; fail instead of using the Host header outside dev.
- Owner sees a difference: no.
- Size: small

### S03-12 [config/ops, magic-number]

- Where: apps/server/src/http/routes/serverPageStyles.ts:18-26 (`#0f1115`, `#e7ecf3`, `#9aa5b2`, `#04aaf7`), apps/server/src/http/routes/placeholder.ts:44 ("player client runs on port 5410", hard-coded while the page already gets the dev port as a parameter).
- Today: literal colours in a CSS string (CLAUDE.md: colours come from tokens, never a literal in a rule); the page only shows in development or on an install without the web dir, so the owner rarely sees it.
- Simpler: either use the tokens file from packages/ui or drop the styling (a bare page) since it is a placeholder; take the client port from config.
- Owner sees a difference: no (dev placeholder only).
- Size: small

### S03-13 [dead-code, stale-comment]

- Where: apps/server/src/http/routes/websiteSignIn.ts:94-98.
- Today: `canTest` and `testersOnly` header names are passed to the kit "which the game does not read yet (test rounds come with their own task)". Pass-through of two names nothing uses.
- Simpler: remove the two lines until the task exists (the kit defaults apply) and the comment with them.
- Owner sees a difference: no.
- Size: small

### S03-14 [duplication, patch-on-patch]

- Where: apps/server/src/http/app.ts:164, :184, :190, :204, :221, :250 (`env.SMG_AUTH_MODE === 'website'` evaluated six times), :278-279 (two consecutive `if (isDev)`), header comment :3-27 (a 20-line list of everything wired), file length 300 lines (at the limit).
- Today: the mode is recomputed in each helper (`signInPathOf`, `sessionGuardOf`, `headerRulesOf`, `registerSignIn`, `registerBasics`, `buildApp`), and every new feature went in as another helper with the same flag. `registerQuickTest` and `registerClientError` are separate `if (isDev)` lines.
- Simpler: compute `const website = ...` once into a small `Mode` object passed to the helpers; one `if (isDev) { ... }` block.
- Owner sees a difference: no.
- Size: small

### S03-15 [duplication]

- Where: apps/server/src/http/routes/adminGuard.ts:58-64 and twoFactor.ts:54-65 (audit actor object built twice, field for field); `revokeSession` + `sessionEnds.end([id])` repeated at auth.ts:93-94, auth.ts:206-209, devSignIn.ts:51-54; "429 RATE_LIMITED" hand-written at accountExport.ts:30, password.ts:36, handoff.ts:53, twoFactor.ts:87 while auth.ts:268 and websiteSignIn.ts:65 each have their own `tooMany`, rounds.ts:78 has `tooFast`; the 401 `SIGN_IN_REQUIRED` check "session with account" is written about 12 times across the routes (accountExport, password, auth deleteMe, prefs, leaderboards, matches, twoFactor, chat, rounds).
- Today: small helpers copied per file because none was shared.
- Simpler: one `requireAccount(request, reply)`, one `actorOf(request)`, one `tooMany(reply)` and one `endSession(deps, request)` in a shared routes helper file.
- Owner sees a difference: no.
- Size: small

### S03-16 [magic-number]

- Where: apps/server/src/http/routes/metrics.ts:44 (`LAG` buckets 5 ms - 2.5 s), :57, :63, :69, :75 (round metrics), :146 (`smg_ws_rtt_seconds`), :183 (`smg_http_duration_seconds`).
- Today: one bucket list tuned for guess acknowledgements is reused for HTTP request duration and for socket round trips (a slow admin request or a mobile round trip above 2.5 s all fall in +Inf).
- Simpler: a second bucket list for HTTP and RTT, or named per metric.
- Owner sees a difference: no.
- Size: small

### S03-17 [stale-comment]

- Where: apps/server/src/db/pool.ts:6-10 (header) and :25-29.
- Today: the header says the pool "is kept small for dev (max 10) and left to the operator to tune for production via DATABASE_URL's `max=` query", but the code hard-sets `max: 10` and, to my reading of node-postgres, `Pool` takes `max` from its options and not from a connection-string query (not run to confirm). The header also has a broken line wrap.
- Simpler: either read `max` from env (a real knob) or say "fixed at 10" in the comment.
- Owner sees a difference: no.
- Size: small

### S03-18 [patch-on-patch]

- Where: apps/server/src/http/routes/adminSettings.ts:53-108 (`unavailable`, `refusedKey`, `unavailableReply`, `withoutKey`, `viewFor`), :128-131 and :154-155.
- Today: one setting (`antiMulti.requireLinkedChat`, id `security`) has its own mechanism with four helpers and three special cases in two documents (`id === 'security'`, `id === 'integrations'`): hidden in website mode (T222), named "unavailable" with a reason (T103), refused with 422 SETTING_UNAVAILABLE, plus chat-in-effect for `integrations` (T240). Each task added a branch.
- Simpler: let a setting definition carry an `availability(install)` rule (hidden / unavailable with reason) that the settings service applies to view and update; the route then has no id-specific code.
- Owner sees a difference: no.
- Size: medium

### S03-19 [duplication]

- Where: apps/server/src/dev/quickTest.ts:44-74 (`QuickTestInput` interface, 18 fields) and apps/server/src/http/routes/quickTest.ts:30-73 (`quickTestBody` zod schema with the same fields and defaults).
- Today: the request shape is declared twice (zod schema and a hand-written interface plus `playerId`, `seats`); a new field must be added in both, plus `choicesOf` (dev/quickTest.ts:224-246) which lists the keys a third time.
- Simpler: `type QuickTestInput = z.infer<typeof quickTestBody> & { playerId; seats }`.
- Owner sees a difference: no.
- Size: small

### S03-20 [kit-overlap] [FOR THE KIT]

- Where: apps/server/src/http/plugins/problem.ts (RFC 9457 handler), plugins/maintenance.ts, routes/metrics.ts, routes/webClient.ts, routes/serverPageStyles.ts + placeholder.ts, routes/auth.ts (session, register, login, logout, guest, delete me), routes/password.ts, routes/twoFactor.ts, routes/adminGuard.ts (permission + step-up gate), routes/adminAccounts.ts, routes/adminAudit.ts, routes/accountExport.ts.
- Today: confirms the known item "account code duplicated with Bingo and Cases": the headers say "taken over from Bingo" (auth.ts:4), "Adapted from Bingo's websiteSignIn.ts" (websiteSignIn.ts:22), "Adapted from Bingo's app.ts" (app.ts:21). The kit already supplies the pieces below them (RateLimiter, FailureBrake, SessionEnds, securityHeaderSet, websiteSignInCheck, guardedFetch, readiness/HEALTH_PATHS, openRoundsPage, devSignInAccount, grantAppRole), but the routes that assemble them (login/register/logout, 2FA, password change, admin accounts/audit, step-up gate, problem+json, maintenance flag, metrics, static client serving) are game-agnostic and still live here (and, by their headers, in Bingo). I could not compare with the Bingo or Cases repositories (read-only, not opened), so "identical" is by header, not by diff. A search of node_modules/@seasonal/kit/dist for metrics/problem-details found no such part.
- Simpler: for the kit: a `registerAccountRoutes`, `registerTwoFactor`, `problemDetails`, `maintenanceGate`, `metrics` and `serveClient` part, each taking the game's store/ports. No workaround planned here.
- Owner sees a difference: no.
- Size: large
