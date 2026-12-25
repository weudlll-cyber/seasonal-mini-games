## LEDGER

apps/admin/src/settings/History.tsx | read | no finding
apps/admin/src/settings/SettingRow.tsx | read | S02-1
apps/admin/src/settings/SettingsPage.tsx | read | no finding
apps/admin/src/settings/settingProblem.test.tsx | read | no finding
apps/admin/src/settings/settingText.ts | read | S02-1
apps/admin/src/staff.test.tsx | read | no finding
apps/admin/src/twofactor/TwoFactorPage.tsx | read | no finding
apps/admin/tsconfig.json | read | no finding
apps/admin/vite.config.ts | read | no finding
apps/embed-loader/package.json | read | no finding
apps/embed-loader/src/index.test.ts | read | no finding
apps/embed-loader/src/index.ts | read | S02-9
apps/embed-loader/tsconfig.json | read | no finding
apps/server/build.mjs | read | no finding
apps/server/dev.env | read | no finding
apps/server/devStub.mjs | read | no finding
apps/server/package.json | read | no finding
apps/server/src/admin/abuse.ts | read | no finding
apps/server/src/admin/accountsAdmin.ts | read | no finding
apps/server/src/admin/liveRounds.ts | read | no finding
apps/server/src/admin/pgAuditLog.ts | read | S02-2
apps/server/src/admin/pgSettingsStore.ts | read | S02-2
apps/server/src/admin/settingsVersions.ts | read | no finding
apps/server/src/auth/accountExport.test.ts | read | no finding
apps/server/src/auth/accountExport.ts | read | S02-6
apps/server/src/auth/accountExportPlay.ts | read | S02-6
apps/server/src/auth/accounts.ts | read | S02-2
apps/server/src/auth/password.ts | read | S02-10
apps/server/src/auth/rateRules.ts | read | S02-5
apps/server/src/auth/retention.ts | read | S02-3
apps/server/src/auth/sessionPlugin.test.ts | read | no finding
apps/server/src/auth/sessionPlugin.ts | read | no finding
apps/server/src/auth/sessions.ts | read | S02-4, S02-7
apps/server/src/auth/superPromotion.ts | read | no finding
apps/server/src/auth/twoFactor.ts | read | S02-11
apps/server/src/auth/websiteAccounts.ts | read | S02-8
apps/server/src/chat/chat.ts | read | no finding
apps/server/src/chat/filter.test.ts | read | no finding
apps/server/src/chat/filter.ts | read | no finding
apps/server/src/chat/moderation.ts | read | no finding
apps/server/src/chat/pipeline.ts | read | no finding
apps/server/src/chat/provider.test.ts | read | no finding
apps/server/src/chat/provider.ts | read | no finding
apps/server/src/chat/reports.ts | read | no finding
apps/server/src/chat/retention.ts | read | S02-3
apps/server/src/chat/rooms.ts | read | no finding
apps/server/src/chat/roundLines.test.ts | read | no finding
apps/server/src/chat/roundLines.ts | read | no finding
apps/server/src/chat/sanctions.ts | read | no finding
apps/server/src/chat/spam.test.ts | read | no finding
apps/server/src/chat/spam.ts | read | no finding
apps/server/src/cli.ts | read | no finding
apps/server/src/cliCommands.ts | read | no finding
apps/server/src/config/env.test.ts | read | no finding
apps/server/src/config/env.ts | read | S02-12
apps/server/src/config/features.ts | read | S02-5
apps/server/src/config/roundKey.ts | read | S02-12
apps/server/src/db/migrations/0001_initial.sql | read | no finding
apps/server/src/db/migrations/0002_accounts.sql | read | S02-13
apps/server/src/db/migrations/0003_audit_abuse.sql | read | no finding
apps/server/src/db/migrations/0004_matches_rounds.sql | read | no finding
apps/server/src/db/migrations/0005_seasons.sql | read | no finding
apps/server/src/db/migrations/0006_leaderboards.sql | read | no finding
apps/server/src/db/migrations/0007_chat.sql | read | no finding
apps/server/src/db/migrations/0008_admin.sql | read | no finding
apps/server/src/db/migrations/0009_integration.sql | read | no finding
apps/server/src/db/migrations/0010_integration_permission.sql | read | no finding

