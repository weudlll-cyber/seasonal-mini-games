/**
 * @file   e2e/review/screens.ts
 * @module e2e/review
 * @brief  The named screens of the kit's review pictures and the windows they are taken at.
 *
 * Responsibility: the fixed, hardest states agreed on 2026-12-17 (seed "look", 29 bots, the Quick Test's
 *                 quiet bots), by name: for each game its waiting area, running round, result (as a player, as
 *                 a spectator, and as the host, whose "Next round" panel has the start button), and the
 *                 closed match's summary, and the idle round of two games (32 names). A name is `<game>-<screen>`; the screens are
 *                 named as the sweep's (../sweepScreens: waiting, round, result, match over). `parseWindows` reads
 *                 `<width>x<height>[@<dpr>]`, the owner's three by default.
 * Depends on:     none
 * Used by:        ../review.spec, ../play.spec, ../play/script, ../compare.spec, ../fit.spec,
 *                 ../sweep.spec (`GAMES`, `MEMBERS`), ../../scripts/review-pictures.mjs (the names
 *                 are printed from here)
 * Spec:           docs/HOW-TO-CHECK.md §10
 */

export const GAMES = [
  'guess-the-number',
  'safecracker',
  'bomb-defusal',
  'seasonal-target',
  'mind-games',
] as const;

// The preview's members by the number its stand-in signs in with (`&as=`, ../play/stage).
export const MEMBERS = { host: 1001, player: 1002, spectator: 1004 } as const;
export type Role = keyof typeof MEMBERS;

// The moment of a match a screen shows: before the round, the round running, its result, the closed match.
// `idle` is a running round whose player has not guessed until "N s left for your next guess" shows.
export type Moment = 'waiting' | 'round' | 'idle' | 'result' | 'match-over';

export interface Screen {
  readonly name: string;
  readonly game: (typeof GAMES)[number];
  readonly moment: Moment;
  readonly role: Role;
}

const SCREENS_OF_A_GAME: readonly (readonly [string, Moment, Role])[] = [
  ['waiting', 'waiting', 'host'],
  ['round', 'round', 'player'],
  ['result', 'result', 'player'],
  ['result-spectator', 'result', 'spectator'],
  ['next-round', 'result', 'host'],
  ['match-over', 'match-over', 'player'],
];

// The games whose round view carries the inactivity line at the input row that has been seen to scroll (BACKLOG).
const IDLE_GAMES: readonly (typeof GAMES)[number][] = ['seasonal-target', 'safecracker'];

const SCREENS: readonly Screen[] = GAMES.flatMap((game) =>
  [
    ...SCREENS_OF_A_GAME,
    ...(IDLE_GAMES.includes(game) ? [['round-idle', 'idle', 'player'] as const] : []),
  ].map(([suffix, moment, role]) => ({
    name: `${game}-${suffix}`,
    game,
    moment,
    role,
  })),
);

export interface Win {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

export function parseWindows(text: string): readonly Win[] {
  return text.split(',').map((part) => {
    const found = /^(\d+)x(\d+)(?:@(\d+(?:\.\d+)?))?$/.exec(part.trim());
    if (found === null) throw new Error(`a window is <width>x<height>[@<dpr>], not "${part}"`);
    return {
      label: part.trim(),
      width: Number(found[1]),
      height: Number(found[2]),
      dpr: found[3] === undefined ? 1 : Number(found[3]),
    };
  });
}

// The screens named in a comma list, `all` for every one; a name that is not here stops the run.
export function pick(names: string): readonly Screen[] {
  if (names.trim() === 'all') return SCREENS;
  return names.split(',').map((name) => {
    const screen = SCREENS.find((s) => s.name === name.trim());
    if (screen === undefined)
      throw new Error(
        `no review screen "${name}"; names: ${SCREENS.map((s) => s.name).join(', ')}`,
      );
    return screen;
  });
}
