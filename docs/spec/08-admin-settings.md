# 08 — Admin Settings Catalogue

> Part of the Seasonal Mini Games specification. Index: [README](README.md). Bingo references: see [README](README.md) §2.

## 1. Principles (adopted)

- The admin app, its navigation model, and forms generated from the same zod schemas the server validates with (defaults, bounds and help text from schema metadata) are as in Bingo 11 §1.
- The host's round form and the development Quick Test show every field's help as one line under the field, in the words of the setting's definition (DECISIONS T64). A field that cannot be changed now (it follows another value, as a delay following the total, or holds for the match) looks locked, not only disabled: a muted fill and muted text, a dashed edge, the not-allowed cursor and a padlock with "locked" beside its label, in light and dark (owner decision O97, DECISIONS T354).
- Every change is a new version of its settings document, with history, diff and rollback, and is audited ([05](05-security-threat-model.md) §8). Confirm dialogs and 2FA step-up apply as in Bingo 11 §1.
- Bingo's settings documents `security`, `rate_limits` and `chat` are adopted with their keys (Bingo 11 §4); `branding`, `theme`, `notifications` and `features` are not built (the platform documents are `matchmaking`, `seasons`, `integrations`, `chat`, `security` and `rate_limits`, `packages/contracts/src/settings/platform.ts`). This catalogue lists only the keys that are new or different.
- Definitions with their defaults live in `packages/contracts/src/settings/` (platform) and `games/<game>/src/settings.ts` (each game). The tables below are the specification of those files. A document stores only what an admin changed: per key a new default and, for numbers, narrowed bounds (never wider than the table).
- Navigation differs from Bingo 11 §2: **Game rules** becomes **Games** (per-game settings and bounds), and a new **Seasons** area holds the feed status and halving days.

## 2. How to read the tables

- **Status:** *owner (On)* = decided by the owner, with its decision number in [DECISIONS.md](../DECISIONS.md) §1; *proposal* = a value the owner has not given yet, listed as an owner question in [BACKLOG.md](../BACKLOG.md); *technical* = a technical choice ([DECISIONS.md](../DECISIONS.md)).
- **Who:** *host* = the match's host chooses it per round, inside the bounds; *game admin* = permission `settings.game.edit` (role `game_admin`) sets the default and may narrow the min/max shown here, never widen them; *security admin* = role `security_admin`; *season admin* = permission `season.manage`.
- **Running rounds:** *frozen* = copied into the round at creation, so a change affects only rounds created afterwards; *immediate* = takes effect at once, also in running rounds; *next* = used the next time the value is read (stated per row).

