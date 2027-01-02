/**
 * @file   apps/web/src/bench/recordings.test.ts
 * @module web/bench
 * @brief  The checked-in recordings of the round screen (from a played match) are still what the page offers and reads.
 *
 * Responsibility: fails when a type of the server's view changes and the recordings no longer fit it: the keys of
 *                 each recording's props, state, standings and own part are compared with the keys the types list
 *                 (a `Record<keyof …, true>` below does not compile when a type gains or loses a key, so this file
 *                 has to be edited with it, and the recordings re-recorded by a played match); every recording
 *                 passes the kit's own secret check (`parseRecording`); every file of recordings/ is read here.
 * Depends on:     vitest, @seasonal/kit/testing, node:fs, ./benchProbe, ./redaction
 * Spec:           kit HANDBOOK "The screen bench"; docs/HOW-TO-CHECK.md "The screen bench"
 */
// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseRecording } from '@seasonal/kit/testing';
import type { MatchStandingView } from '@smg/contracts';
import { describe, expect, it } from 'vitest';

import type { BenchRoundProps } from './benchProbe.js';
import type { BenchState } from './redaction.js';

const GAMES = [
  'bomb-defusal',
  'guess-the-number',
  'mind-games',
  'safecracker',
  'seasonal-target',
] as const;

const PROPS_KEYS: Record<keyof BenchRoundProps, true> = {
  gameId: true,
  viewerKey: true,
  state: true,
  feed: true,
  teamPoints: true,
  standings: true,
  own: true,
  roundNo: true,
};

type Required_<T> = { [K in keyof T]-?: object extends Pick<T, K> ? never : K }[keyof T];

// Every key a state may hold, and the ones it always holds (a recording has the second and no others).
const STATE_REQUIRED: Record<Required_<BenchState>, true> = {
  roundId: true,
  status: true,
  season: true,
  teamsOn: true,
  specialOn: true,
  halving: true,
  frostDelayMs: true,
  commitment: true,
  opensAt: true,
  endsAt: true,
  endedAt: true,
  cooldownMs: true,
  inactivityLimitMs: true,
  inactivityWarnMs: true,
  endReason: true,
  abortReason: true,
  winner: true,
  margin: true,
  roster: true,
  seq: true,
  role: true,
  game: true,
  names: true,
  ownInactivity: true,
  frames: true,
  mode: true,
};
const STATE_OPTIONAL: Partial<Record<keyof BenchState, true>> = {
  results: true,
  closest: true,
  teams: true,
  seed: true,
  steps: true,
  figures: true,
  you: true,
  plan: true,
};

// Keys a standing may carry (the ones a recording has are a subset: optional ones may be absent).
const STANDING_KEYS: Record<keyof MatchStandingView, true> = {
  rank: true,
  playerKey: true,
  name: true,
  steps: true,
  figure: true,
  points: true,
  wins: true,
};

const dir = fileURLToPath(new URL('./recordings/', import.meta.url));
interface Recording {
  version: number;
  screen: string;
  props: BenchRoundProps;
}
const read = (game: string): Recording =>
  JSON.parse(readFileSync(`${dir}${game}.json`, 'utf8')) as Recording;

describe('the checked-in recordings of the round screen', () => {
  it('are the five games and the match page screens, and no other file lies in the folder', () => {
    const files = [
      ...GAMES.map((game) => `${game}.json`),
      ...MATCH_SCREENS.map(([file]) => `${file}.json`),
      ...PAGE_SCREENS.map(([file]) => `${file}.json`),
    ];
    expect(readdirSync(dir).sort()).toEqual(files.sort());
  });

  it.each(GAMES)('%s: passes the kit’s secret check', (game) => {
    expect(() => parseRecording(read(game), game)).not.toThrow();
  });

  it.each(GAMES)('%s: has the keys of the types the page offers', (game) => {
    const { version, screen, props } = read(game);
    expect([version, screen]).toEqual([1, 'round']);
    expect(Object.keys(props).sort()).toEqual(Object.keys(PROPS_KEYS).sort());
    const keys = Object.keys(props.state);
    for (const key of Object.keys(STATE_REQUIRED)) expect(keys).toContain(key);
    for (const key of keys) expect({ ...STATE_REQUIRED, ...STATE_OPTIONAL }).toHaveProperty(key);
    for (const row of props.standings) {
      for (const key of Object.keys(row)) expect(Object.keys(STANDING_KEYS)).toContain(key);
    }
  });
});

// The match page's screens a played match recorded (BenchMatchProps, ./benchScreens; the session's key is written
// reversed, ./redaction).
const MATCH_SCREENS = [
  ['guess-the-number-waiting', 'waiting'],
  ['guess-the-number-result-room', 'result-room'],
  ['guess-the-number-match-over', 'match-over'],
  ['mind-games-pause', 'pause'],
] as const;
const MATCH_KEYS = ['feed', 'games', 'match', 'noisses', 'own', 'phase', 'state'];

// The pages around the match, read on the demo script's page tour (BenchLobbyProps, BenchAccountProps, ./benchScreens).
const PAGE_SCREENS = [
  ['guess-the-number-lobby', 'lobby', ['dev', 'games', 'host', 'matches', 'noisses']],
  ['guess-the-number-start', 'start', ['dev', 'games', 'host', 'matches', 'noisses']],
  ['guess-the-number-account', 'account', ['noisses']],
  // Written by hand from the page's answers (./benchBoards): no played match shows the boards.
  ['guess-the-number-boards', 'boards', ['calls', 'games', 'noisses', 'periodId']],
  ['guess-the-number-profile', 'profile', ['calls', 'games', 'noisses', 'player']],
  // Read on the demo script's page tour too (e2e/play/screens): the proof's seed and commitment are the recorder's stand-ins.
  ['guess-the-number-verify', 'verify', ['calls', 'noisses', 'roundId']],
] as const;

// The keys the recorder's `standIn` fills with a same-shape value (e2e/play/screens); the check knows them as no secret.
const STAND_INS = [
  {
    key: 'seed',
    reason: 'the recorder’s stand-in for the round seed; the bench inserts a genuine pair',
  },
  {
    key: 'commitment',
    reason: 'the recorder’s stand-in for the round commitment; the bench inserts a genuine pair',
  },
] as const;

describe('the checked-in recordings of the match page', () => {
  it.each(MATCH_SCREENS)('%s: passes the kit’s secret check', (file) => {
    expect(() => parseRecording(read(file), file)).not.toThrow();
  });

  it.each(MATCH_SCREENS)(
    '%s: is the screen %s with the keys of the props the page offers',
    (file, screen) => {
      const recording = read(file);
      expect([recording.version, recording.screen]).toEqual([1, screen]);
      const keys = Object.keys(recording.props).filter((key) => key !== 'clockOffset');
      expect(keys.sort()).toEqual(MATCH_KEYS);
    },
  );
});

describe('the checked-in recordings of the pages around the match', () => {
  it.each(PAGE_SCREENS)('%s: passes the kit’s secret check', (file) => {
    expect(() => parseRecording(read(file), file, STAND_INS)).not.toThrow();
  });

  it.each(PAGE_SCREENS)('%s: is the screen %s with the keys of its props', (file, screen, keys) => {
    const recording = read(file);
    expect([recording.version, recording.screen]).toEqual([1, screen]);
    expect(Object.keys(recording.props).sort()).toEqual([...keys]);
  });
});
