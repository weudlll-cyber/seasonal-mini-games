/**
 * @file   apps/web/src/live/oneAtATime.test.ts
 * @module web/live
 * @brief  A load told to run while it runs: one run after it, shared by every such call.
 *
 * Spec:           docs/spec/06-data-model-api-realtime.md §4.5
 */
import { describe, expect, it } from 'vitest';

import { oneAtATime } from './oneAtATime.js';

// A load whose answers the test gives, one per started run.
function slow() {
  const answers: ((n: number) => void)[] = [];
  const load = oneAtATime(
    () =>
      new Promise<number>((resolve) => {
        answers.push(resolve);
      }),
  );
  return { load, answers };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('oneAtATime', () => {
  it('runs once at a time, and once more for all calls made meanwhile', async () => {
    const { load, answers } = slow();
    const first = load();
    const second = load();
    const third = load();
    expect(answers).toHaveLength(1);
    answers[0]?.(1);
    await expect(first).resolves.toBe(1);
    await settled();
    expect(answers).toHaveLength(2);
    answers[1]?.(2);
    await expect(second).resolves.toBe(2);
    await expect(third).resolves.toBe(2);
    expect(answers).toHaveLength(2);
  });

  it('runs again at once after it went quiet', async () => {
    const { load, answers } = slow();
    const first = load();
    answers[0]?.(1);
    await first;
    await settled();
    void load();
    expect(answers).toHaveLength(2);
  });
});