## 3. Round and game settings (document `game.guess-the-number`)

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `round.secretMode` | `shared` | — | — (`shared`, `individual`) | modes: owner; default: owner (O15) | host | frozen |
| `round.cooldownS` | 10 | 3 | 60 | bounds: owner; default: owner (O15) | host | frozen (changed only by Heatwave) |
| `round.inactivityLimitS` | 60 | 20 (or 0 = off) | 600 | owner (O71): out of the round after this long without a guess (02 §5.3); 0 switches it off, 1–19 are refused | host | frozen |
| `round.inactivityWarnS` | 30 | 5 | 590 | owner (O71): the countdown to the limit shows from then on; must be below `round.inactivityLimitS` while the limit is on (checked in the round-setup request and again when the round is made, DECISIONS T267) | host | frozen |
| `round.rangeLow` | 1 | −1 000 000 | 1 000 000 | owner (O18); `rangeHigh` ≥ `rangeLow` + 9 | host | frozen |
| `round.rangeHigh` | 1 000 | −1 000 000 | 1 000 000 | owner (O18); `rangeHigh` ≥ `rangeLow` + 9 | host | frozen |
| `round.rangeVisible` | true | — | — | owner (O19): off hides the range until the end (02 §3) | host | frozen |
| `round.countdownS` | 10 | 3 | 30 | owner decision O118: long enough to read the round's intro screen (owner decision 36); a stored 5 s became 10 s (migration 0021) | host | frozen |
| `round.maxDurationMin` | 10 | 1 | 60 | owner (O15) | host | frozen |
| `round.feedbackVisibility` | `full` | — | — (`own`, `numbers`, `full`) | owner (O8) | host (shared mode) | frozen |
| `round.comments` | true | — | — | owner (O21): a closeness comment on every guess, seen exactly where its answer is seen (02 §6.3) | host | frozen |
| `comments.wayOffAbove` | 50 % | 20 | 90 | proposal: a guess farther from the secret than this share of the range's width is "way off" (02 §6.3) | game admin | frozen |
| `comments.coldAbove` | 25 % | 10 | 60 | proposal: "cold" above this share | game admin | frozen |
| `comments.coolAbove` | 10 % | 3 | 40 | proposal: "cool" above this share | game admin | frozen |
| `comments.warmAbove` | 3 % | 1 | 20 | proposal: "warm" above this share | game admin | frozen |
| `comments.hotAbove` | 1 % | 0.5 | 10 | proposal: "hot" above this share; at or under it "burning" (more than 2 away). The five thresholds must fall from way off to hot | game admin | frozen |
| `comments.trendPercent` | 33 % | 0 | 100 | owner (O327): how often a guess in another tier than the player's last one gets a trend line ("getting warmer") instead of a tier line (DECISIONS T71) | game admin | frozen |
| `round.marginWindowS` | 2 | 0.5 | 10 | owner (O33): how long after the winning guess a correct guess still counts for the winning margin (02 §9) | game admin | frozen |
| `round.seasonSource` | `inSeason` | — | — (`inSeason`, `manual`) | owner (default: O15) | host | frozen |
| `round.specialOn` | true | — | — | owner (O15) | host | frozen |
| `round.teamsOn` | true | — | — | owner (O15) | host (shared mode) | frozen |
| `round.halving` | false | — | — | owner (only on a halving day) | host | frozen |
| `round.repeatGuessRejected` | true | — | — | owner (O15) | game admin | frozen |
| `spring.hintType` | `lastDigit` | — | — (`lastDigit`, `half`) | owner (O56) | game admin | frozen |
| `summer.stepS` | 1 | 1 | 10 | owner (O57, O63) | host ("Heatwave step", a summer round); default: game admin | frozen |
| `summer.stepIntervalS` | 10 | 5 | 300 | owner (O57, O63) | host ("Heatwave every", a summer round); default: game admin | frozen |
| Heatwave floor | 3 s | — | — | owner (not a setting) | — | — |
| `autumn.intervalS` | 20 | 5 | 120 | owner (O15) | game admin | frozen |
| `autumn.count` | 10 | 1 | 100 | owner (O15) | game admin | frozen |
| `autumn.minRemaining` | 10 | 2 | 1 000 | owner (O15) | game admin | frozen |
| `winter.delayS` | 3 | 1 | 10 | owner (O15) | game admin | frozen |
| `halving.intervalS` | 60 | 15 | 600 | owner (O15) | game admin | frozen |
| `halving.minRangeSize` | 8 | 2 | 100 | owner (O15) | game admin | frozen |
| `points.sharedWinner` | 10 | 0 | 1 000 | owner (O11) | game admin | frozen |
| `points.individualPlaces` | `[10, 7, 5, 3]` | each 0 | each 1 000, at most 20 entries | owner (O11) | game admin | frozen |
| `points.individualOtherSolver` | 1 | 0 | 1 000 | owner (O11) | game admin | frozen |
| `fairness.commitReveal` | true | — | — | owner (O9) | game admin | frozen |
| Team points per round win | 1 | — | — | owner (O12, not a setting) | — | — |

