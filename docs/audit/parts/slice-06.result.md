## LEDGER

apps/server/test/phasedPoints.integration.test.ts | read | S06-1
apps/server/test/prefs.integration.test.ts | read | S06-1, S06-3
apps/server/test/productionBundle.test.ts | read | S06-5
apps/server/test/providers.integration.test.ts | read | no finding
apps/server/test/resultWon.integration.test.ts | read | S06-1
apps/server/test/rounds.integration.test.ts | read | S06-1, S06-2, S06-6
apps/server/test/secrets.integration.test.ts | read | S06-1
apps/server/test/security.integration.test.ts | read | S06-1, S06-2, S06-7
apps/server/test/selfSignedCert.ts | read | S06-4
apps/server/test/series.integration.test.ts | read | S06-1
apps/server/test/server.integration.test.ts | read | S06-8
apps/server/test/session.ts | read | S06-3
apps/server/test/socketKit.ts | read | S06-1, S06-5
apps/server/test/specials.integration.test.ts | read | S06-1, S06-3
apps/server/test/standingsTies.integration.test.ts | read | S06-1
apps/server/test/superPromotion.integration.test.ts | read | no finding
apps/server/test/webhooks.integration.test.ts | read | S06-1, S06-2, S06-3, S06-4
apps/server/test/websiteFeed.integration.test.ts | read | no finding
apps/server/test/websiteHealth.integration.test.ts | read | no finding
apps/server/test/websiteHelpers.ts | read | S06-9
apps/server/test/websiteIdle.integration.test.ts | read | no finding
apps/server/test/websiteSecurity.integration.test.ts | read | no finding
apps/server/test/websiteSessions.integration.test.ts | read | S06-7
apps/server/test/websiteSignIn.integration.test.ts | read | no finding
apps/server/tools/database.ts | read | no finding
apps/server/tools/dropTestDatabase.ts | read | no finding
apps/server/tools/previewWebsite.ts | read | S06-5
apps/server/tools/resetDevDatabase.ts | read | S06-5
apps/server/tools/testServer.ts | read | no finding
apps/server/tsconfig.json | read | no finding

## FINDINGS

None of the known items (result/round layouts, ranking components, docked.css, data-sk-own-pin, game-sdk web.ts, account code, ops, command-guard) live in this slice; nothing to confirm or correct here.

### S06-1 [duplication]

- Where: phasedPoints.integration.test.ts:40,60; prefs.integration.test.ts:38,49; resultWon.integration.test.ts:42,45; rounds.integration.test.ts:39; secrets.integration.test.ts:75; series.integration.test.ts:41,63; specials.integration.test.ts:42,49; standingsTies.integration.test.ts:37,48; webhooks.integration.test.ts:87; socketKit.ts (watch loop pattern).
- Today: each suite defines its own `sleep` and its own `until` poller, with at least six different signatures (probe returning T|null, read+ok+ms, read+done returning the last value, check returning boolean; polling interval 100/200/250/600/1000 ms; timeout 10 s/20 s/30 s). `chatKit.ts` already exports an `until` (line 82) that websiteSecurity and series (setSettings) use. The loop "open socket, await connected = ok, send match.watch, expect ok" is also written out in about eight suites (phasedPoints, prefs `watch`, rounds `watching`, secrets `watched`, resultWon, series, standingsTies `match`, security/webhooks `wonRound`). Joining players plus watching is the same again.
- Simpler: one `until(read, ok, {ms, pollMs})` and one `watchAll(code, who[])` in socketKit.ts (or chatKit.ts), used by all suites. Some of the polling intervals are chosen on purpose (rate limit refill, see series.POLL_MS and specials.POLL_MS comments); keep that as the `pollMs` argument.
- Owner sees a difference: no (tests only).
- Size: medium.

### S06-2 [duplication]

- Where: security.integration.test.ts:229-251 (`wonRound`) and webhooks.integration.test.ts:151-172 (`wonRound`); rounds.integration.test.ts:72-76 (`openAt`) and the same wait inline at security:244-245 and webhooks:164-165; also the "secrets.mode === 'shared' ? secrets.value : 0" line in rounds, security, webhooks, standingsTies, resultWon.
- Today: the same "host and player-1 watch, host starts a round with specialOn false, wait for opensAt, derive the shared secret, guess it" helper exists twice, with small differences (security guesses over HTTP, webhooks over the socket).
- Simpler: `kit.wonRound(code, {via})` and `kit.waitForOpen(roundId)` and `kit.sharedSecret(roundId)` in socketKit.ts.
- Owner sees a difference: no.
- Size: small.

### S06-3 [two-mechanisms]

- Where: session.ts:14-38 (`Client` has post/put/get only); specials.integration.test.ts:257-261 and webhooks.integration.test.ts:211-215 (hand-built DELETE through `fastify.inject` with cookie and x-csrf-token); websiteHelpers.ts:117-131 (`callWith`, a second client abstraction for website mode: GET or POST only, picks the method from whether a payload is given); prefs.integration.test.ts:70 uses `put`.
- Today: two helper families for "request with cookie plus CSRF": `Client` (local mode, dev sign-in) and `callWith` + `sessionOf` + `signedIn` (website mode). `Client` lacks `del`, so tests rebuild the request by hand twice. `callWith` cannot send a DELETE or PUT and infers POST from `payload !== undefined`, which is a hidden rule (a POST with no body must pass `{}`).
- Simpler: add `del` to `Client`, and let `callWith` return the same `Client` shape (one `clientFor(app, cookie, csrf, base)` builder that both `signIn` and `signedIn` use).
- Owner sees a difference: no.
- Size: small.

