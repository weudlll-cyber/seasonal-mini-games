## LEDGER

osv-scanner.toml | read | S22-14
package.json | read | S22-13
packages/application/package.json | read | no finding
packages/application/src/audit/ports.ts | read | no finding
packages/application/src/fakes.ts | read | no finding
packages/application/src/index.ts | read | no finding
packages/application/src/round/fakes.ts | read | S22-10
packages/application/src/round/roundSession.test.ts | read | S22-12
packages/application/src/round/roundSession.ts | read | S22-5, S22-12
packages/application/src/round/roundSettings.test.ts | read | no finding
packages/application/src/round/roundSettings.ts | read | S22-1, S22-9, S22-12
packages/application/src/round/verify.ts | read | no finding
packages/application/src/settings/diff.test.ts | read | no finding
packages/application/src/settings/diff.ts | read | S22-5
packages/application/src/settings/ports.ts | read | no finding
packages/application/src/settings/settingsService.test.ts | read | no finding
packages/application/src/settings/settingsService.ts | read | S22-1, S22-5, S22-12
packages/application/tsconfig.json | read | no finding
packages/contracts/package.json | read | no finding
packages/contracts/src/http/accountExport.ts | read | no finding
packages/contracts/src/http/admin.ts | read | S22-8
packages/contracts/src/http/boards.ts | read | S22-7
packages/contracts/src/http/chat.ts | read | S22-8
packages/contracts/src/http/integration.ts | read | S22-7
packages/contracts/src/http/play.ts | read | S22-3, S22-12, S22-15
packages/contracts/src/http/session.ts | read | no finding
packages/contracts/src/index.ts | read | no finding
packages/contracts/src/settings/chat.ts | read | S22-6, S22-8
packages/contracts/src/settings/platform.ts | read | S22-6
packages/contracts/src/settings/security.ts | read | S22-6
packages/contracts/src/withoutEval.ts | read | no finding
packages/contracts/tsconfig.json | read | no finding
packages/domain/package.json | read | no finding
packages/domain/src/audit/hashChain.test.ts | read | no finding
packages/domain/src/audit/hashChain.ts | read | no finding
packages/domain/src/index.ts | read | no finding
packages/domain/src/league/periods.test.ts | read | no finding
packages/domain/src/league/periods.ts | read | no finding
packages/domain/src/round/builder.ts | read | no finding
packages/domain/src/round/closest.test.ts | read | no finding
packages/domain/src/round/closest.ts | read | no finding
packages/domain/src/round/evolve.ts | read | S22-9
packages/domain/src/round/fakes.ts | read | S22-10
packages/domain/src/round/guess.test.ts | read | no finding
packages/domain/src/round/guess.ts | read | no finding
packages/domain/src/round/inactivity.test.ts | read | no finding
packages/domain/src/round/inactivity.ts | read | S22-11
packages/domain/src/round/lifecycle.test.ts | read | no finding
packages/domain/src/round/lifecycle.ts | read | S22-4, S22-12
packages/domain/src/round/phased.test.ts | read | no finding
packages/domain/src/round/phased.ts | read | S22-9
packages/domain/src/round/results.test.ts | read | no finding
packages/domain/src/round/results.ts | read | S22-9
packages/domain/src/round/round.properties.test.ts | read | no finding
packages/domain/src/round/specials.test.ts | read | no finding
packages/domain/src/round/specials.ts | read | S22-11
packages/domain/src/round/step.ts | read | S22-9
packages/domain/src/round/types.ts | read | S22-9
packages/domain/tsconfig.json | read | S22-2

## FINDINGS

### S22-1 [duplication] [two-mechanisms]

