/**
 * @file   packages/ui/src/Bust.tsx
 * @module ui
 * @brief  A player's bust before their name in a list: the kit's player figure, bust view.
 *
 * Responsibility: DECISIONS O212 K2. The kit's player figure (K153) as a square bust as tall as
 *                 a line of the picture's lists (`1.2em`, so it follows the list's own type and
 *                 the scaled picture's, and a row is no taller with it), from the player's figure
 *                 code as the server sends it; a code that does not parse, or none, draws the
 *                 random figure of `seed` (the player's key). Decorative:
 *                 the name stands beside it. The standings, the rankings, the Players panel and
 *                 the result lists draw it before the name, on a phone too.
 * Depends on:     react, @seasonal/kit/react (Figure), ./bust.css
 * Used by:        ./scene/SceneRanking, apps/web (round/PlayerName), games/mind-games/web/Standings
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1; docs/spec/02e-game-mind-games.md §11
 */
import { Figure } from '@seasonal/kit/react';
import type { ReactElement } from 'react';

import './bust.css';

export function Bust(p: {
  readonly code: string | undefined;
  readonly seed: string;
}): ReactElement {
  return (
    <Figure
      className="smg-bust"
      {...(p.code === undefined ? {} : { code: p.code })}
      fallbackSeed={p.seed}
      name=""
      view="bust"
      size="1.2em"
      decorative
    />
  );
}
