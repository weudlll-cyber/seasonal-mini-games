/**
 * @file   packages/application/src/settings/documentIssue.ts
 * @module application/settings
 * @brief  The cross-key check of a settings document: the platform's rule, then the game's.
 *
 * Responsibility: one place for the three steps a round start and an admin save both take over
 *                 a document's values: the platform's inactivity rule (`inactivityIssue`, O71),
 *                 then the game's own rule, whose answer is a sentence for the form as a whole
 *                 or a sentence under the setting it names (T335). The first problem comes back
 *                 as one shape, `key` null for the form as a whole.
 * Depends on:     @smg/game-sdk (inactivityIssue, types)
 * Used by:        ./settingsService, ../round/roundSettings, ../index (DocumentRule)
 * Spec:           docs/spec/08-admin-settings.md §3
 */
import { inactivityIssue, type SettingIssue, type SettingValue } from '@smg/game-sdk';

// A game's own cross-key rule over a document's resulting values (its module's `problem`):
// the sentence, with the setting it names if any.
export type DocumentRule = (values: Record<string, SettingValue>) => string | SettingIssue | null;

export interface DocumentIssue {
  readonly message: string;
  // The setting the sentence belongs under, or null for the form as a whole.
  readonly key: string | null;
}

export function documentIssue(
  values: Record<string, SettingValue>,
  rule: DocumentRule | undefined,
): DocumentIssue | null {
  const platform = inactivityIssue(values);
  if (platform !== null) return platform;
  const own = rule?.(values) ?? null;
  return typeof own === 'string' ? { message: own, key: null } : own;
}