- Where: packages/application/src/round/roundSettings.ts:129-136; packages/application/src/settings/settingsService.ts:106-113; settingsService.ts:40-42 (DocumentRule)
- Today: the same three-step check (platform cross-key rule `inactivityIssue`, then the game's `problem`, then the "string = form sentence, object = field sentence" branch) is written out twice: once when a round is created and once when an admin saves defaults. The inactivity rule is hard-wired into the generic SettingsService next to a separate injectable `rules` map for the game's rule, so one job has two mechanisms (special case plus plug-in).
- Simpler: one function in game-sdk or application, e.g. `documentIssue(values, gameRule)` returning `SettingIssue | null` (inactivity folded in as the first rule), used by both call sites; the string/object normalisation lives once.
- Owner sees a difference: no
- Size: small

### S22-2 [stale-comment]

- Where: packages/domain/tsconfig.json:7
- Today: says node types are included "so the DRBG can call node:crypto HMAC". The DRBG is in packages/game-sdk/src/crypto.ts; domain only needs node types for `audit/hashChain.ts` (createHash) and `Buffer.compare`.
- Simpler: fix the sentence to name hashChain.
- Owner sees a difference: no
- Size: small

### S22-3 [stale-comment]

- Where: packages/contracts/src/http/play.ts:105-113
- Today: in `MatchDetailsView` the comment "A series of rounds ... null for a match that is no series." sits above the `myPrefs` comment and field, and the `series` field comes after them. The first comment belongs to `series`, the second to `myPrefs`; they were interleaved when `myPrefs` was added later (patch on patch).
- Simpler: move `myPrefs` and its comment above, or `series` comment down to `series`.
- Owner sees a difference: no
- Size: small

### S22-4 [two-mechanisms]

- Where: packages/domain/src/round/lifecycle.ts:172-191 (`TEAMS`, `withTeams`), comment 174-177
- Today: the engine has its own team-balancing fallback (smallest team, tie by seed) although the comment itself says the server already places players in the match's smallest team before the round (03 §5, T82); the fallback is "for rosters handed over without teams (T264)". Two mechanisms place players into teams, and `TEAMS` repeats the Season list that game-sdk (`Season`) and contracts (`SeasonName`) already define (three copies of the four names, contracts play.ts:25, lifecycle.ts:172).
- Simpler: if every caller passes teams, drop `withTeams` (and its test in lifecycle.test.ts:32-42) and refuse a roster without them; otherwise keep one mechanism only. Derive the team list from the game-sdk Season type/list. Not verified whether apps/server always passes teams (outside this slice), so confirm there first.
- Owner sees a difference: no
- Size: small

### S22-5 [duplication]

- Where: packages/application/src/round/roundSession.ts:37 and roundSession.test.ts:24 (`hex`); packages/application/src/round/verify.ts:33-34 (inverse); settings/diff.ts:30 and settingsService.ts:150 (`JSON.stringify(a) !== JSON.stringify(b)` as override equality)
- Today: a local `hex` helper and Buffer<->hex conversions are repeated; override equality by JSON string is written in two files (settingsService.checked compares `before[key] ?? {}` against `o`, diff.ts compares `?? null`, so the two differ subtly in how "absent" is treated).
- Simpler: one `overridesEqual` exported from diff.ts used by both; hex helpers from game-sdk/crypto.
- Owner sees a difference: no
- Size: small

### S22-6 [config/ops] [duplication]

- Where: packages/contracts/src/settings/chat.ts:16 and 18-121; platform.ts:18-20 and 22-208; security.ts:15, 17-77 vs 79-148
- Today: `GAME_ADMIN` is declared in chat.ts and platform.ts, `SECURITY_ADMIN` in platform.ts and security.ts. Every one of about 30 SettingDef literals repeats `editPermission`, `hostChooses: false`, `running`, `status`, `spec`. security.ts has a `limit()` helper for the rate limits only, so the same job (building a def) is done by a helper in one group and by long literals in the others.
- Simpler: one shared `permissions` constants module and one small def builder (or defaults object spread) used by all documents.
- Owner sees a difference: no
- Size: small

### S22-7 [security]

- Where: packages/contracts/src/http/boards.ts:107-117 (`AdjustmentBody`); packages/contracts/src/http/integration.ts:75-81 (`EmbedOriginBody` regex `^https?://`)
- Today: `AdjustmentBody` (the staff leaderboard adjustment) is the only request body in the contracts without `.strict()`, although admin.ts's header says "unknown keys refused" and every other body is strict. `EmbedOriginBody` accepts `http://` origins for the embed allowlist/handoff, while webhooks and JWKS require https.
- Simpler: add `.strict()` to AdjustmentBody; decide whether embed origins may be http outside development (unsure whether a dev case needs it; if so gate by environment on the server).
- Owner sees a difference: no (only an invalid request body is refused where an extra key was ignored)
- Size: small

### S22-8 [magic-number]

- Where: packages/contracts/src/settings/chat.ts:95 ("wait 10 s between messages"); packages/contracts/src/http/admin.ts:165 ("older than 10 minutes"); packages/contracts/src/http/play.ts:118 ("2 s grace", real value is `INACTIVITY_GRACE_MS` in domain/round/inactivity.ts:33); packages/contracts/src/http/chat.ts:86 ("presets 5, 60, 1440") with max 43_200
- Today: numbers that are constants in the server code are written again as prose in help texts and comments, so a change of the code constant leaves the sentence wrong. I did not check the server for the 10 s / 10 min constants (outside this slice).
- Simpler: export the constants (e.g. in contracts or game-sdk) and build the help text from them, or drop the figure from the prose.
- Owner sees a difference: no (unless a constant changes later)
- Size: small

### S22-9 [two-mechanisms] [patch-on-patch]

- Where: packages/application/src/round/roundSettings.ts:53-71, 80-110; packages/domain/src/round/evolve.ts:52-80, 153, 168; step.ts:35; lifecycle.ts:113-123; results.ts:50-67; types.ts:47-50, 90-91, 105-106; phased.ts (whole)
- Today: the `phased` game class was added into the engine of the guess games by flags: optional `plan`, `member`, `enteredAt`, `won` fields, a second filtered settings list (`PHASED_PLATFORM_KEYS` + `PHASED_ROUND_SETTINGS`), eight platform values forced off in `phasedSettings` (inactivity, margin, special, teams, halving, commitReveal, secretMode, cooldown that "the round never uses: the rounds table's CHECK wants one", T288), and `state.plan === undefined` branches in at least five places. Placings, cooldown, solve, timeout and seed fields exist in phased rounds only to be zero or null (e.g. `guesses` kept 0 so a count does not show switches, T342).
- Simpler: two explicit round kinds (a discriminated `kind: 'guess' | 'phased'` state and event set) instead of optional fields and `plan === undefined` checks; the platform config of a phased round as its own small type instead of a full PlatformRoundConfig with off values; drop the CHECK workaround by making cooldown nullable.
- Owner sees a difference: no
- Size: large (event log shapes are persisted; needs migration or a read adapter)

### S22-10 [tests] [duplication]

- Where: packages/application/src/round/fakes.ts:19-117; packages/domain/src/round/fakes.ts:33-172
- Today: two different fake games both with id `pick` (one `find` plus a phased `pick` in application, one cooldown `pick` in domain; phased.test.ts adds a third, `vote`, plus its own `VoteDriver`). Fakes sit in `src/`, not in a test folder. In domain/fakes.ts the exported `interface Pick` shadows TypeScript's `Pick` utility, `PickDriver` keeps a one-field `deps: { secrets }` object, and its `run` re-implements `RoundSession.derive` (derive secrets once the game exists), so the test driver and the real session can drift.
- Simpler: build `PickDriver` on `RoundSession` (or one shared derive function), rename `Pick` (e.g. `PickAction`), merge the fake games where possible, keep fakes out of the shipped `src` entry (separate `testing` export).
- Owner sees a difference: no
- Size: small

### S22-11 [dead-code] [stale-comment]

- Where: packages/domain/src/round/specials.ts:25-28 (`Module` interface) and lifecycle.ts:99-102 (`module: Parameters<typeof nextSpecialAt>[1]`); packages/domain/src/round/inactivity.ts:53-54
- Today: to avoid the five-parameter GameModule generics a private structural `Module` type is used, and `nextDue`'s parameter type is written as `Parameters<typeof nextSpecialAt>[1]`, an indirection no reader can follow. In inactivity.ts the "not above 0" form is kept "so a round frozen before O71, without the key, has it off", compatibility code for old frozen configs; unsure whether any such round still exists in the database.
- Simpler: export `Module` (named, e.g. `SpecialSchedule`) from specials.ts and use it in nextDue; if no pre-O71 round remains, write `inactivityLimitMs === 0`.
- Owner sees a difference: no
- Size: small

### S22-12 [stale-comment] [docs]

- Where: packages/application/src/round/roundSettings.ts:3-24; settingsService.ts:3-23; roundSession.ts:3-15; roundSession.test.ts:3-13; packages/contracts/src/http/play.ts:3-19; packages/domain/src/round/lifecycle.ts:3-16
- Today: file headers have grown into change logs, one clause per later decision (O63, O71, O74, T55, T335, T340, T384 ...), some with broken line wrapping (roundSession.test.ts:6-11, settingsService.ts:12-14, lifecycle.ts:12-13). "Responsibility" no longer says what the file is for in one sentence. Also "250 ms later" (roundSettings.ts:82) is a frame timing quoted from another layer.
- Simpler: one-sentence responsibility per header; decision numbers stay in DECISIONS, not in each file.
- Owner sees a difference: no
- Size: small

### S22-13 [config/ops] [two-mechanisms]

- Where: package.json:24-26
- Today: three ways to name the unit-test projects: `test` uses `--project "!@smg/server"` plus two server runs, `test:unit` lists `--project` names with a glob, `test:coverage` lists folder paths and omits `packages/contracts` and games not named. The sets differ, so coverage covers fewer packages than `test:unit`.
- Simpler: derive all three from the vitest workspace config (one project list, coverage as a flag on the same run).
- Owner sees a difference: no
- Size: small

### S22-14 [config/ops] [dead-code]

- Where: osv-scanner.toml:1-12
- Today: the file contains only comments (no entries; the one ignore became unused). It stays referenced by ci.yml (per its header). I did not read ci.yml (other slice).
- Simpler: delete the file if osv-scanner works without a config; otherwise keep it, it is harmless.
- Owner sees a difference: no
- Size: small

### S22-15 [other]

- Where: packages/contracts/src/http/admin.ts:146-148 (`LiveRoundView.secretMode` nullable, T354) vs http/play.ts:160 (`RoundStateView.secretMode`), http/integration.ts:155 (`PublicCurrentRoundView.secretMode`), http/boards.ts:93 (profile `recent[].secretMode`)
- Today: only the live-round view allows a missing secret mode (games without secrets); the other three views still say `'shared' | 'individual'`, so a secretless/phased game must be given a made-up mode there (phasedSettings sets `secretMode: 'shared'`). Not verified at the server mapping code (outside this slice).
- Simpler: one `SecretMode | null` type used in all four, or document that phased rounds report 'shared' everywhere and drop the nullable one.
- Owner sees a difference: no
- Size: small

## Notes on known items

- Four result layouts, three round layouts, six ranking components, docked.css, data-sk-own-pin, game-sdk web.ts, account duplication, ops files, command-guard: none are in this slice (packages/application, contracts, domain only); not confirmed or corrected here.
- No FOR THE KIT items in this slice. No secrets or .env values met. No code in this slice writes kit state (data-sk-_, --sk-_, .sk-*).
