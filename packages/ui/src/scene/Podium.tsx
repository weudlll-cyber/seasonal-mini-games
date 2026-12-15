/**
 * @file   packages/ui/src/scene/Podium.tsx
 * @module ui/scene
 * @brief  The result's podium: the placed players' full figures, laughing, on their steps.
 *
 * Responsibility: DECISIONS O213 M4. Up to three places, only the players who placed: one placed
 *                 player is one figure on one step, never an empty step. The first stands in the
 *                 middle on the highest step, the second at its left, the third at its right; each
 *                 is the player's figure (./Figure, the kit's, laughing and jumping once, not under
 *                 reduced motion), the viewer's crowned, the name under it and the place on the
 *                 step. Equal places share the number. Which players placed is the caller's; nothing
 *                 is computed here. The figures are decoration for a screen reader; the list says
 *                 each place and name in words.
 * Depends on:     react, ./Figure, ./NameWords, ./podium.css
 * Used by:        apps/web/src/round/ResultStage
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { ReactElement } from 'react';

import { Figure } from './Figure.js';
import { NameWords } from './NameWords.js';

import './podium.css';

export interface PodiumPlace {
  readonly key: string;
  readonly name: string;
  // The player's figure code (the server's); undefined draws the key's random figure.
  readonly figure: string | undefined;
  readonly place: number;
  readonly own: boolean;
}

// The order on the podium: second, first, third (only those given).
const STAND = [1, 0, 2] as const;

export function Podium({ places }: { readonly places: readonly PodiumPlace[] }): ReactElement {
  const top = places.slice(0, 3);
  const shown = STAND.map((i) => top[i]).filter((p): p is PodiumPlace => p !== undefined);
  return (
    <ol className="smg-podium" aria-label="Podium" data-testid="podium">
      {shown.map((p) => (
        <li
          key={p.key}
          className="smg-podium-place"
          data-step={String(top.indexOf(p) + 1)}
          data-own={p.own ? 'true' : 'false'}
          value={p.place}
        >
          <span className="smg-podium-figure">
            <Figure code={p.figure} seed={p.key} color={null} own={p.own} cheer />
          </span>
          <span className="smg-podium-name smg-name-fit" title={p.name}>
            <NameWords name={p.name} />
          </span>
          <span className="smg-podium-step">
            <span className="smg-podium-no">{p.place}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