- The host form shows each host-chosen value with its default preselected and refuses values outside the bounds with a plain sentence. The server validates again (`ROUND_SETTINGS_INVALID`).
- The sentence comes from the setting's own check, one wording for the host form, the Quick Test, the admin's settings table and the server's answers, and stands under the field it belongs to; a refused pair names the warning ("The warning must be shorter than the limit.", owner decision 74; DECISIONS T276).
- The inactivity limit and warning are offered wherever a round is set up, the Quick Test included (owner decision 75).

### 3.1 Seasonal Safecracker (document `game.safecracker`, [02b](02b-game-safecracker.md))

Platform round keys (`round.secretMode`, `round.cooldownS`, `round.inactivityLimitS`, `round.inactivityWarnS`, `round.countdownS`, `round.maxDurationMin`, `round.marginWindowS`, `round.seasonSource`, `round.specialOn`, `round.teamsOn`, `points.*`, `fairness.commitReveal`) and the special timings (`summer.*`, `autumn.intervalS`, `winter.delayS`) as in §3. Shared guess keys as in 08 §3 (`round.feedbackVisibility`, `round.comments`, `comments.trendPercent`, `round.repeatGuessRejected`). Not used by this game: `round.rangeLow`, `round.rangeHigh`, `round.rangeVisible`, `comments.*Above`, `spring.hintType`, `autumn.count`, `autumn.minRemaining`, `round.halving` and `halving.*` (`halvingAllowed` off, 02b §7.4).

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `code.length` | 4 | 3 | 6 | owner (O65): digits in the secret code (02b §3) | host | frozen |
| `code.digits` | 10 | 4 | 10 | owner (O65): the digits 0 … digits − 1 are in use; repeats allowed (02b §3) | host | frozen |
| `autumn.digitsPerFall` | 1 | 1 | 3 | owner (O65): digits that fall per Leaf Fall; replaces `autumn.count` for this game (02b §7.3) | game admin | frozen |
| Tier score bounds | 0.25 / 0.45 / 0.60 / 0.75 | — | — | owner (O65), not a setting: fixed table of 02b §6 | — | — |

### 3.2 Seasonal Bomb Defusal (document `game.bomb-defusal`, [02c](02c-game-bomb-defusal.md))

Shared guess keys as in 08 §3 (`round.secretMode`, `round.cooldownS`, `round.inactivityLimitS`, `round.inactivityWarnS`, `round.countdownS`, `round.maxDurationMin`, `round.feedbackVisibility`, `round.comments`, `comments.trendPercent`, `round.marginWindowS`, `round.seasonSource`, `round.specialOn`, `round.teamsOn`, `round.repeatGuessRejected`, `summer.*`, `autumn.intervalS`, `winter.delayS`, `points.*`, `fairness.commitReveal`). Not used by this game: `round.rangeLow`, `round.rangeHigh`, `round.rangeVisible`, `round.halving`, `halving.*`, `spring.hintType`, `autumn.count`, `autumn.minRemaining`, the `comments.*Above` thresholds.

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `bomb.wires` | 6 | 4 | 8 | owner (O65): the first N colours of red, blue, yellow, green, white, black, orange, purple (02c §3) | host | frozen |
| `bomb.cuts` | 4 | 3 | 6 | owner (O65); at most `bomb.wires` | host | frozen |
| `bomb.explosionPenaltyS` | 5 | 0 | 30 | owner (O40, O65): the host chooses it for each round, 0 allowed. Added to the cooldown on a wrong first cut (02c §5.2) | host | frozen |
| `autumn.wiresPerFall` | — | — | — | removed by owner decision 42: each Leaf Fall marks one wire (02c §8.3) | — | — |
| Tier rule | fixed | — | — | owner (O65), not a setting: k = 1 … cuts − 2 spread evenly over cold … burning (02c §7) | — | — |

### 3.3 Seasonal Target (document `game.seasonal-target`, [02d](02d-game-seasonal-target.md))

