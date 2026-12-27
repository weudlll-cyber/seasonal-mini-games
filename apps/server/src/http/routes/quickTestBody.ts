/**
 * @file   apps/server/src/http/routes/quickTestBody.ts
 * @module server/http
 * @brief  The body of POST /api/v1/dev/quicktest.
 *
 * Responsibility: the zod schema of a Quick Test request and its type, apart from the route so
 *                 the bots' runner (../../dev/quickTest) reads the type without importing the
 *                 route that imports it.
 * Depends on:     zod, @smg/game-sdk (SEASONS), ./heatwaveBody, ./inactivityBody
 * Used by:        ./quickTest, ../../dev/quickTest, ../../dev/demoMatch.test, ./roundBody.test
 * Spec:           docs/spec/11-roadmap.md (phase 1 Quick Test); docs/spec/09-testing-strategy.md §1
 */
import { SEASONS } from '@smg/game-sdk';
import { z } from 'zod';

import { heatwaveSettings } from './heatwaveBody.js';
import { inactivitySettings, warnBelowLimit } from './inactivityBody.js';

export const quickTestBody = z
  .object({
    gameId: z.string().min(1).max(40).default('guess-the-number'),
    mode: z.enum(['shared', 'individual']).default('shared'),
    bots: z.number().int().min(1).max(50).default(3),
    cooldownS: z.number().int().min(3).max(60).default(3),
    visibility: z.enum(['own', 'numbers', 'full']).default('full'),
    // A short search for a quick look; negative bounds and a hidden range too (O18, O19).
    rangeLow: z.number().int().min(-1_000_000).max(1_000_000).default(1),
    rangeHigh: z.number().int().min(-1_000_000).max(1_000_000).default(1_000),
    rangeVisible: z.boolean().default(true),
    // Closeness comments on every guess (O21), on as for every round.
    comments: z.boolean().default(true),
    // The fast test profile (09 §4): specials every few seconds. On by default here.
    fast: z.boolean().default(true),
    halving: z.boolean().default(false),
    // Through the waiting area, the host starting the round (O24). Off here, so scripted
    // callers keep the direct start; the Quick Test form sends it on by default.
    lobby: z.boolean().default(false),
    // The demo match (../../dev/demoMatch): its settings stand under the request's own fields.
    demo: z.boolean().default(false),
    // A team match (O34), as matches are by default.
    teamMatch: z.boolean().default(true),
    // Short for scripted callers; the Quick Test form sends the round setting's default, so
    // the intro screen shows as long as in a normal round (O36).
    countdownS: z.number().int().min(3).max(30).default(3),
    // Bots wait this much longer after each guess (T154): a busy round with no early winner.
    botDelayS: z.number().int().min(0).max(120).default(0),
    seedText: z.string().trim().min(1).max(64).optional(),
    season: z.enum(SEASONS).optional(),
    // The chosen game's own round settings (O41); each is checked against the game's
    // definitions when the round is created, an unknown key refused (T121).
    // Heatwave's two in range as in the round form (O63, ./heatwaveBody, T208), and the
    // inactivity limit with its warning (O75, ./inactivityBody).
    settings: z
      .object({ ...heatwaveSettings, ...inactivitySettings })
      .catchall(z.union([z.string().max(60), z.number(), z.boolean()]))
      .refine((s) => Object.keys(s).length <= 40 && Object.keys(s).every((k) => k.length <= 60))
      .superRefine(warnBelowLimit)
      .default({}),
  })
  .strict()
  // At least 10 numbers, as for every round (08 §3).
  .refine((b) => b.rangeHigh >= b.rangeLow + 9);

export type QuickTestBody = z.infer<typeof quickTestBody>;
