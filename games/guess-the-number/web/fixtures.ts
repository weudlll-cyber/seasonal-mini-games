/**
 * @file   games/guess-the-number/web/fixtures.ts
 * @module games/guess-the-number/web
 * @brief  The screens' tests' shared views: the platform's per-player props, a player view.
 *
 * Responsibility: the props the platform hands every panel (no cooldown, the list's names and
 *                 colours), an answered and a held guess, and a player view of the range 1–1,000
 *                 with two fallen numbers, two own guesses, one of another player, a hint and the
 *                 server's ranking of the two players (O208); and `bare`, the same range with nothing
 *                 else in it. Split out of ./panels.test with the input row's tests (./input.test).
 * Used by:        ./panels.test, ./input.test, ./studio.test, ./fallen.test
 * Spec:           docs/spec/09-testing-strategy.md §2
 */
// The platform's per-player props: no cooldown running, and the names and colours of the list.
export const who = { waitS: null, names: { p1: 'Anna' }, colors: { p1: 'var(--sk-color-spring)' } };
export const answered = { feedback: 'higher' as const, tier: 'cool' as const, comment: 'Mild.' };
export const held = { feedback: null, tier: null, comment: null };
// The same props with no names or colours, and a round with nothing in it yet: no guesses, no
// hint, an empty ranking; the tests of one panel start from it and add what they check.
export const bareWho = { waitS: null, names: {}, colors: {} };
export const bare = {
  range: { low: 1, high: 1_000 },
  removed: [5, 6],
  newest: [5, 6],
  guesses: [],
  log: [],
  hint: null,
  ranking: { rows: [], own: null },
};
export const view = {
  range: { low: 1, high: 1_000 },
  removed: [5, 6],
  newest: [6, 5],
  guesses: [
    { receiveSeq: 1, receivedAt: 1_000, value: 300, ...answered },
    { receiveSeq: 3, receivedAt: 5_000, value: 700, ...held },
  ],
  // Another player's guess whose answer Frost still holds (`held`, T150).
  log: [{ receiveSeq: 2, receivedAt: 2_000, playerId: 'p2', value: 40, ...held, held: true }],
  hint: { kind: 'lastDigit' as const, digit: 7 },
  // The server's ranking (O208): p2 first with a hidden best guess, the viewer p1 second with
  // their answered 300.
  ranking: {
    rows: [
      { playerId: 'p2', place: 1, tries: 1, solvedPlace: null, best: null },
      {
        playerId: 'p1',
        place: 2,
        tries: 2,
        solvedPlace: null,
        best: { receiveSeq: 1, value: 300, feedback: 'higher' as const, tier: 'cool' as const },
      },
    ],
    own: {
      playerId: 'p1',
      place: 2,
      tries: 2,
      solvedPlace: null,
      best: { receiveSeq: 1, value: 300, feedback: 'higher' as const, tier: 'cool' as const },
    },
  },
};