Shared guess keys as in 08 §3 (`round.secretMode`, `round.cooldownS`, `round.inactivityLimitS`, `round.inactivityWarnS`, `round.countdownS`, `round.maxDurationMin`, `round.feedbackVisibility`, `round.comments`, `comments.trendPercent`, `round.marginWindowS`, `round.seasonSource`, `round.specialOn`, `round.teamsOn`, `round.halving`, `round.repeatGuessRejected`, `summer.*`, `autumn.intervalS`, `autumn.count`, `winter.delayS`, `halving.intervalS`, `points.*`, `fairness.commitReveal`). Not used: `round.rangeLow`, `round.rangeHigh`, `round.rangeVisible`, `comments.*Above`, `spring.hintType`, `halving.minRangeSize`.

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `target.size` | 20 | 8 | 30 | owner (O45): the square tile grid's side in tiles; row 1 is north (02d §3) | host | frozen |
| `target.feedback` | `closeness` | — | — (`direction`, `distance`, `closeness`) | owner (O43; default O53): distance and direction, distance only, warm/cold only (a stored explicit value keeps its value); the host's round setting, chosen in the round form; the next round's form keeps the last choice (02d §3, §5) | host | frozen |
| `autumn.minCellsLeft` | 10 | 2 | 50 | owner (O65): Leaf Fall stops when fewer candidate tiles would remain (02d §8.3); at most 50, so tiles can fall on an 8 × 8 grid (O45) | game admin | frozen |
| `halving.minCells` | 16 | 4 | 32 | owner (O65): halving stops once the target area has this many tiles or fewer (02d §8.4); at most 32, so an 8 × 8 grid is halved at least once (O45) | game admin | frozen |
| Closeness tier table (way off, cold, cool, warm, hot above 48 / 32 / 20 / 12 / 6 % of the diagonal and above a minimum of n = 61 / 40 / 20 / 13 / 8, n the squared distance in tiles; touching = just missed) | — | — | — | owner (O65), not a setting: Leaf Fall's `closeness` candidates depend on it (02d §7; `games/seasonal-target/src/geometry.ts`) | — | — |

### 3.4 Seasonal Mind Games (document `game.mind-games`, [02e](02e-game-mind-games.md))

