/**
 * @file   apps/server/test/waitKit.ts
 * @module server/test
 * @brief  The two waits the integration suites share: a sleep and a poll until a value is right.
 *
 * Responsibility: `sleep` (never a negative time) and `pollUntil`: read a value, and read it
 *                 again every `pollMs` until `ok` holds or `ms` have passed (then it throws with
 *                 the last value). A suite names its own poll interval where the server's rate
 *                 limit asks for one (a session may make 120 API requests a minute, 05 §5).
 * Depends on:     (nothing)
 * Used by:        the integration suites that wait on a match, a round or a server state
 * Spec:           docs/spec/09-testing-strategy.md §2
 */
export const sleep = (ms: number): Promise<unknown> =>
  new Promise((done) => setTimeout(done, Math.max(0, ms)));

export async function pollUntil<T>(
  read: () => Promise<T>,
  ok: (value: T) => boolean,
  { ms, pollMs }: { readonly ms: number; readonly pollMs: number },
): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (ok(value)) return value;
    if (Date.now() > end) throw new Error(`timed out: ${JSON.stringify(value)}`);
    await sleep(pollMs);
  }
}
