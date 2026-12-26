/**
 * @file   apps/server/src/match/playerKey.ts
 * @module server/match
 * @brief  What a player key is: an account id, or a bot's key (its name, with the `bot-` prefix).
 *
 * Responsibility: the one test for "this key is a bot", and the keys of a list that are accounts,
 *                 so every query that looks accounts up by key leaves the bots out the same way.
 * Depends on:     (nothing)
 * Used by:        ./matches, ./playerFigures, ./playerSteps, ./publicIds, ./rosterRules
 * Spec:           docs/spec/06-data-model-api-realtime.md §2
 */
const BOT_PREFIX = 'bot-';

export const isBotKey = (key: string): boolean => key.startsWith(BOT_PREFIX);

export const accountKeys = (keys: readonly string[]): string[] => keys.filter((k) => !isBotKey(k));
