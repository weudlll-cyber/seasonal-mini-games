/**
 * @file   packages/contracts/src/http/teams.ts
 * @module contracts/http
 * @brief  The four season names and the team name, which is a season name.
 *
 * Responsibility: the one place the season/team name is declared, so the match, board and
 *                 integration shapes use it without importing each other.
 * Depends on:     (nothing)
 * Used by:        ../index, ./play, ./boards, ./integration
 * Spec:           docs/spec/06-data-model-api-realtime.md §3.1
 */
export type SeasonName = 'spring' | 'summer' | 'autumn' | 'winter';
export type TeamName = SeasonName;
