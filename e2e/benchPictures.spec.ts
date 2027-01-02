/**
 * @file   e2e/benchPictures.spec.ts
 * @module e2e
 * @brief  The baseline pictures: every checked-in recording drawn by the bench, in every window, theme and font size.
 *
 * Responsibility: for each recording under apps/web/src/bench/recordings (the screens the bench can draw), at the
 *                 owner's four windows (1280x630 and 1279x663 at 1.5, a phone 390x844 at 3 and 412x915 at 2.625), in
 *                 light and dark, at a root font of 16 and of 32 px: the window's picture, written to
 *                 reports/pictures/<screen>/<window>-<theme>-<font>.png. It runs only when `SMG_PICTURES=1` (the
 *                 workflow `pictures.yml`, which keeps the folder as its artifact); in every other run the tests
 *                 are skipped. The pictures are the baseline the kit's steps A and B are compared against
 *                 (docs/HOW-TO-CHECK.md "Baseline pictures").
 * Depends on:     node:fs, node:path, @playwright/test, @seasonal/kit/testing, ./benchKit, ./testStack
 * Spec:           docs/spec/09-testing-strategy.md §4a; kit HANDBOOK "The screen bench"
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test, type Browser, type Page } from '@playwright/test';
import { setTheme } from '@seasonal/kit/testing';

import { benchFrame, context, type BenchWindow } from './benchKit.js';
import { ADMIN_URL, REPO_ROOT } from './testStack.js';

const WINDOWS: readonly BenchWindow[] = [
  { name: '1280x630@1.5', width: 1280, height: 630, scale: 1.5 },
  { name: '1279x663@1.5', width: 1279, height: 663, scale: 1.5 },
  { name: '390x844@3', width: 390, height: 844, scale: 3 },
  { name: '412x915@2.625', width: 412, height: 915, scale: 2.625 },
];
const THEMES = ['light', 'dark'] as const;
const FONTS = [16, 32] as const;

const RECORDINGS = join(REPO_ROOT, 'apps', 'web', 'src', 'bench', 'recordings');
const OUT = join(REPO_ROOT, 'reports', 'pictures');
// The frame a screen is drawn in (the bench page shows it once it has mounted): the match summary, the lobby and the
// account page have their own.
function frameOf(screen: string): string {
  if (screen.endsWith('-match-over')) return '[data-testid="match-summary"]';
  if (screen.endsWith('-lobby') || screen.endsWith('-start')) return '[data-testid="lobby"]';
  if (screen.endsWith('-boards')) return '[data-testid="leaderboard"]';
  if (screen.endsWith('-profile')) return '[data-testid="profile"]';
  if (screen.endsWith('-sign-in')) return '[data-testid="sign-in-form"]';
  if (screen.endsWith('-register')) return '[data-testid="register-form"]';
  if (screen.endsWith('-account-deleted')) return '[data-testid="account-deleted"]';
  if (screen.endsWith('-verify')) return '[data-testid="verify"]';
  return screen.endsWith('-account') ? 'main.shell-main' : '[data-testid="match"]';
}
const SCREENS = readdirSync(RECORDINGS)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''));

// The admin app's areas (apps/admin/src/bench/recordings): drawn in the admin app's page with the clock at the
// recording's own time, so what the page says of time ("2 minutes ago") is what it said when it was recorded.
const ADMIN_RECORDINGS = join(REPO_ROOT, 'apps', 'admin', 'src', 'bench', 'recordings');
const ADMIN = readdirSync(ADMIN_RECORDINGS)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''));
const adminNow = (area: string): number =>
  (
    JSON.parse(readFileSync(join(ADMIN_RECORDINGS, `${area}.json`), 'utf8')) as {
      state: { now: number };
    }
  ).state.now;

// What the page does when its owner sets a larger root font: the same event the kit's own fit listens for.
async function rootFont(page: Page, px: number): Promise<void> {
  await page.evaluate((f) => {
    document.documentElement.style.fontSize = `${String(f)}px`;
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: f } }));
  }, px);
  const size = page.viewportSize();
  if (size === null) return;
  await page.setViewportSize({ ...size, height: size.height - 1 });
  await page.setViewportSize(size);
  await page.waitForTimeout(1500);
}

test.skip(
  process.env['SMG_PICTURES'] !== '1',
  'the baseline pictures are made by the workflow pictures.yml',
);
test.describe.configure({ timeout: 300_000 });

// One screen in one window: opened by `open`, then its picture in both themes at both root fonts.
interface Screen {
  readonly name: string;
  readonly now: number;
  readonly open: (page: Page) => Promise<unknown>;
}

async function pictures(browser: Browser, w: BenchWindow, screen: Screen): Promise<void> {
  const { name, now, open } = screen;
  const ctx = await context(browser, w, now);
  try {
    const page = await ctx.newPage();
    await open(page);
    const dir = join(OUT, name);
    mkdirSync(dir, { recursive: true });
    for (const font of FONTS) {
      if (font !== 16) await rootFont(page, font);
      for (const theme of THEMES) {
        await setTheme(page, theme);
        await expect(page.locator('[data-sk-bench-error]')).toHaveCount(0);
        const picture = await page.screenshot({ animations: 'disabled' });
        writeFileSync(join(dir, `${w.name}-${theme}-${String(font)}.png`), picture);
      }
    }
  } finally {
    await ctx.close();
  }
}

for (const w of WINDOWS) {
  for (const screen of SCREENS) {
    test(`the baseline pictures of ${screen} at ${w.name}`, async ({ browser }) => {
      await pictures(browser, w, {
        name: screen,
        now: Date.now(),
        open: (page) => benchFrame(page, screen, frameOf(screen)),
      });
    });
  }
  for (const area of ADMIN) {
    test(`the baseline pictures of the admin's ${area} at ${w.name}`, async ({ browser }) => {
      await pictures(browser, w, {
        name: `admin-${area}`,
        now: adminNow(area),
        open: async (page) => {
          await page.goto(`${ADMIN_URL}/?bench=${area}`);
          await expect(page.locator('.admin-main')).toBeVisible();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1500);
        },
      });
    });
  }
}
