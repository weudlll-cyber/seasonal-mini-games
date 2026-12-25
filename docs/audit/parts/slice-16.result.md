## LEDGER

`games/guess-the-number/src/golden.recorded.txt | read | S16-1, S16-2` (read structurally in chunks and by key census, not every one of the 14,621 lines by eye; the file is 12 near-identical run records of about 1,218 lines each, 268 KB)

## FINDINGS

### S16-1 [oversized recording, indent-1 pretty JSON]

- Where: games/guess-the-number/src/golden.test.ts:97 (`JSON.stringify(all, null, 1)`), golden.recorded.txt (14,621 lines)
- Today: 3 seeds x 2 modes x 2 visibilities = 12 runs, each 15 guesses, 2 falls, 3 halvings and 3 views, pretty-printed one scalar per line. The same comment object appears twice per guess (FeedbackGiven and GuessFed). 'full' versus 'own' runs differ mostly in audience/feedback flags.
- Simpler: stringify compactly with one event per line, and/or reduce to fewer combinations (for example 4 runs plus the draws of the other seeds). Roughly 1,500 lines, same coverage of codes, events and views.
- Owner sees a difference: no
- Size: small

### S16-2 [comment drift / provenance]

- Where: games/guess-the-number/src/golden.test.ts:3-13 (header), describe title
- Today: the header says it was "recorded on master before the game moved onto the guess engine (T118)", so it freezes behaviour that may have changed since; regeneration is only via vitest `-u` (toMatchFileSnapshot), with no stated command and no warning not to update blindly. It is reproducible: seeds are fixed text hashed with sha256, rng and clock are injected. The claim "every rejection code" comes from a hand-picked guess list, not from the code list, so it is not checked.
- Simpler: add one sentence on how to regenerate, and derive rejection coverage from the code list or drop the claim.
- Owner sees a difference: no
- Size: small

### Security / privacy

No finding. The file holds only the fixed Quick Test seeds (acorn, meadow, frost), derived numbers 1-1000, comments, player ids p1-p3. Grep for @, password, token, http: 0 hits.
