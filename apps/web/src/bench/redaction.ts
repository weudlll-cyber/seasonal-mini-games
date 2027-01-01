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
 * Depends on:     @smg/contracts, @smg/ui (`scrubbed`, `unscrubbed`, re-exported: the key and value stand-ins)
 * Used by:        ./benchProbe, ./BenchPage
 * Spec:           kit HANDBOOK "The screen bench"
 */
import type { RoundStateView } from '@smg/contracts';

export { scrubbed, unscrubbed } from '@smg/ui';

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
