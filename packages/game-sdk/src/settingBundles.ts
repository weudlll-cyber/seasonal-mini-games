/**
 * @file   packages/game-sdk/src/settingBundles.ts
 * @module game-sdk
 * @brief  The who-edits and status fields every game's setting definitions share.
 *
 * Responsibility: `GAME_ADMIN`, the permission that edits a game's settings; `host` (the host
 *                 picks per round) and `admin` (a game admin sets it for every round), both
 *                 frozen into a round at creation (08 §2); `owner(decision)` and `proposal`, a
 *                 setting's status (08 §3). Written once, spread into each definition.
 * Depends on:     -
 * Used by:        ./index, ./roundSettings, ./specialSettings, ./phasedSettings,
 *                 packages/guess-engine, games/* (their settings)
 * Spec:           docs/spec/08-admin-settings.md §2, §3
 */
export const GAME_ADMIN = 'settings.game.edit';

export const host = { editPermission: GAME_ADMIN, hostChooses: true, running: 'frozen' } as const;
export const admin = { editPermission: GAME_ADMIN, hostChooses: false, running: 'frozen' } as const;

// An owner decision's number; `spec` is the settings catalogue's section (08 §3 by default).
export const owner = (decision: string, spec = '08 §3') =>
  ({ status: 'owner', decision, spec }) as const;

export const proposal = { status: 'proposal', spec: '08 §3' } as const;
