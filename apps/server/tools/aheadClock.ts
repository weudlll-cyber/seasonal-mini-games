/**
 * @file   apps/server/tools/aheadClock.ts
 * @module server/tools
 * @brief  Test only: the play limits' clock of an automated run.
 *
 * Responsibility: `aheadClock` gives a clock that is a minute later at every read, so no run
 *                 waits for a host's or a team change's interval (T406). It goes to the limits
 *                 through the `limitsNow` argument of the server, so production carries none.
 * Depends on:     nothing
 * Used by:        ./testServer, ../test/harness
 * Spec:           docs/spec/09-testing-strategy.md §1.1
 */
export function aheadClock(): () => number {
  let t = Date.now();
  return () => (t += 60_000);
}
