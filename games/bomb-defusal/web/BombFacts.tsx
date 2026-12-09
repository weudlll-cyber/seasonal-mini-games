/**
 * @file   games/bomb-defusal/web/BombFacts.tsx
 * @module games/bomb-defusal/web
 * @brief  The bomb's facts in the bunker: the wires and cuts, the penalty, the hint, the harmless.
 *
 * Responsibility: "6 wires, cut 4 in the right order", the explosion penalty ("Wrong first cut:
 *                 +5 s"), the free hint highlighted for the whole round, and in a Leaf Fall round
 *                 the harmless wires as struck chips with their names (02c §11). A spectator also
 *                 sees the bomb's wires as named chips, since no input row shows them (02c §10),
 *                 and only the shared hint. Nothing about a secret. It stands in the bunker's
 *                 object above the drawn bomb (./Bunker, 02c §11.1); in a low, narrow desktop centre
 *                 and on a phone it reads compact ("8 wires, cut 6", "Boom: +5 s", "Hint: red";
 *                 E1, O209).
 * Depends on:     react, @smg-game/bomb-defusal (types), ./text, ./WireChip
 * Used by:        ./Bunker
 * Spec:           docs/spec/02c-game-bomb-defusal.md §10, §11, §11.1
 */
import type { SpectatorView } from '@smg-game/bomb-defusal';
import type { ReactElement } from 'react';

import { hintText } from './text.js';
import { WireChip } from './WireChip.js';

export type Bomb = Pick<SpectatorView, 'wires' | 'cuts' | 'penaltyS' | 'harmless' | 'hint'>;

const penaltyText = (s: number): string =>
  s === 0 ? 'Wrong first cut: boom, no extra wait' : `Wrong first cut: +${String(s)} s`;

// The compact words of a low, narrow desktop centre and a phone (E1, O209; ./bunker.css): drawn from
// `data-short` for the eye only, the full words staying for screen readers.
const penaltyShort = (s: number): string => (s === 0 ? 'Boom: no wait' : `Boom: +${String(s)} s`);

export function BombFacts(p: { readonly bomb: Bomb; readonly showWires: boolean }): ReactElement {
  const { bomb } = p;
  return (
    <div className="bd-bomb" data-testid="bomb-block">
      <p className="bd-bomb-title">
        {bomb.wires.length} wires, cut {bomb.cuts}
        <span className="bd-full"> in the right order</span>
      </p>
      <p className="bd-bomb-note" data-testid="penalty" data-short={penaltyShort(bomb.penaltyS)}>
        <span className="bd-full">{penaltyText(bomb.penaltyS)}</span>
      </p>
      {p.showWires ? (
        <ul className="bd-chips" aria-label="Wires">
          {bomb.wires.map((w) => (
            <li key={w}>
              <WireChip wire={w} harmless={bomb.harmless.includes(w)} />
            </li>
          ))}
        </ul>
      ) : null}
      {bomb.hint === null ? null : (
        <p className="bd-hint" data-testid="hint" data-short={`Hint: ${bomb.hint}`}>
          <span className="bd-full">{hintText(bomb.hint)}</span>
        </p>
      )}
      {p.showWires || bomb.harmless.length === 0 ? null : (
        <ul className="bd-chips" aria-label="Harmless wires" data-testid="harmless">
          {bomb.harmless.map((w) => (
            <li key={w}>
              <WireChip wire={w} harmless />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
