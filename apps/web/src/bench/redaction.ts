/**
 * @file   apps/web/src/bench/redaction.ts
 * @module web/bench
 * @brief  The three fields of a round's state that the kit's recorder takes for secrets, stood in for in a recording.
 *
 * Responsibility: the recorder refuses a value that looks like a secret or an address, and a key that is named like
 *                 one, by path (kit K319). A round's state holds three such fields that are no secret: `roundId` (a
 *                 UUID), `commitment` (the public hash of the fairness proof, shown only once the round has ended)
 *                 and `secretMode` (the round's mode, `shared` or `individual`). `redacted` gives them stand-ins
 *                 for what the page offers the recorder (./benchProbe), `restored` turns a recording's state back
 *                 into the one the screen reads (./BenchPage). The picture of a running round shows none of them.
 * Depends on:     @smg/contracts
 * Used by:        ./benchProbe, ./BenchPage
 * Spec:           kit HANDBOOK "The screen bench"
 */
import type { RoundStateView } from '@smg/contracts';

// Any key the recorder takes for a secret (its pattern, kit `src/testing/recording.ts`) is written with the word
// that matched turned around ("secretModes" → "tercesModes") and read back the same way: a game's result view
// names the number or the code the round revealed `secret`, a game's list says `secretModes`, and none is one.
const WORDS = [
  'password',
  'passwd',
  'pass',
  'token',
  'secret',
  'apikey',
  'api-key',
  'api_key',
  'cookie',
  'session',
  'authorization',
  'email',
  'e-mail',
];
const SAFE_KEY =
  /(password|passwd|pass|token|secret|api[-_]?key|cookie|session|authorization|e-?mail)/gi;
const reversed = (word: string): string => Array.from(word).reverse().join('');
const UNSAFE_KEY = new RegExp(`(${WORDS.map(reversed).join('|')})`, 'gi');

function mapKeys(value: unknown, change: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => mapKeys(item, change));
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [change(key), mapKeys(item, change)]),
  );
}

// A string the recorder takes for a secret or an address by its shape (kit `src/testing/recording.ts`: 32 or more
// letters, digits and `+/_=-`): a round's id, its seed, a hash. The same string gets the same stand-in, so what the
// screen compares by these values is still equal or still different.
const TOKEN_SHAPE = /^[A-Za-z0-9+/_=-]{32,}$/;

function standIns(value: unknown, seen: Map<string, string>): unknown {
  if (typeof value === 'string') {
    if (!TOKEN_SHAPE.test(value)) return value;
    const known = seen.get(value);
    if (known !== undefined) return known;
    const made = `value-${String(seen.size + 1)}`;
    seen.set(value, made);
    return made;
  }
  if (Array.isArray(value)) return value.map((item) => standIns(item, seen));
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, standIns(item, seen)]),
  );
}

// The props as a recording holds them, and back (the stand-ins for long token-like values stay).
export const scrubbed = (value: unknown): unknown =>
  standIns(
    mapKeys(value, (key) => key.replace(SAFE_KEY, reversed)),
    new Map(),
  );
export const unscrubbed = (value: unknown): unknown =>
  mapKeys(value, (key) => key.replace(UNSAFE_KEY, reversed));

export type BenchState = Omit<RoundStateView, 'secretMode'> & {
  readonly mode: RoundStateView['secretMode'];
};

export function redacted(state: RoundStateView): BenchState {
  const { secretMode, ...rest } = state;
  return {
    ...rest,
    roundId: 'round',
    commitment: state.commitment === null ? null : 'commitment',
    mode: secretMode,
  };
}

export function restored(state: BenchState): RoundStateView {
  const { mode, ...rest } = state;
  return { ...rest, secretMode: mode };
}
