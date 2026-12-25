## LEDGER

docs/DECISIONS.md | read | S11-2, S11-3
docs/GAME-IDEAS.md | read | no finding
docs/GO-LIVE.md | read | S11-5, S11-10
docs/HANDOVER.md | read | S11-5
docs/HOW-TO-CHECK.md | read | S11-5
docs/OPEN.md | read | S11-1
docs/PRIVACY-DATA.md | read | no finding
docs/PROD-READINESS.md | read | S11-4, S11-9
docs/STOP-POINTS.md | read | S11-5
docs/code-review-checklist.md | read | S11-1
docs/design/list-games-result-screens.html | read | S11-11
docs/design/list-games-screens.html | read | S11-11
docs/design/mind-games-screens.html | read | S11-11
docs/notes/repair-audit-2026-12-13.md | read | S11-11
docs/operator-guide.md | read | S11-5, S11-10
docs/security-pass.md | read | S11-6
docs/spec/01-vision.md | read | no finding
docs/spec/02-game-guess-the-number.md | read | S11-1, S11-8
docs/spec/02b-game-safecracker.md | read | S11-8
docs/spec/02c-game-bomb-defusal.md | read | S11-8
docs/spec/02d-game-seasonal-target.md | read | no finding
docs/spec/02e-game-mind-games.md | read | S11-1, S11-8
docs/spec/03-seasonal-specials.md | read | no finding
docs/spec/04-software-architecture.md | read | S11-7, S11-12
docs/spec/05-security-threat-model.md | read | no finding
docs/spec/06-data-model-api-realtime.md | read | no finding
docs/spec/07-integration.md | read | no finding
docs/spec/08-admin-settings.md | read | S11-1
docs/spec/09-testing-strategy.md | read | S11-1, S11-7
docs/spec/10-repository-structure.md | read | S11-7
docs/spec/11-roadmap.md | read | S11-1
docs/spec/README.md | read | S11-1

## FINDINGS

### S11-1 [docs] [stale-comment]

- Where: docs/OPEN.md:1-4 (4-line stub pointing at BACKLOG); docs/spec/README.md:3,37-38; docs/spec/02-game-guess-the-number.md:52 ("[OPEN](../OPEN.md) (ab)"), 289; docs/spec/02e-game-mind-games.md:4; docs/spec/08-admin-settings.md:16; docs/spec/09-testing-strategy.md:15 ("listed in OPEN"); docs/spec/11-roadmap.md:4; docs/code-review-checklist.md:6 ("BACKLOG.md and OPEN.md updated in the same PR"); docs/PROD-READINESS.md:43 ("OPEN.md (r)"); docs/DECISIONS.md O254/O255/O258/O259 ("OPEN, Layout sweep findings"); .github/workflows/sweep.yml header (outside slice, same text "OPEN's Layout sweep findings").
- Today: OPEN.md was archived (docs/archive/OPEN-2026-12-22.md; BACKLOG.md:58 itself says "question (r)" lives in the archive). The spec and docs still send the reader to OPEN.md for owner questions by letter ((ab), (r)) and for "Layout sweep findings" / "Firefox/WebKit findings"; BACKLOG has none of those headings (grep: only line 58). The checklist tells every PR to update a file that is a stub.
- Simpler: delete OPEN.md; retarget every link to BACKLOG.md (or to the archive file where a letter is cited); drop checklist item "and OPEN.md".
- Owner sees a difference: no.
- Size: small (mechanical, ~20 lines in 12 files).

### S11-2 [docs] [stale-comment]

- Where: docs/DECISIONS.md:3 ("Settled ones (O1–O298 and T-numbers ...) are in archive/DECISIONS-settled.md"); docs/DECISIONS.md:80 (O308 "Applied in: none yet (with the adoption of kit v0.67.0)").
- Today: the archive file's own title is "Decisions, settled (before 2026-12-14)" and holds up to O237 (grep of the archive finds no O238/O250/O276/O298); O238–O319 are in DECISIONS.md. So the intro names a range the archive does not contain. O308 says "none yet" while the kit is v0.67.6 and STOP-POINTS.md:27 already lists the v0.67.0 rule as applied.
- Simpler: intro "O1–O237"; O308 "Applied in:" filled or the sentence removed.
- Owner sees a difference: no.
- Size: small.

