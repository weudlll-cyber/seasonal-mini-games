## LEDGER

games/bomb-defusal/web/slots.test.tsx | read | no finding
games/bomb-defusal/web/swatch.css | read | no finding
games/bomb-defusal/web/text.ts | read | S15-2
games/bomb-defusal/web/tsconfig.json | read | no finding
games/bomb-defusal/web/useSequence.ts | read | no finding
games/guess-the-number/package.json | read | no finding
games/guess-the-number/src/closeness.test.ts | read | S15-1
games/guess-the-number/src/closeness.ts | read | S15-3
games/guess-the-number/src/closest.test.ts | read | S15-4
games/guess-the-number/src/commentLines.ts | read | no finding
games/guess-the-number/src/comments.test.ts | read | no finding
games/guess-the-number/src/comments.ts | read | no finding
games/guess-the-number/src/conformance.ts | read | S15-1
games/guess-the-number/src/conformanceHidden.test.ts | read | no finding
games/guess-the-number/src/devBot.test.ts | read | no finding
games/guess-the-number/src/devBot.ts | read | S15-3
games/guess-the-number/src/distance.ts | read | S15-4
games/guess-the-number/src/fakes.ts | read | S15-1
games/guess-the-number/src/feedback.properties.test.ts | read | no finding
games/guess-the-number/src/feedback.ts | read | no finding

## FINDINGS

### S15-1 [duplication]

- Where: games/guess-the-number/src/conformance.ts:31-43, games/guess-the-number/src/fakes.ts:23-35, games/guess-the-number/src/closeness.test.ts:18 (thresholds literal)
- Today: the full GtnConfig literal (range, thresholds {50,25,10,3,1}, trendPercent 33, springHintType, autumnMinRemaining 10, halvingMinRangeSize 8 ...) is written out twice, identical except rangeHigh (1_000 vs 1_000_000); a third copy of the thresholds sits in the closeness test. The real defaults live in settings.ts (derived from the catalogue). Nothing ties the copies to them, so a default change leaves them silently stale.
- Simpler: conformance.ts builds on `defaultConfig` (`{ ...defaultConfig, rangeHigh: 1_000_000 }`), or both take the config from the settings catalogue defaults (one source). Not checked whether settings.ts exposes a ready defaults object; if not, add one.
- Owner sees a difference: no
- Size: small

### S15-2 [duplication]

- Where: games/bomb-defusal/web/text.ts:84 and :100 (also :95-96 comment)
- Today: the sentence 'Leaf Fall: every harmless wire is marked.' is written twice, once in eventText (HarmlessOver) and once in banner; banner also repeats harmlessText from eventText. The comment at :95-96 ("fell back to the older wire's line before; night-5 review") describes a past state, not the code.
- Simpler: one `const HARMLESS_OVER = ...`, and banner derives from `eventText(e)?.text` (both pick the same sentences); drop the history comment.
- Owner sees a difference: no
- Size: small

### S15-3 [magic-number]

- Where: games/guess-the-number/src/closeness.ts:26 (`gap <= 2`), games/guess-the-number/src/devBot.ts:41 (`10_000`), devBot.ts:39 (`/ 10`)
- Today: "just missed" distance 2 is an unnamed literal in code while the header and spec describe it as a rule; the bot's 10 000 probe cap and one-tenth spread are unnamed too. (devBot's +-GUESS_LIMIT is correctly named and matches rules.ts:29 = 1_000_000_000, header agrees.)
- Simpler: `const JUST_MISSED_GAP = 2` (next to the tier ladder); name the bot's two constants.
- Owner sees a difference: no
- Size: small

### S15-4 [stale-comment]

- Where: games/guess-the-number/src/distance.ts:11, games/guess-the-number/src/closest.test.ts:6-9,18
- Today: distance.ts says it is used by `./closest.test`, but that test does not import it; it calls the module's `closest` (platform-derived from `distance`, module.ts:57). The test header calls `closest` "the module's" while distance.ts calls `distance` "the module's"; the file names (distance.ts vs closest.test.ts) point at two different names for one job.
- Simpler: correct the "Used by" line; name the test after what it tests or say that `closest` is derived from `distance`.
- Owner sees a difference: no
- Size: small

Notes (no finding): swatch.css, text.ts WIRE_COLORS use --art-* tokens, no literal colours in rules (the one hex appears only in a comment). The bomb-defusal slots/useSequence code is consistent with its header; the add() and cut() both check harmless on purpose (a wire can become harmless after being placed). No security findings in this slice (no secrets; sentinel numbers are test-only).
