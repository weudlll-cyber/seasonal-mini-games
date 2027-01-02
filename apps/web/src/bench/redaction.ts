/**
 * @file   apps/web/src/bench/redaction.ts
 * @module web/bench
 * @brief  The three fields of a round's state that the kit's recorder takes for secrets, stood in for in a recording.
 *
 * Responsibility: the recorder refuses a value that looks like a secret or an address, and a key that is named like
 *                 one, by path (kit K319). A round's state holds two such fields that are no secret: `roundId` (a
 *                 UUID) and `secretMode` (the round's mode, `shared` or `individual`). `redacted` gives them stand-ins
 *                 for what the page offers the recorder (./benchProbe), `restored` turns a recording's state back
 *                 into the one the screen reads (./BenchPage). The picture of a running round shows neither. The
 *                 round's `commitment` (the public hash of the fairness proof, shown once the round has ended) and
 *                 its `seed` stay as the page holds them: the played match's recorder names both (`standIn`,
 *                 e2e/play/screens, kit K376) and writes a stand-in of the same shape, so the proof card is laid out
 *                 as the live one is.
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
    mode: secretMode,
  };
}

export function restored(state: BenchState): RoundStateView {
  const { mode, ...rest } = state;
  return { ...rest, secretMode: mode };
}