### S06-4 [kit-overlap] [FOR THE KIT]

- Where: webhooks.integration.test.ts:67-70, 81-83; selfSignedCert.ts (79 lines of hand-written DER/X.509).
- Today: the guarded outbound fetch comes from the kit and takes no CA of its own and opens its own connection per call (comment at webhooks:67-70). To test it against a local HTTPS receiver this repo writes a DER certificate encoder (selfSignedCert.ts) and swaps the whole process's trusted CA list with `setDefaultCACertificates` for the file's duration (and restores it in afterAll).
- Simpler: FOR THE KIT: a `ca` (or `extraCaCertificates`) option on the guarded client, or a self-signed-certificate test helper in `@seasonal/kit/testing`. Then no process-wide TLS state and no certificate encoder here. Not verified whether the kit already has such an option in the pinned tag (only read the test comment, did not open the kit source). Never plan a workaround here.
- Owner sees a difference: no.
- Size: medium (kit change; here small afterwards, delete 79 lines).

### S06-5 [magic-number]

- Where: productionBundle.test.ts:29 (`127.0.0.1:3910`); resetDevDatabase.ts:19-20 (`5510`, `3910`); previewWebsite.ts:50,52 (`3965`, `4410`); socketKit.ts:95 (`http://localhost:5410`), socketKit.ts:127 (`roomFrameMs: 100`, comment says it is the default of SMG_ROOM_FRAME_MS).
- Today: dev and test ports and the room-frame default are literals repeated across tools and tests. If the default of SMG_ROOM_FRAME_MS or the dev port changes, the tests and tools do not follow. Also previewWebsite.ts:131-132 and productionBundle.test.ts:49-55 each carry their own copy of "spawn vite build with NODE_ENV=production, --outDir, --emptyOutDir, --logLevel error" (see previewWebsite `buildClient`, productionBundle `viteBuild`).
- Simpler: one small `devPorts` / defaults module (or read from apps/server/dev.env and `src/config/env`), export `ROOM_FRAME_MS_DEFAULT` from src and import it in socketKit; one shared `viteBuild` helper in tools/.
- Owner sees a difference: no.
- Size: small.

### S06-6 [patch-on-patch]

- Where: rounds.integration.test.ts:245-252.
- Today: the restart test compares the second server's round view with the first server's HTTP state after blanking `seq`, `names`, `figures` and `you` one by one; the comment says each was "added by the state route" (O212 K2 for figures). Every new field the state route adds forces another `undefined` here.
- Simpler: compare only the round's own view fields (take the keys of the recovered view and compare those), so route-added fields never need listing.
- Owner sees a difference: no.
- Size: small.

### S06-7 [magic-number] [tests]

- Where: security.integration.test.ts:196-209 (30*60, 8*3600), 75-89 (10 guests, 600 a minute, 3000 loop); websiteSessions.integration.test.ts:52-103 (7, 30, 8 days/hours, 1440); websiteSessions header says "the same as Bingo's".
- Today: the session lengths are asserted twice in two files (admin 30 min idle and 8 h absolute appears in security.integration and again in websiteSessions; website player 7 days only in websiteSessions) as plain numbers, with SQL rounding to hours and minutes. The values are also defined in the server source.
- Simpler: export the lifetime table from src/auth (or a contracts constant) and assert against it; keep one test of admin lifetime, not two.
- Owner sees a difference: no.
- Size: small.

### S06-8 [stale-comment]

- Where: server.integration.test.ts:3-9, 74-80.
- Today: the header and the test name speak of "the placeholder page" (`GET /` with a "dev badge" and a regex `/Mini Games.*dev.*0/`). security.integration and others hit `/` as a real page; if `/` now serves the built web client or index.html the "placeholder" wording is stale. Not verified against src (did not read src/ routes; outside my file list), so unsure.
- Simpler: check what `/` serves with no SMG_WEB_DIR and name the test after that.
- Owner sees a difference: no.
- Size: small.

### S06-9 [stale-comment]

- Where: websiteHelpers.ts:14-17 and socketKit.ts:16-19 ("Used by" lists).
- Today: both "Used by" lists are partial copies of the real importers (websiteHelpers does not list websiteHealth, which imports BASE and WEBSITE; socketKit lists some suites then says "and the other socket suites"). Such lists drift with every new suite.
- Simpler: drop the "Used by" line from helper headers or have a lint generate it; a stale list is worse than none.
- Owner sees a difference: no.
- Size: small.

No security finding in this slice: the tests use fake secrets (`'5e'.repeat(32)`, a test sync token), documentation addresses, example.org/example.com e-mails (security.integration.test.ts:44,122,152 uses `example.com` where the repo rule says `example.org`; trivial) and `evil.example` hosts. `database.ts` guards (local host only, plain name regex, test-database allow-list) and `previewWebsite` (secret made per run, never printed) are sound. `idleOut` in websiteIdle builds SQL by string but from literals in the test only.
