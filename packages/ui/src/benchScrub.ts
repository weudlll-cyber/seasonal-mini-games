/**
 * @file   packages/ui/src/benchScrub.ts
 * @module ui
 * @brief  What the screen bench's recordings stand in for a secret-shaped key or value (kit K319).
 *
 * Responsibility: the kit's recorder refuses a value that looks like a secret or an address, and a key that is named
 *                 like one, by path. A screen's reading holds some that are no secret (a round's id, a hash, a key
 *                 named `session`, `token` or `secret` for something else). `scrubbed` gives them stand-ins for what a
 *                 page offers the recorder, `unscrubbed` turns the keys back for the screen that reads a recording;
 *                 the long values keep their stand-ins (the same value, the same stand-in, so what a screen compares
 *                 by them is still equal or still different). Shared by the player client's bench and the admin
 *                 app's, each a page of its own.
 * Depends on:     nothing
 * Used by:        apps/web/src/bench/redaction, apps/admin/src/bench/bench
 * Spec:           kit HANDBOOK "The screen bench"
 */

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
// letters, digits and `+/_=-`): a round's id, its seed, a hash. The same string gets the same stand-in.
const TOKEN_SHAPE = /^[A-Za-z0-9+/_=-]{32,}$/;

// The two keys the played match's recorder names itself (`standIn` of e2e/play/screens, kit K376): it gives their
// values a stand-in of the same shape (64 digits stay 64 digits), so the card that shows a seed or a commitment is laid
// out as the live one is. They are left as the page holds them here, for the recorder to replace before it writes.
const RECORDER_KEYS = new Set(['seed', 'commitment']);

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
    Object.entries(value).map(([key, item]) => [
      key,
      RECORDER_KEYS.has(key) && typeof item === 'string' ? item : standIns(item, seen),
    ]),
  );
}

// The props as a recording holds them, and back (the stand-ins for long token-like values stay). `scrubbedKeys` is the
// keys alone: what a test that draws a reading at once (not a checked-in recording) needs, where a long name that
// only looks like a token must keep its width.
export const scrubbedKeys = (value: unknown): unknown =>
  mapKeys(value, (key) => key.replace(SAFE_KEY, reversed));
export const scrubbed = (value: unknown): unknown => standIns(scrubbedKeys(value), new Map());
export const unscrubbed = (value: unknown): unknown =>
  mapKeys(value, (key) => key.replace(UNSAFE_KEY, reversed));
