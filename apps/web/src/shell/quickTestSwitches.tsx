/**
 * @file   apps/web/src/shell/quickTestSwitches.tsx
 * @module web/shell
 * @brief  The Quick Test form's switches that are not settings.
 *
 * Responsibility: fast specials, the start from the lobby (O24) and the team match (O34), each with
 *                 its one-line help, by name, so ./QuickTest places them between the settings.
 *                 Built where ./QuickTest is (development and the local preview's build).
 * Depends on:     react, ./quickTestSettings (types), ../components/fields, ../match/formHelp
 * Used by:        ./QuickTest
 * Spec:           docs/spec/09-testing-strategy.md §1
 */
import { SwitchField } from '../components/fields.js';
import { FORM_HELP } from '../match/formHelp.js';
import type { Extra } from './quickTestSettings.js';

export function switchFields(p: {
  readonly extra: Extra;
  readonly set: (e: Partial<Extra>) => void;
}) {
  const { extra, set } = p;
  return {
    fast: (
      <SwitchField
        label="Fast specials"
        help={FORM_HELP.fast}
        checked={extra.fast}
        onChange={(fast) => {
          set({ fast });
        }}
      />
    ),
    lobby: (
      <SwitchField
        label="Start from the lobby"
        help={FORM_HELP.lobby}
        checked={extra.lobby}
        testId="quick-lobby"
        onChange={(lobby) => {
          set({ lobby });
        }}
      />
    ),
    teamMatch: (
      <SwitchField
        label="Team match"
        help={FORM_HELP.teamMatch}
        checked={extra.teamMatch}
        testId="quick-team-match"
        onChange={(teamMatch) => {
          set({ teamMatch });
        }}
      />
    ),
  };
}
