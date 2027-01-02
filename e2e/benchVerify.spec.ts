/**
 * @file   e2e/benchVerify.spec.ts
 * @module e2e
 * @brief  The screen bench draws the verification page as the live page does, pixel for pixel (kit K308, K319).
 *
 * Responsibility: at the owner's two windows (1280 x 630 at 1.5, a phone 412 x 915 at 2.625): the bench draws the
 *                 checked-in recording of the verification page (`#/bench/guess-the-number-verify`), and the page's own
 *                 reading of that screen (`window.__game.read`, what the played match's recorder writes) gives the two
 *                 answers the page got (the proof, with a genuine seed and commitment, and the result's names). The live
 *                 page (`#/rounds/round/verify`) gets those two answers for its two calls, and the picture of its frame
 *                 and the picture of the bench's frame are the same bytes. The recorded seed and commitment are
 *                 stand-ins (the recorder's `standIn`), so the live page is given the bench's pair, not a round's.
 * Depends on:     @playwright/test, ./play, ./benchKit
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { expect, test, type Browser } from '@playwright/test';

import {
  benchFrame,
  context,
  keepBoth,
  reading,
  settle,
  WINDOWS,
  type BenchWindow,
} from './benchKit.js';
import { devSignIn } from './play.js';

const RECORDING = 'guess-the-number-verify';
const FRAME = '[data-testid="verify"]';
// One moment for both pages, so nothing on either reads a different clock.
const NOW = 1_798_891_261_085;

interface Answer {
  readonly path: string;
  readonly body: unknown;
}

interface Bench {
  readonly answers: readonly Answer[];
  readonly box: unknown;
  readonly picture: Buffer;
}

// The reading is the recorder's: a key that names a secret is written reversed (`secrets` as `tercess`), so the live
// page is given it the right way round again (the bench's own `unscrubbed`, packages/ui, for the keys).
function unreversed(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(unreversed);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key
        .replaceAll('terces', 'secret')
        .replaceAll('nekoT', 'Token')
        .replaceAll('drowssaP', 'Password'),
      unreversed(inner),
    ]),
  );
}

// The bench's page for the recording: what the page was given and its frame.
async function benchPage(browser: Browser, w: BenchWindow): Promise<Bench> {
  const ctx = await context(browser, w, NOW);
  try {
    const page = await ctx.newPage();
    const frame = await benchFrame(page, RECORDING, FRAME);
    const taken = (await reading(page, 'verify')) as {
      readonly props: { readonly calls: Answer[]; readonly noisses: unknown };
    };
    // The viewer is the recording's too (the shell's header above the frame is part of where the frame stands).
    return {
      answers: [...taken.props.calls, { path: 'session', body: taken.props.noisses }],
      box: await frame.boundingBox(),
      picture: await frame.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

// The live page of a round's proof, given the bench's answers for its two calls.
async function livePage(
  browser: Browser,
  w: BenchWindow,
  answers: readonly Answer[],
): Promise<{ readonly box: unknown; readonly picture: Buffer }> {
  const ctx = await context(browser, w, NOW);
  try {
    await devSignIn(ctx, 'player-1');
    const page = await ctx.newPage();
    for (const answer of answers) {
      await page.route(`**/api/v1/${answer.path}`, (route) =>
        route.fulfill({ json: unreversed(answer.body) }),
      );
    }
    await page.goto('./#/rounds/round/verify');
    const frame = page.locator(FRAME);
    await expect(frame).toBeVisible();
    await expect(page.locator('[data-testid="seed-check"]')).toHaveAttribute('data-ok', 'true');
    await settle(page);
    return {
      box: await frame.boundingBox(),
      picture: await frame.screenshot({ animations: 'disabled' }),
    };
  } finally {
    await ctx.close();
  }
}

for (const w of WINDOWS) {
  test(`the bench draws the verification page at ${w.name} as the live page does`, async ({
    browser,
  }) => {
    const bench = await benchPage(browser, w);
    expect(bench.answers, 'the two answers and the viewer').toHaveLength(3);
    const live = await livePage(browser, w, bench.answers);
    if (!bench.picture.equals(live.picture) || process.env['SMG_BENCH_KEEP'] === '1') {
      keepBoth(RECORDING, w, live.picture, bench.picture);
    }
    expect(bench.box, "the bench's frame is the live frame's box").toEqual(live.box);
    expect(bench.picture.equals(live.picture), 'the bench picture is the live picture').toBe(true);
  });
}
