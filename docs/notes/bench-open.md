# Screen bench: what is not yet byte-equal (state of 2027-01-01)

One list, written by the night chain of 2026-12-31/2027-01-01. Each line says what was tried and what is left.

## Mind Games' pause (`pause`, and with it `result-own`)

- **Proof:** `e2e/benchScreensMind.spec.ts` (marked `test.fixme`; it runs green the day the difference below is gone).
- **What the bench gets right now:** the words, the numbers, the figures, the standings, the pre-picks and (after this
  night's fix) the pause's countdown with its bar ("Round 2 in 0:27"). The countdown was missing because the page's
  countdowns wait for the measured server clock (`useClockOffset`); the recording now holds that measure and the mount
  sets it (`seedClockOffset`, `apps/web/src/live/socket.ts`).
- **What still differs (1280x630@1.5, 412x915@2.625):** the same recording, the same window, the same clock. The live
  page draws the result in the larger type (heading about 1.5 times as high; the pre-picks box on the right scrolls and
  shows only its first row), the bench draws it in the smaller type (everything fits, no scroll). The frame's box is the
  same in both.
- **What it is not:** the reading (taken when two readings half a second apart agree), the clock (fixed in both), the
  server's clock measure, the fit's own pending mark (`data-sk-fit-pending` is waited out in both pages), the chat
  (none in both), the figures (same seed).
- **What it may be:** the live page shows the round's board first (a viewer sees the round 5 s late) and the result
  afterwards, the bench mounts the result at once: the kit's fit may reach another scale from another history with the
  same content. Not proven: to prove it, mount the bench page on the board and switch it to the result, or take the live
  picture of a page that was opened on the result. If it holds, it is a kit finding (fit: the same content, the same
  window, two scales); until then it is ours to find.
- **`result-own` without a pause:** not reachable in a played match. A series' last round also has its pause until the
  match closes (a one-round match read `pause` as well), so the mount is the same function as `pause`'s.

## Recordings from a played match

- Checked in (from run 53080736971, website mode): Guess The Number's `waiting`, `result-room` and `match-over`, Mind Games' `pause`. Every recording is drawn by `e2e/bench.spec.ts` and checked by `recordings.test.ts`.
- Not recorded by the demo script: `result` (no game uses the generic result), `result-own` (not reachable, above), `lobby`, `start`, `account` (the script does not visit them), and the admin pages (another app: no probe, no mount).
- Why the first played match on this branch failed (53078026066): the kit's recorder refuses token-shaped values, and the match page's reading held the round's id and seed; `scrubbed` now stands in for them (`redaction.ts`).
