READ: lines 1-14622 in 13 chunks

## FINDINGS

### S16b-1

- Where: games/guess-the-number/src/golden.recorded.txt:2360-4867 (acorn individual full 2360-3613, acorn individual own 3614-4867), 7256-9765 (meadow individual full 7256-8510, meadow individual own 8511-9765), 12130-14621 (frost individual full 12130-13375, frost individual own 13376-14621)
- Today: the 12 records are seed (acorn, meadow, frost) x mode (shared, individual) x visibility (full, own). In individual mode the "full" and the "own" record carry the same data line for line: same secrets, hints, 15 feedback events, fall and halving events, player and spectator views (log entries with value/feedback/tier/comment all null even under "full"), result block. Only the "visibility" value differs. So 3 of the 12 records, about 3,750 lines (about 25 percent of the file), prove nothing the other three do not.
- Simpler: either record visibility only for shared mode (9 records instead of 12), or keep one individual record per seed and let the test assert that visibility has no effect in individual mode (compare in code, not in the file).
- Owner sees a difference: no (test fixture only; the check for "visibility has no effect in individual mode" must stay in some form).
- Size: small

### S16b-2

- Where: games/guess-the-number/src/golden.recorded.txt:1-14622 (whole file, e.g. 1,264 lines per record)
- Today: one record is about 1,250 lines because it is pretty-printed JSON with one scalar per line (arrays of ints such as "numbers" and "removed" one number per line, every guess as 4-line objects, the spectator "log" with 15 all-null entries of 8 lines each in every "own" and individual record, the player "log" with 10 null entries). The same 15-guess script (500, 250, 750, 120, ...) and the same payload shapes repeat in all 12 records; only the seed-dependent numbers and comment picks change. The file is 14.6 thousand lines against the 300-line rule for source files, and a diff after a legitimate change touches thousands of lines.
- Simpler: write the recording compact (one event per line, or JSON Lines, one record per line) or as a hash/digest per record plus a few readable key lines; or drop the all-null log entries by having the recorder omit them (the shape is covered by the contract schema). Would cut the file by about 70 percent without losing the replay check.
- Owner sees a difference: no
- Size: small

### S16b-3

- Where: games/guess-the-number/src/golden.recorded.txt:5162-5164 (tier "cold", "Warming up nicely."), 5330-5332 (tier "cold", "Getting warmer!"), 5456-5458 (tier "burning", "The right direction, finally."), 2626-2628 (tier "burning", "Closer than last time."); the same picks repeat in the matching "own" records (6404-6406, 6536-6538, 6635-6637)
- Today: the comment text is drawn from the pool "closer"/"farther" (movement versus the earlier guess) while the "tier" (distance) is stored next to it, so a guess can have tier "cold" and the text "Warming up nicely." or "Getting warmer!" or tier "cold" with "Getting warmer!", and tier "burning" with "The right direction, finally." That is how the golden file pins current behaviour, but it makes the recording look wrong or hand edited (comment and tier contradict), and the field "pool" repeats the tier for 13 of 25 entries, so "pool" next to "tier" is two names for one thing most of the time.
- Simpler: if the pool/tier split is intended, document it once in the test that reads the file (not visible in the data); if not intended, the recording shows the defect (comment can contradict the distance word) and the game module should pick the text from the tier only. Either way, state it, because a reader of this file cannot tell the two cases apart.
- Owner sees a difference: possibly (players could see "Warming up nicely." under a cold tier badge); needs a spec 08 check, not a finding about the file itself.
- Size: small

### S16b-4

- Where: games/guess-the-number/src/golden.recorded.txt:1-14622 (records start at 2, 1265, 2361, 3615, 4869, 6165, 7257, 8512, 9767, 11041, 12131, 13377)
- Today: the file is named ".recorded.txt" but is JSON (a top-level array of 12 objects, valid structure, 2-space then 1-space indent) with the header-less layout; a name and extension that hide that it is data and not text. It carries no secret, token, personal data, host name, e-mail address or real account: only seeds ("acorn", "meadow", "frost"), players "p1".."p3", numbers and the game's comment texts. No hand edits found: all 12 records have the same structure, event order (secrets, hint, 15 guesses with empty "signals" between, 2 falls, 3 halvings, player, spectator, result) and consistent counters (receiveSeq 1-15, receivedAt 1000-15000, guesses counter 1-5 per player). The only structure differences between records are the expected ones: "feedback": true and value/feedback/comment on room GuessFed in shared/full only; "range": null on room RangeHalved and "hint": null for the spectator in individual mode.
- Simpler: rename to golden.recorded.json (or .jsonl) so tools and editors treat it as JSON; keep a one-line comment in the test that names how to regenerate it.
- Owner sees a difference: no
- Size: small
