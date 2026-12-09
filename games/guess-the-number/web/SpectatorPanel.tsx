/**
 * @file   games/guess-the-number/web/SpectatorPanel.tsx
 * @module games/guess-the-number/web
 * @brief  What a spectator sees of a round: the studio scene, as a player does.
 *
 * Responsibility: the studio (./Studio, O208) from the spectator's view: the range block's facts
 *                 (or "Any whole number" while the range is hidden), the shared hint in shared
 *                 mode (O35), a Leaf Fall round's fallen numbers (T115), the LED panel with the
 *                 round's newest guess and its player, "Just in" and the ranking, all at the
 *                 round's visibility as the server sent them (02 §6.2, §11). Nothing about a
 *                 secret, and nothing narrowed from the answers (O17). A spectator has no Frost
 *                 clock of their own: a held answer says "answer arriving…" without seconds.
 * Depends on:     react, @smg/game-sdk (props), @smg-game/guess-the-number (types),
 *                 ./FallenNumbers (leafFallOn), ./Studio
 * Used by:        ./index
 * Spec:           docs/spec/02-game-guess-the-number.md §6.2, §11, §12.1
 */
import type { SpectatorView } from '@smg-game/guess-the-number';
import type { SpectatorPanelProps } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { leafFallOn } from './FallenNumbers.js';
import { Studio } from './Studio.js';

const NO_CLOCK = (): number => 0;

export function SpectatorPanel(props: SpectatorPanelProps): ReactElement {
  return (
    <Studio
      view={props.view as SpectatorView}
      player={false}
      names={props.names}
      viewerKey={props.viewerKey ?? null}
      standings={props.standings}
      figures={props.figures}
      leafFall={leafFallOn(props)}
      frostMs={null}
      now={NO_CLOCK}
    />
  );
}