## FINDINGS

### S02-1 [duplication]

- Where: apps/admin/src/settings/SettingRow.tsx:61-66 (`shown`), apps/admin/src/settings/settingText.ts:53-59 (`valueText`)
- Today: two functions turn a SettingValue into text (array joined by ", ", bool as on/off, else String). `shown` is the editor's input text, `valueText` the table text; they differ only in the empty/undefined case and the unit. History.tsx has a third formatter `overrideText` (JSON.stringify of the value).
- Simpler: one `valueText` core in settingText.ts that `shown` and `overrideText` call; `parse` (SettingRow) is its inverse and would sit beside it.
- Owner sees a difference: no
- Size: small

### S02-2 [two-mechanisms]

- Where: apps/server/src/admin/pgAuditLog.ts:54-100, apps/server/src/admin/pgSettingsStore.ts:57-95, apps/server/src/auth/accounts.ts:33-62 (registerAccount)
- Today: three places hand-roll `pool.connect()` + BEGIN/COMMIT/ROLLBACK/release, while `inTransaction` (apps/server/src/db/pool.ts:45) exists and is used by liveRounds, twoFactor, websiteAccounts. `inTransaction` also turns a connection lost mid-transaction into an error and returns a broken client to the pool; the hand-rolled copies do not (a failed ROLLBACK on a dead connection inside `catch` throws and hides the original error).
- Simpler: use `inTransaction` in the three places (for the audit log the advisory lock stays the first statement inside the callback; `ROLLBACK` before `return false` in pgSettingsStore becomes a thrown/returned sentinel or a returned false after the callback rolls back).
- Owner sees a difference: no (more robust on database trouble only)
- Size: small

### S02-3 [duplication]

- Where: apps/server/src/chat/retention.ts:19-32, apps/server/src/auth/retention.ts:20-44
- Today: two timer helpers for the same job (run once at start, then on an interval, log failures, return a stop function). The chat one says "The pattern of ../auth/retention" in its header. `24 * 3600_000` is written three times (chat/retention.ts:28, auth/retention.ts:35, :37) and `3600_000` once.
- Simpler: export `every` (and a `DAY_MS`) from one place and have startChatRetention use it, or fold the chat purge into startRetention.
- Owner sees a difference: no
- Size: small

### S02-4 [magic-number]

- Where: apps/server/src/auth/sessions.ts:27, :60-84 (createSession), :97-114 (findSession)
- Today: the session lifetimes live twice in SQL text: `interval '8 hours'`, `'30 minutes'`, `'7 days'` in createSession (lines 71-72) and the idle `'30 minutes'`/`'7 days'` again in findSession (line 101); the player lifetime default `30` is a third place (line 64) and WEBSITE_SESSION_DAYS = 7 a fourth. The header (lines 9-13) restates them in prose, and sessionPlugin.test.ts restates them again. The admin-role list (line 27) is a fourth copy of "which roles are admin" next to the roles table (0001) and the permissions.
- Simpler: named constants (ADMIN_IDLE_MIN, PLAYER_IDLE_DAYS, ADMIN_ABSOLUTE_H, PLAYER_ABSOLUTE_DAYS) passed as parameters into both statements; derive admin kind from a permission (e.g. `admin.view`) instead of a role-name list (CLAUDE.md and 0001 say code checks permissions, never role names; note `organizer` has no admin.view, so the rule would need to be agreed; unsure, owner decision).
- Owner sees a difference: no
- Size: small (constants); medium if the role list becomes a permission rule

### S02-5 [stale-comment]

