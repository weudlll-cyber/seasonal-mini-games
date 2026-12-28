/**
 * @file   apps/web/src/live/oneAtATime.ts
 * @module web/live
 * @brief  A load that never runs twice at once: calls made while it runs share one run after it.
 *
 * Responsibility: a page told of changes faster than the server answers must not stack requests:
 *                 they fill the browser's few connections, and every other load (the match's, which
 *                 brings the new standings) waits behind them. So one run at a time, and at most
 *                 one more after it, which starts after the last call and therefore sees what that
 *                 call was about.
 * Depends on:     nothing
 * Used by:        ./useRound, ./useMatch
 * Spec:           docs/spec/06-data-model-api-realtime.md §4.5
 */
export function oneAtATime<T>(load: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;
  let after: Promise<T> | null = null;
  const start = (): Promise<T> => {
    const run = load().finally(() => {
      if (running === run) running = null;
    });
    running = run;
    return run;
  };
  return () => {
    if (running === null) return start();
    after ??= running
      .catch(() => undefined)
      .then(() => {
        after = null;
        return start();
      });
    return after;
  };
}
