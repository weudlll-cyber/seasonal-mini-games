/**
 * @file   packages/contracts/src/settings/permissions.ts
 * @module contracts/settings
 * @brief  The three permissions that edit the platform's settings documents.
 *
 * Responsibility: name each `editPermission` of the platform documents once, so a document file
 *                 never spells the string itself.
 * Depends on:     none
 * Used by:        ./platform, ./chat, ./security
 * Spec:           docs/spec/08-admin-settings.md §1
 */
export const GAME_ADMIN = 'settings.game.edit';
export const SECURITY_ADMIN = 'settings.security.edit';
export const SEASON_ADMIN = 'season.manage';