Platform round keys used: `round.countdownS`, `round.seasonSource` (the round's season, which changes no rule, 02e §12), and `round.resultHoldS`, which only a `phased` game's document holds (below).

Not used by this game, because the `phased` class has no cooldown, specials, inactivity limit, secret or proof ([04](04-software-architecture.md) §4.8): `round.secretMode`, `round.cooldownS`, `round.inactivityLimitS`, `round.inactivityWarnS`, `round.maxDurationMin` (the plan's end replaces it), `round.marginWindowS`, `round.specialOn`, `round.teamsOn`, `round.halving`, every shared guess key, `spring.*`, `summer.*`, `autumn.*`, `winter.*`, `halving.*`, `points.*`, `fairness.commitReveal`.

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `round.resultHoldS` | 5 | 1 | 20 | owner (O106, O327): the game screen stays this long after the plan's end before the result, so everyone sees the last switches; default and bounds the owner's decided values (DECISIONS T384, O327), whole seconds; the lower bound is T380's settle; a platform key of every `phased` game, "Hold before the result" in the host form and the Quick Test | host | frozen |
| `mind.totalS` | 120 | 30 | 600 | default: owner (O78); bounds: *proposal* | host | frozen |
| `mind.delayAuto` | true | — | — | owner (O96): the delay is a quarter of the total, rounded down, and follows it; off: `mind.delayS` applies | host | frozen |
| `mind.delayS` | 30 | 5 | 120 | default: owner (O78); bounds and the rule 2 × delay + 10 ≤ total: *proposal* (02e §3); used only with `mind.delayAuto` off | host | frozen |
| `mind.joinAuto` | true | — | — | owner (O78): the join time is half the total, rounded down, and follows it; off: `mind.joinS` applies | host | frozen |
| `mind.joinS` | 60 | 10 | 590 | owner (O78); bounds: *proposal*; at most total − delay; used only with `mind.joinAuto` off | host | frozen |
| `mind.allOption` | false | — | — | owner (O77): the fifth choice "All" | host | frozen |
| `mind.switchVisibility` | `perPlayer` | — | — (`hidden`, `visible`, `perPlayer`) | owner (O82) | host | frozen |
| `mind.winnerPlace` | 1 | 1 | 5 | owner (O83): 1 the least chosen; 5 only with `mind.allOption` on | host | frozen |
| `mind.rounds` | 6 | 1 | 20 | default: owner (O85); bounds: *proposal*; the first round's value holds for the match (04 §4.8 rule 7) | host (first round of a match) | frozen for the match |
| `mind.pauseS` | 15 | 5 | 120 | default: owner (O86); bounds: *proposal*; the host's Start next round now ends it early | host (first round of a match) | frozen for the match |
| Points for a winning final choice | 1; All 2 | — | — | owner (O84, not a setting) | — | — |
| Feed lines in a view | newest 60 | — | — | *proposal*, not a setting (02e §6.1) | — | — |

The cross-key rules are the game's `problem` (owner decision 74; 02e §3), with the delay in force (a quarter of the total while `mind.delayAuto` is on): the delay at most (total − 10 s) / 2; with `mind.joinAuto` off the join time at most total − delay; `mind.winnerPlace` 5 only with All on. With the defaults the delay is 30 s, the join time 60 s, choices close at 90 s, the plan ends at 120 s and the result shows at 125 s.

## 4. Match settings (document `matchmaking`)

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `match.minPlayersPerRound` | 2 | 1 | 50 | owner (O15); in a series of a `phased` game only for its first round (04 §4.8 rule 7) | game admin | next: read when a countdown starts |
| `match.maxPlayers` | 500 | 2 | 1 000 | owner (O15) | game admin (host picks up to it) | next: read on join |
| `match.lobbyIdleCloseMin` | 60 | 10 | 1 440 | owner (O15, O28): a match with no round for this long closes itself, counted from the later of its creation and its last round's creation or end; checked every minute and on server start ([02](02-game-guess-the-number.md) §2) | game admin | immediate |
| `match.maxConcurrentRounds` | 20 | 1 | 100 | technical (per server): a round created while this many rounds of the server have not ended (also those being created) is refused with `SERVER_BUSY` (503), "The server is running as many rounds as it can. Try again in a moment." (owner decision O131) | game admin | next: read at round creation |
| `leaderboard.minPlayersForPoints` | 4 | 2 | 50 | owner (O11) | game admin | next: read at round end |
| `leaderboard.periodLength` | meteorological season | — | — | owner (O30): spring March–May, summer June–August, autumn September–November, winter December–February, in UTC; not a stored setting (DECISIONS T107) | — | — |
| `leaderboard.abortedMatchesCount` | off | — | — | owner (O31): off, aborting a match takes back its league points; a match ended normally keeps them | game admin | immediate |

## 5. Seasons (documents `seasons`, `integrations`)

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `seasons.feedUrl` | empty (In Season off) | — | — (HTTPS; its host is the one the feed may reach, every address public, 07 §5) | technical | security admin | next poll |
| `inSeason.pollS` | 300 | 60 | 3 600 | technical | season admin | immediate |
| `inSeason.staleAfterH` | 24 | 1 | 168 | owner (O15) | season admin | next: read at round creation |
| `halving.timeZone` | `UTC` | — | — (IANA zone) | owner (O15) | season admin | next: read at round creation |
| halving days (not a key: the table `smg.halving_days`, edited at `/admin/halving-days`, 06 §2.6) | empty | — | — (list of date + token) | owner (real halving days) | season admin | next: read at round creation |
| `integrations.chatProvider` | `builtin` (while unset: `SMG_CHAT_PROVIDER`, website mode `hostEmbed`, DECISIONS T236; the page shows the one in effect and why, T240) | — | — (`none`, `builtin`, `hostEmbed`) | technical ([07](07-integration.md) §2) | security admin | immediate (clients reload the panel) |
| `integrations.hostChatUrl` | empty (website mode: the website's `/embed/chat?room=mini-games`) | — | — | adopted | security admin | immediate |

## 6. Security and limits (documents `security`, `rate_limits`)

| Key | Default | Min | Max | Status | Who | Running rounds |
|---|---|---|---|---|---|---|
| `antiMulti.minAccountAgeH` | 0 (off) | 0 | 720 | owner (O10); a younger account is left off a shared roster (DECISIONS T103) | security admin | next: read when a roster freezes |
| `antiMulti.requireLinkedChat` | false | — | — | owner (O10); website installs only: without a JWT handoff provider the form disables it with its reason and the server refuses it (DECISIONS T103); in website mode (§7 of 07) not shown and without effect (O68, T222) | security admin | next: read when a roster freezes |
| `rate.guessPerAccountPerS` | 4 / s | 1 / s | 10 / s | technical | security admin | immediate |
| `rate.httpGuessPerSessionPerMin` | 60 / min | 12 / min | 240 / min | technical | security admin | immediate |
| `rate.teamChoosePerMin` | 12 / min | 1 / min | 60 / min | technical: one team change per 60 s ÷ this per account, `team.choose` and `POST …/team` alike; within it `RATE_LIMITED` ([05](05-security-threat-model.md) §5, O130) | security admin | immediate (read every second) |
| `rate.hostRoundCommandsPerMin` | 30 / min | 6 / min | 120 / min | technical: one round command (create, start, end, abort, a series' next settings and start) per 60 s ÷ this per host, over HTTP and the socket alike; within it `RATE_LIMITED` (05 §5, O130) | security admin | immediate (read every second) |
| `rate.roundQueueBound` | 5 000 | 1 000 | 20 000 | technical | security admin | immediate |
| `abuse.cooldownRejectsPerMin` | 20 | 5 | 200 | technical | security admin | immediate |
| `abuse.botTimingWindowMs` | 30 | 5 | 200 | technical: accepted guesses that arrive within this many ms after the account's previous cooldown ended raise the abuse score once more than 3 of them come in a minute (one signal a minute, 05 §7, O131) | security admin | immediate (read every second) |

All Bingo security and rate-limit keys (Bingo 03 §13, Bingo 11 §3.10) keep their defaults and bounds. Loosening beyond a shipped default shows a warning, as in Bingo.

## 7. Server configuration (environment, not admin-editable)

These are operator settings in `/etc/smg/<env>.env`, validated at start ([10](10-repository-structure.md) §5). They are listed here so that the catalogue is complete.

| Variable | Default | Min | Max | Status |
|---|---|---|---|---|
| `SMG_ROUND_KEY` | generated at install (32 bytes) | — | — | technical |
| `SMG_RECOVERY_KEY` | generated at install (32 bytes), made once and kept; an install made before it gains it on its next run | — | — | technical: keys the two-factor recovery codes' hashes (HMAC-SHA-256, kit K20), a secret of its own, never the round key and never the one that seals the TOTP secrets |
| `SMG_ENGINE_BATCH_MS` | 20 | 5 | 100 | technical: group-commit window ([04](04-software-architecture.md) §5.3) |
| `SMG_ENGINE_BATCH_MAX` | 200 | 50 | 1 000 | technical |
| `SMG_SCHEDULER_POLL_MS` | 100 | 50 | 1 000 | technical |
| `SMG_ROOM_FRAME_MS` | 100 | 0 | 250 | technical: a round's room frames are merged over this window, the first sent at once (DECISIONS T49) |
| `SMG_DEV_FEED_URL` | unset | — | — | technical: development builds only, a local In Season feed (DECISIONS T42) |
| Others (`SMG_PUBLIC_URL`, `SMG_BASE_PATH`, `SMG_TRUSTED_PROXIES`, `DATABASE_URL`, …) | as Bingo's `SBR_*` counterparts | | | adopted (Bingo 08 §5, 09 §1) |