- Where: apps/server/src/auth/rateRules.ts:17 ("Settings in admin (WP-20) replace these values later"), apps/server/src/config/features.ts:3-9 ("Feature flags of the first draft ... Read from the environment until the `features` settings document is editable (WP-20)")
- Today: both still promise a work package that moves these values into admin settings. The admin settings documents that exist today are matchmaking, seasons, integrations, security, rate_limits (settingText.ts:40-46) and the rate_limits document holds only round-command limits (round/guessLimits.ts), not RATE_RULES; there is no `features` document (verified by grep: RATE_RULES is read only as constants). The feature header also says "first draft".
- Simpler: delete the two promises (or move them to BACKLOG if still wanted); state that these are deployment constants.
- Owner sees a difference: no
- Size: small

### S02-6 [duplication]

- Where: apps/server/src/auth/accountExport.ts:29-31, apps/server/src/auth/accountExportPlay.ts:19-21
- Today: `type Part<K>` and `const iso` are defined identically in both files; every export section repeats the `rows.map(x => ({... createdAt: x.created_at.toISOString()}))` shape by hand.
- Simpler: export `iso`/`Part` once (accountExportPlay or a small shared file); optionally let the pg type parser or one `toIso` helper return ISO strings.
- Owner sees a difference: no
- Size: small

### S02-7 [other]

- Where: apps/server/src/auth/sessions.ts:13 (header), :147-173
- Today: header line 13 runs two sentences into one long line (comment-format only). `revokeSession`, `revokeOtherSessions`, `revokeAccountSessions`, `accountSessionIds` are four near-identical UPDATE/SELECT-by-account statements; `revokeAccountSessions` accepts `DbPool | pg.PoolClient` and could serve `revokeOtherSessions` with an optional `except` argument.
- Simpler: one `revokeAccountSessions(db, accountId, { except? })`.
- Owner sees a difference: no
- Size: small

### S02-8 [duplication]

