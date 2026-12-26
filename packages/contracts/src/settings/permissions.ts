/**
 * @file   packages/contracts/src/settings/permissions.ts
 * @module contracts/settings
 * @brief  Who edits a platform settings definition, written once per permission.
 *
 * Responsibility: one spreadable pair `{ editPermission, hostChooses: false }` for each of the three
 *                 permissions that edit the platform's documents, so a definition names its owner by
 *                 one spread and a document file never spells the permission string. A definition the
 *                 host may lower writes `hostChooses: true` after the spread.
 * Depends on:     none
 * Used by:        ./platform, ./chat, ./security
 * Spec:           docs/spec/08-admin-settings.md §1
 */
export const BY_GAME_ADMIN = { editPermission: 'settings.game.edit', hostChooses: false } as const;
export const BY_SECURITY_ADMIN = {
  editPermission: 'settings.security.edit',
  hostChooses: false,
} as const;
export const BY_SEASON_ADMIN = { editPermission: 'season.manage', hostChooses: false } as const;