### S11-3 [docs] [patch-on-patch]

- Where: docs/DECISIONS.md:12 (O241), 13 (O242), 14 (O243), 17 (O246), 18 (O247), 25-29 (O254, O255, O256, O258, O259), 33-34 (O262 then O263), 35-36 (O264, O265), 71 (the "O247 amended" entry placed after O300, out of numeric order), 67-69 (O296, O297, O298).
- Today: the file is 90 entries, of which about 25 are chains where a later entry withdraws or replaces the earlier one ("Replaced 2026-12-17 ... by the kit's useLeastRows", "built and withdrawn on the same day", "Replaced by O263 the same day", "corrected by O255", "amended 2026-12-22"). A reader has to follow O241 -> O246 -> O247 -> O258 -> O265 -> O276 to learn that useRowsFloor/useFloorFits no longer exist (verified: neither exists in packages/ui; RoomPanel.tsx uses the kit's useLeastRows). Each entry also carries a long "Applied in" file list that rots (e.g. apps/web/src/shell/pageFits.css, named in O258/O264, no longer exists).
- Simpler: keep one current entry per topic (floors, own pin, name rule K177, the nightly rule) and move the superseded chain to archive/DECISIONS-settled.md. The decision text stays, the file shrinks by roughly a third.
- Owner sees a difference: no.
- Size: medium.

### S11-4 [docs] [stale-comment]

- Where: docs/PROD-READINESS.md:3 (kit v0.42.1 handbook link, "Written on 2026-12-01"), 16 ("kit's workflows by v0.48.0's commit"), 17 (sweep.yml 120), 20 (scan.yml at v0.48.0), 49 ("ops/compose.yml line 125").
- Today: the review is a 2026-12-01 snapshot. Code now: .github/workflows/sweep.yml:64 timeout-minutes 60 (not 120); kit v0.67.6; docs/spec/10-repository-structure.md:136 says the same scan.yml is "v0.47.0", so two docs give two different old pins and neither is current. The checklist also lists knip, static-analysis and release timeouts only partly (knip 15, static-analysis 20 exist in the workflows, not in the row).
- Simpler: either mark the file explicitly as a dated snapshot (one line at the top) and stop maintaining the pins, or drop every version number and line number from it and point at `.github/workflows/` for the pins.
- Owner sees a difference: no.
- Size: small.

### S11-5 [docs] [duplication]

- Where: (a) docs/GO-LIVE.md:176-185 and docs/operator-guide.md:117-124 (the four-line `adduser backup-pull ... usermod ... install -d ... cp authorized_keys` block, word for word); GO-LIVE.md:194-210 and operator-guide.md:140,159-164 (the pull command and the drill commands); GO-LIVE.md:212-220 and operator-guide.md:142-154 (the scheduled task enable). (b) the ports/database table in docs/HOW-TO-CHECK.md:5-12, docs/spec/09-testing-strategy.md:21-26 and docs/spec/10-repository-structure.md:88-101 (three copies of the test/preview/review ports and databases). (c) docs/HANDOVER.md:53-56 repeats HOW-TO-CHECK's preview and review-pictures command lines; HANDOVER.md:23-24, 60 repeats O318/O319 and the rules in CLAUDE.md. (d) docs/STOP-POINTS.md rows 12-33 restate rules that are in spec 02 §12/§12.1 and DECISIONS (O241, O247, O291-O294).
- Today: every change to a backup step, a port or a floor must be made in two or three files; the copies already differ (GO-LIVE says drill key copy then `rm`; operator-guide says the same but its §1 says "never leave it on the server"; spec 10 still lists 3940/5440 history, HOW-TO-CHECK does not).
- Simpler: operator-guide is the one source for backup/pull/drill/task; GO-LIVE keeps only its order of steps and links to the guide sections. Ports table lives only in HOW-TO-CHECK; spec 09/10 link to it. HANDOVER keeps state and plan only and links to HOW-TO-CHECK for commands.
- Owner sees a difference: no.
- Size: medium.

### S11-6 [docs] [stale-comment] [security?]

- Where: docs/security-pass.md:16 and :60 ("CSP style-src 'unsafe-inline' ... accepted for now"), also :21.
- Today: the code has `style-src 'self'` and a test that forbids unsafe-inline (apps/server/src/http/plugins/securityHeaders.test.ts:78-81). docs/PROD-READINESS.md:23 already says this line "was stale" but the security-pass file, which is the record a reviewer reads, still lists it as an accepted open finding.
- Simpler: add one line to both ZAP tables: "Fixed by T430, no longer present" (or remove the row).
- Owner sees a difference: no.
- Size: small.

### S11-7 [docs] [stale-comment]

- Where: docs/spec/10-repository-structure.md:137 ("`codeql.yml`: analyze on pushes and pull requests to master and weekly"), :136 ("scan.yml at v0.47.0"), :54-57 (docs tree lists only BACKLOG, OPEN, DECISIONS, GAME-IDEAS, operator-guide, code-review-checklist); docs/spec/09-testing-strategy.md:15 (sweep "listed in OPEN").
- Today: .github/workflows/codeql.yml:13-14 runs every night at 04:23 (O257); the docs folder also holds HANDOVER, HOW-TO-CHECK, GO-LIVE, PROD-READINESS, STOP-POINTS, PRIVACY-DATA, security-pass, design/, notes/, archive/.
- Simpler: the spec's structure page should say "see docs/" instead of listing files, and the CI list should name the workflows only, not their schedules and kit pins (they are in the workflow headers).
- Owner sees a difference: no.
- Size: small.

### S11-8 [docs] [stale-comment] [layouts]

- Where: docs/spec/02-game-guess-the-number.md:247 and :291 (and 02b:147, 02c:144, 02e:180, 02e:193, 02e:220); docs/spec/02-game-guess-the-number.md:288-298 (the old two-column list stage, info column, phone info line); 02b §10:142-143; 02c §11:135-136.
- Today: contradiction inside spec 02 §12: line 247 says the docked strip is one height, 116 px (`--sk-dock-strip-height`, K159, O218); line 291 and four other places say "100 px high at every desktop size" (O210 F2). Code: apps/web/src/shell/shell.css:29 sets 116px. Second: line 288 states the stage with two columns and the info column "is gone from the platform (O209)", but lines 289-298 and the per-game sections 02b/02c still describe that stage in full (desktop two columns of guesses, 340 px info column, "at least 36 rows at 1440 x 900", "at least 11 rows" on a phone) and the host's round screen is the scene of §12.1. A reader cannot tell which text is live.
- Simpler: delete the described-but-gone stage text (about 20 lines per game section) and keep §12.1 plus the pointers; replace every "100 px" with the kit property name.
- Owner sees a difference: no.
- Size: medium.

### S11-9 [security] [config/ops]

- Where: docs/PROD-READINESS.md:33 ("No IP address in the database (the kit's rule) - open"), docs/PRIVACY-DATA.md:5,27,31.
- Today: a failed sign-in's IP address is stored in abuse_signals (kept "as long as the account") and the audit log keeps IPs without limit. The readiness row has been open since 2026-12-01 with the proposal "cut the signal's to a prefix"; it is the only kit security rule still open and not in HANDOVER's list of open items (HANDOVER.md:36-49 has no entry for it; unsure whether BACKLOG has one, not read here).
- Simpler: cut the abuse signal's address to a /24 (/48) prefix at write time, or give it a retention like webhook deliveries (30 days). One column, one purge.
- Owner sees a difference: no (admin's abuse page shows a prefix).
- Size: small.

### S11-10 [security] [docs]

- Where: docs/operator-guide.md:161-162 and docs/GO-LIVE.md:200-201 (the drill: `scp $HOME\smg-age-key.txt <alias>:smg-age-key.txt`, then run, then `rm`).
- Today: the private age key, the one that opens every backup and holds the round and recovery keys (operator-guide:23), is copied to the server's home directory with whatever mode scp gives it from a Windows source (unsure: umask on the server decides, often 0644), and stays there during the whole drill. The guide's own §1 says "never leave it on the server". The `rm` runs in the same ssh command after `;` so it runs on a failed drill too, which is good, but a dropped ssh connection leaves the key behind and GO-LIVE:206-210 only checks afterwards.
- Simpler: feed the key through the ssh connection instead of a file (`ssh ... "sudo smg restore --drill ... --identity /dev/stdin" < key`) if the kit's drill accepts a stream, or `ssh <alias> "umask 077; cat > smg-age-key.txt"` first. This is a kit question (the drill command is the kit's admin command): FOR THE KIT: a `--identity -` option.
- Owner sees a difference: no.
- Size: small. FOR THE KIT (the stream option).

### S11-11 [docs] [dead-code]

- Where: docs/design/list-games-screens.html (whole file, 214 lines; two-column stage, 340 px column, 190/150 px chat), docs/design/list-games-result-screens.html (165 lines), docs/design/mind-games-screens.html (275 lines; its own header says it is already built "keep as is"), docs/notes/repair-audit-2026-12-13.md.
- Today: the two list-game design files draw the stage that O209 removed from the platform (spec 02 §12 line 288) and the 190/150 px chat that O210 replaced; spec 02 §12:250,302 and 02b/02c still link them as "the design reference". mind-games-screens.html refers to `apps/web/node_modules/@seasonal/kit/seasons/*.svg` (path may not resolve with pnpm; not checked). repair-audit-2026-12-13.md is a night report ("Night 2026-12-14, piece 7") that CLAUDE.md says belongs in docs/archive/; its counts table is an unchecked snapshot.
- Simpler: move the two list-game files and the repair audit to docs/archive/ (the owner's pictures of the live screens come from `pnpm review:pictures`) and drop the links in spec 02/02b/02c; keep mind-games-screens.html only if the owner still wants it.
- Owner sees a difference: no.
- Size: small.

### S11-12 [layouts] [dead-code] [docs]

- Where: games/registry/web/index.ts:81 (`layout: 'board' | 'split' | 'scene'`), :88 (`resultLayout?: 'board'`); apps/web/src/round/RoundScreen.tsx:104 (`game?.layout ?? 'board'`); ResultScreen.tsx:132, ResultStage.tsx:59, RoomResult.tsx:157 (`game.layout === 'board' || game.resultLayout === 'board'`); docs/spec/04-software-architecture.md:208 (describes 'board' as a round layout).
- Today: confirms the known "three round layouts" at the declaration level: games set layout 'scene' (guess-the-number registry:136, safecracker:38, bomb-defusal:42, seasonal-target:38) or 'split' (mind-games:60). No game sets layout 'board' (grep over games/). Only Seasonal Target sets `resultLayout: 'board'` (seasonal-target/web/index.ts:44). So `game.layout === 'board'` in the three result files is always false, and the round `data-layout='board'` branch (round.css, and owner.test.tsx:164-166, not read here) is reached only when no game is loaded (`?? 'board'`). I did not read round.css, so whether the whole board branch of the CSS is dead is not verified here (needs the round-folder slice).
- Simpler: if the CSS check holds, remove 'board' from the round layout union and the `?? 'board'` default, keep `resultLayout: 'board'` renamed (e.g. `resultObject: 'board'`), and drop the 'board' paragraph of spec 04 §4.6; that leaves two round layouts (scene, split).
- Owner sees a difference: no.
- Size: medium (needs the CSS owner's check).

Also confirmed at the docs level (not findings): STOP-POINTS.md lists exactly the known file families (round.css / roundSplit.css / roundScene.css; resultOwn.css and resultOwnPhone.css; roomResult*.css; match/docked.css) as separate stop-point owners. GameWeb options: `inactivityShown` is in packages/game-sdk/src/web.ts:120, `phoneRanking` (registry/web/index.ts:85) and `darkRoom` (:108) are in the registry file, and none of the three is in the spec (grep of docs/spec: 0 hits), consistent with "one optional field per feature"; the split of the options over two files is the observation (I read only the lines, not the files).