- Where: apps/server/src/auth/websiteAccounts.ts:51-65 (createLinked), :68-86 (rename); header line 15-16 "Adapted from Bingo's websiteAccounts.ts"
- Today: two functions loop over `nameCandidates(name)` with the same `let tries = 0 ... if ((tries += 1) > 30) break; throw new Error('no free display name')` shape; 30 is a magic number written twice. The file is a copy adapted from Bingo (account code duplicated with Bingo and Cases, as listed as known: confirmed here for websiteAccounts, accounts.ts and handoff's `nameCandidates`/`applyRoles`).
- Simpler: one `claimName(c, wanted, tryOne)` helper with a MAX_NAME_TRIES constant. The Bingo/Cases copy: FOR THE KIT to host the linked-account code (the kit already supplies `mappedRoles`, `WebsiteIdentity`, `figureCode`, so account creation by website identity is the remaining platform part).
- Owner sees a difference: no
- Size: small (helper); large (move to kit)

### S02-9 [security]

- Where: apps/embed-loader/src/index.ts:113
- Today: the iframe is created with `sandbox="allow-scripts allow-same-origin allow-popups allow-forms"`. With both allow-scripts and allow-same-origin the sandbox does not isolate the framed page from its own origin; it only limits popups/forms/top navigation. This is safe only because the game is served from another origin than the host page; if an operator ever serves embed.js from the host's own origin the frame can remove its own sandbox. The origin check on messages (gameOrigin, frame source, `smg` envelope, never `*`) is correct, and `frameUrl` encodes every path part.
- Simpler: keep, but add a one-line comment that same-origin hosting is unsupported, or refuse (return) in `mount` when `new URL(base).origin === location.origin`. Also `allow-popups-to-escape-sandbox`/`allow-top-navigation-by-user-activation` are deliberately absent; confirm that is intended (unsure).
- Owner sees a difference: no
- Size: small

### S02-10 [config/ops]

- Where: apps/server/src/auth/password.ts:23-36, :61-65
- Today: the "common passwords" check is a ten-entry stand-in for a top-100k list that "is backlog"; it rejects almost nothing. `dummyPasswordHash` seeds from `Math.random()` (only a dummy for timing, so harmless).
- Simpler: either ship the real breached list (data file) or drop the 10-entry set and say plainly "length 12-128 only" so the code matches the claim of the spec; use `randomBytes` for the dummy so nobody has to reason about it.
- Owner sees a difference: no for the dummy; yes if the list grows (more passwords refused)
- Size: small (dummy), medium (real list)

### S02-11 [patch-on-patch]

- Where: apps/server/src/auth/twoFactor.ts:10-12, :192-203, :104-156
- Today: recovery codes are stored as HMAC, but the lookup still asks for "both hashes" (`recoveryLookups` returns keyed and legacy SHA-256; header says "a code stored before as plain SHA-256 still works until used", kit K27). That legacy path stays forever unless somebody removes it. `confirm` and `check` also each load the factor with an almost identical SELECT ... FOR UPDATE (only `IS NULL` / `IS NOT NULL` differs) and each recompute `matchingStep(openSeed(...))`.
- Simpler: if no install ever stored plain SHA-256 codes (this game's first release used the keyed hash? unsure, check git history/DECISIONS K27), drop the legacy lookup and use `recoveryHash` alone. Merge the two SELECTs into one `factorOf(c, accountId, confirmed: boolean)`.
- Owner sees a difference: no
- Size: small

### S02-12 [security]

- Where: apps/server/src/config/roundKey.ts:24-30, apps/server/src/config/env.ts:166-176
- Today: the fixed throw-away round/recovery key (derived from a public string in this repository) is used when `SMG_DEV` is set or `NODE_ENV === 'test'`. `checkDevSafe` refuses SMG_DEV only when `SMG_PUBLIC_URL` is set and non-local; it does not look at NODE_ENV=test at all, and it does not refuse SMG_DEV on a non-localhost `SMG_HOST` (e.g. 0.0.0.0) when SMG_PUBLIC_URL is absent. A production start with NODE_ENV=test (or SMG_DEV=1 without a public URL) would run with publicly known sealing keys for round seeds, TOTP secrets and recovery codes, with no error. `checkAuthModeGiven` already requires an explicit mode in production, so the pattern exists.
- Simpler: refuse NODE_ENV=test together with a non-localhost SMG_HOST/SMG_PUBLIC_URL as checkDevSafe does for SMG_DEV; or let `requiredKey` allow the fixed key only when SMG_DEV is set and the host is local.
- Owner sees a difference: no (only a misconfigured start now refuses)
- Size: small

### S02-13 [dead-code]

- Where: apps/server/src/db/migrations/0002_accounts.sql:37 (`ip_prefix inet`)
- Today: `smg.sessions.ip_prefix` is created but never read or written (grep over apps/server/src finds no use; the audit log stores `ip` instead). Also the 0002 header says "E-mail verification and 2FA tables arrive when those features leave their flags" while 2FA tables are in 0008 and the flag still exists (config/features.ts), i.e. the sentence is half-true. 0009 `identity_providers.kind CHECK IN ('jwt_handoff')` is widened to `proxy_header` by a later migration (websiteAccounts.ts:43 inserts that kind); outside my file list, not checked.
- Simpler: a new migration dropping the unused column (migrations are append-only, so not an edit of 0002); fix or drop the header sentence.
- Owner sees a difference: no
- Size: small

## Notes on the known items in this slice

- Account code duplicated with Bingo: confirmed in apps/server/src/auth/websiteAccounts.ts ("Adapted from Bingo's websiteAccounts.ts"), roundKey.ts ("Adapted from Bingo's seedKey.ts") and chat/retention.ts/auth/retention.ts ("Bingo's match/retention.ts without its marks purge"). See S02-8.
- No result layouts, round layouts, ranking components, docked.css, data-sk-own-pin or game-sdk web.ts in this slice (not met).
- No kit-overlap found for password policy, retention timers, transactions or name candidates (grep over node_modules/@seasonal/kit finds none), so S02-8's FOR THE KIT part is a proposal, not an existing kit feature.
- Checked and fine: rate limiting, CSRF/writeCheck and cookie handling in sessionPlugin.ts; password hash/verify; 2FA step reuse; audit hash chain with advisory lock; account export never selects secret columns (test covers it); chat pipeline order; embed-loader message origin checks; build.mjs devStub; CLI secret reading.
