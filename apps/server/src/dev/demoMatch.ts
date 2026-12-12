/**
 * @file   apps/server/src/dev/demoMatch.ts
 * @module server/dev
 * @brief  Development only: the demo match of a game, with the hard cases forced (kit K171).
 *
 * Responsibility: the Quick Test settings that make a match worth looking at through to its end:
 *                 29 bots beside the host (30 players), names up to the longest allowed (24
 *                 characters), the hardest sizes of each game so a round lasts, a round that ends by
 *                 itself after 2 minutes, bots that guess well inside the 60 s inactivity limit (so
 *                 a player who does not guess is the one timed out), a fixed seed, and the waiting
 *                 area first. The host never has to guess, so its own row is last and the lists pin
 *                 it. Mind Games plays a series of three rounds, which goes on by itself.
 * Depends on:     nothing
 * Used by:        ./quickTest (the bots' names), ../http/routes/quickTest (the settings)
 * Spec:           docs/spec/09-testing-strategy.md §7; kit HANDBOOK "A played match proves it"
 */

// Made-up names, the longest 24 characters as a player's may be; `bot-` marks a bot's key.
export const DEMO_NAMES: readonly string[] = [
  'Bartholomew-Winterby',
  'Clementine-Summerton',
  'Ferdinand-Harvestley',
  'Maximiliane-Springer',
  'Seraphina-Frostwhite',
  'Theodosius-Leafwood',
  'Wilhelmina-Brightday',
  'Anastasia-Snowfield',
  'Balthazar-Meadows',
  'Cassiopeia-Thorne',
  'Evangeline-Marsh',
  'Florentine-Ashby',
  'Gwendolyn-Pinecroft',
  'Hieronymus-Vale',
  'Isadora-Rainford',
  'Jeremiah-Stonefield',
  'Lavender-Hollowell',
  'Montgomery-Reed',
  'Ottoline-Fairweather',
  'Peregrine-Larkspur',
  'Quintessa-Dewhurst',
  'Rosalind-Amberly',
  'Sylvester-Oakhurst',
  'Tallulah-Crestwood',
  'Ulysses-Moorland',
  'Valentina-Cloudsley',
  'Willoughby-Fern',
  'Yolanda-Skylark',
  'Zacharias-Elmwood',
].map((name) => `bot-${name}`);

// What differs between the guess games: the bots' wait after a guess, and the game's hardest size.
const PER_GAME: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  'guess-the-number': { botDelayS: 8, rangeHigh: 1_000_000 },
  safecracker: { botDelayS: 20, settings: { 'code.length': 6 } },
  'bomb-defusal': { botDelayS: 30, settings: { 'bomb.wires': 8, 'bomb.cuts': 6 } },
  'seasonal-target': { botDelayS: 30, settings: { 'target.size': 30 } },
};

// A round that ends by itself, and the platform's own inactivity limit, said so it shows.
const ROUND = {
  'round.maxDurationMin': 2,
  'round.inactivityLimitS': 60,
  'round.inactivityWarnS': 30,
};
const MIND = { 'mind.rounds': 3, 'mind.pauseS': 15 };

// The Quick Test body of a game's demo match; the request's own fields go over it.
export function demoBody(gameId: string): Record<string, unknown> {
  const mind = gameId === 'mind-games';
  const own = PER_GAME[gameId] ?? {};
  return {
    ...own,
    bots: DEMO_NAMES.length,
    lobby: true,
    seedText: 'demo',
    countdownS: 8,
    settings: mind ? MIND : { ...ROUND, ...(own['settings'] as object | undefined) },
  };
}
