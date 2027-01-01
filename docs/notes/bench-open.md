# Screen bench: what is not yet byte-equal (state of 2027-01-01)

One list, written by the night chain of 2026-12-31/2027-01-01. Each line says what was tried and what is left.

## Mind Games' pause (`pause`, and with it `result-own`)

- **Proof:** `e2e/benchScreensMind.spec.ts`: green byte-equal at 412x915@2.625 (since 2027-01-01); `test.fixme` at 1280x630@1.5 until the kit finding below is gone.
- **What the bench gets right now:** the words, the numbers, the figures, the standings, the pre-picks and (after this
  night's fix) the pause's countdown with its bar ("Round 2 in 0:27"). The countdown was missing because the page's
  countdowns wait for the measured server clock (`useClockOffset`); the recording now holds that measure and the mount
  sets it (`seedClockOffset`, `apps/web/src/live/socket.ts`).
- **What still differs (1280x630@1.5 only):** the same recording, the same window, the same clock. The live
  page draws the result in the larger type (heading about 1.5 times as high; the pre-picks box on the right scrolls and
  shows only its first row), the bench draws it in the smaller type (everything fits, no scroll). The frame's box is the
  same in both.
- **Fixed 2027-01-01, ours (`benchMounts.tsx` `matchScreen`):** the countdown and its bar differed by seconds on every run
  because the recording's `now` is the server's time and the harness's clock stands at it, while the mount also seeded the
  measured offset: the offset was added twice. The mount seeds 0 now (a page whose clock is the server's). At 412x915
  the proof is byte-equal; the checked-in `mind-games-pause` picture changes with it (its countdown), so the baseline is
  taken again.
- **What it is not:** the reading (taken when two readings half a second apart agree), the clock (fixed in both), the
  server's clock measure, the fit's own pending mark (`data-sk-fit-pending` is waited out in both pages), the chat
  (none in both), the figures (same seed).
- **Measured 2027-01-01 (1280x630@1.5, `SMG_BENCH_KEEP=1`, `reports/bench/pause-1280x630@1.5-facts.json`, written by
  `e2e/benchKit.ts` `fitFacts` when the pictures differ):** root font size 16 px in both; `data-sk-fit` `fit` in both;
  `data-sk-fit-scale` of the fitted root (`section.round-result--own`) **1.5 live and 0.79 on the bench**. The fitted
  root's box (1224x529), every ancestor's box and class (down to `html`) and the root's DOM are the same; the DOM
  differs only in the countdown text and bar width, the scale-derived `style` values and the attributes the kit's scroll
  box adds at overflow (`tabindex`, `data-sk-scroll-stop`). So the bench's mount applies what the live page applies.
  A live page opened afresh on the result (a reload) again gives 1.5, so the live page's history is not it. The same
  bench mount after a window nudge (height -40 px, then back) settles at 1.17: **one DOM, one window, three scales**
  (0.79, 1.17, 1.5), and at 1.17 the bench picture leaves much of the standings and next-round boxes empty, so it is
  not the largest scale that fits.
- **Kit finding (for the kit planner; nothing of ours to fix):** `dist/fitSettle.js:98-123` (`search`) takes the largest
  fitting scale as if fitting were monotone in the scale, while `dist/fitSettle.js:129` (`modeOf`) reads the lists by
  their least rows up to 1 and by every row above it, so whether a scale fits jumps at 1; the aim and halving
  (`dist/fitSettle.js:65-93`, `advance` and `aimInside`) end at whichever fit they meet first, which depends on the
  order of readings (start `settled.get(root) ?? 1`, line 187). Screen: Mind Games' pause, window 1280x630@1.5, our
  branch `fix/day-2027-01-01`; the two pictures are `reports/bench/pause-1280x630@1.5-live.png` and `-bench.png`
  (git-ignored, on the PC of the session). The test stays at `test.fixme`.
- **`result-own` without a pause:** not reachable in a played match. A series' last round also has its pause until the
  match closes (a one-round match read `pause` as well), so the mount is the same function as `pause`'s.

## Recordings from a played match

- Checked in (from run 53080736971, website mode): Guess The Number's `waiting`, `result-room` and `match-over`, Mind Games' `pause`. Every recording is drawn by `e2e/bench.spec.ts` and checked by `recordings.test.ts`.
- Not recorded by the demo script: `result` (no game uses the generic result), `result-own` (not reachable, above), `lobby`, `start`, `account` (the script does not visit them), and the admin pages (another app: no probe, no mount).
- Why the first played match on this branch failed (53078026066): the kit's recorder refuses token-shaped values, and the match page's reading held the round's id and seed; `scrubbed` now stands in for them (`redaction.ts`).
