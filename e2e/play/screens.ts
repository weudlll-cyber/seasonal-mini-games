/**
 * @file   e2e/play/screens.ts
 * @module e2e/play
 * @brief  The screens a played match records for the screen bench (kit K319).
 *
 * Responsibility: `SCREENS` is the kit's `ScreenRecorder` for the played match (`playMatch`'s option
 *                 `screens`): each screen is read from the page through `window.__game`
 *                 (apps/web/src/bench/benchProbe), which holds the screen that is shown now and says
 *                 nothing for the others, and the names the page shows, which the recorder
 *                 replaces by "Player N" before it writes anything. The recordings go into the match's
 *                 folder beside its pictures, `recordings/<screen>@<window>-<hash>.json`; a recording worth
 *                 keeping is copied to apps/web/src/bench/recordings/ (docs/HOW-TO-CHECK.md "The screen bench").
 *                 The lobby (`start` for the host), and the account page are read on a short page tour: a second page
 *                 of each role's own window visits them once (`tourOf`), since the recorder reads only the page the
 *                 viewer is on, which is the match's.
 * Depends on:     @seasonal/kit/testing
 * Used by:        ../play.spec, ../bench.spec
 * Spec:           kit HANDBOOK "The screen bench"
 */
import type { BrowserContext, Page } from '@playwright/test';
import type { RecordedScreen, ScreenRecorder } from '@seasonal/kit/testing';

import { gameUrl } from './stage.js';

// What the page offers the recorder (apps/web/src/bench/benchProbe.ts, development and preview builds).
declare global {
  interface Window {
    __game?: { read: (screen: string) => unknown; names: () => string[] };
  }
}

// The screens a played match shows that the bench draws (apps/web/src/bench/benchMounts, ./benchProbe): the round's view
// and, of the match page, its waiting page, the result in its three layouts, the pause between two rounds and the summary.
const SCREEN_NAMES = [
  'round',
  'waiting',
  'pause',
  'result-room',
  'result-own',
  'result',
  'match-over',
] as const;

const reader =
  (name: string) =>
  async (page: Page): Promise<RecordedScreen | undefined> =>
    (await page.evaluate((screen) => window.__game?.read(screen), name)) as
      RecordedScreen | undefined;

// The pages around the match (`lobby` or, for the host, `start`; `account`): a short tour of a second page in the
// role's own window, once for each role and window, the first time a screen of the tour is asked for. The recorder
// reads the page the viewer is on; the match page is where the viewer is, so the tour goes elsewhere.
const TOUR: readonly { readonly route: string; readonly names: readonly string[] }[] = [
  { route: '', names: ['lobby', 'start'] },
  { route: 'account', names: ['account'] },
];

interface Toured {
  readonly screens: Map<string, RecordedScreen>;
  readonly names: Set<string>;
}

const tours = new WeakMap<BrowserContext, Promise<Toured>>();

// A reading is taken once two readings half a second apart are the same: the lobby's list loads first.
async function settled(page: Page, names: readonly string[]): Promise<[string, RecordedScreen][]> {
  const read = async (): Promise<string> =>
    JSON.stringify(
      await page.evaluate((all) => all.map((n) => [n, window.__game?.read(n) ?? null]), [...names]),
    );
  let last = await read();
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(500);
    const next = await read();
    if (next === last && next.includes('"props"')) break;
    last = next;
  }
  return (JSON.parse(last) as [string, RecordedScreen | null][]).filter(
    (entry): entry is [string, RecordedScreen] => entry[1] !== null,
  );
}

async function tour(context: BrowserContext): Promise<Toured> {
  const found: Toured = { screens: new Map(), names: new Set() };
  const page = await context.newPage();
  try {
    for (const { route, names } of TOUR) {
      // A page that does not come is left out, not waited for: the tour must never hold the match up.
      const came = await page
        .goto(gameUrl(route), { waitUntil: 'domcontentloaded', timeout: 15_000 })
        .then(
          () => true,
          () => false,
        );
      if (!came) continue;
      for (const [name, screen] of await settled(page, names)) found.screens.set(name, screen);
      // The names these pages show go to the recorder too, which writes them as "Player N".
      for (const shown of await page.evaluate(() => window.__game?.names() ?? [])) {
        found.names.add(shown);
      }
    }
  } finally {
    await page.close();
  }
  return found;
}

// The role's tour, made the first time anything asks for it: the recorder asks for the names first, so the names of
// the pages around the match are known before it reads them.
function tourOf(context: BrowserContext): Promise<Toured> {
  const done = tours.get(context) ?? tour(context);
  tours.set(context, done);
  return done;
}

const toured =
  (name: string) =>
  async (page: Page): Promise<RecordedScreen | undefined> =>
    (await tourOf(page.context())).screens.get(name);

// The verification page of the round the match page has just shown the result of: its address is the link of the fairness
// proof (`Verify this round`), which stands on the page once the seed is revealed. Opened on a page of the viewer's own,
// read once, and kept for the viewer's window; before the result there is no link and nothing is kept.
const verifications = new WeakMap<BrowserContext, Map<string, Toured>>();

async function verification(match: Page): Promise<Toured | null> {
  const href = await match.evaluate(
    () =>
      document.querySelector('[data-testid="proof"] a[href*="verify"]')?.getAttribute('href') ??
      null,
  );
  if (href === null) return null;
  const kept = verifications.get(match.context()) ?? new Map<string, Toured>();
  verifications.set(match.context(), kept);
  const known = kept.get(href);
  if (known !== undefined) return known;
  const page = await match.context().newPage();
  try {
    const came = await page
      .goto(new URL(href, match.url()).href, { waitUntil: 'domcontentloaded', timeout: 15_000 })
      .then(
        () => true,
        () => false,
      );
    if (!came) return null;
    const found: Toured = { screens: new Map(await settled(page, ['verify'])), names: new Set() };
    for (const shown of await page.evaluate(() => window.__game?.names() ?? []))
      found.names.add(shown);
    kept.set(href, found);
    return found;
  } finally {
    await page.close();
  }
}

const verified = async (page: Page): Promise<RecordedScreen | undefined> =>
  (await verification(page))?.screens.get('verify');

// The match page's names and those of the pages around it (and of the verification page, once the round has a result).
async function namesOf(page: Page): Promise<string[]> {
  const own = await page.evaluate(() => window.__game?.names() ?? []);
  const checked = (await verification(page))?.names ?? [];
  return [...new Set([...own, ...(await tourOf(page.context())).names, ...checked])];
}

export const SCREENS: ScreenRecorder = {
  screens: {
    ...Object.fromEntries(SCREEN_NAMES.map((name) => [name, reader(name)])),
    ...Object.fromEntries(TOUR.flatMap((t) => t.names).map((name) => [name, toured(name)])),
    verify: verified,
  },
  names: namesOf,
  // A seed and a commitment are real where the proof shows them: the recorder writes a stand-in of the same shape (64
  // digits stay 64 digits) in place of each, so the result's proof card and the verification page are laid out as
  // live (kit K376; apps/web/src/bench/redaction leaves both for it).
  standIn: [
    {
      key: 'seed',
      reason: 'the round seed, shown on the fairness proof and the verification page',
    },
    { key: 'commitment', reason: 'the published hash of the round seed, shown beside it' },
  ],
};
