/**
 * @file   apps/web/src/round/ResultStage.tsx
 * @module web/round
 * @brief  The result room's stage: the podium of the placed players, and the game's object beside.
 *
 * Responsibility: DECISIONS O214 N5 (amending O213 M4); step B: the podium stands on every window. Across the result room's top: the podium of
 *                 the players who placed, up to three, by place (@smg/ui Podium, their full figures
 *                 laughing, no empty steps), drawn in the game's own backdrop where it has one
 *                 (`Stage`: Guess's spotlights), and beside it, large, the game's object (its
 *                 reveal: the LED panel with the number, the open safe with the code, the bomb, the
 *                 board with the target). Nobody placed: no podium and no backdrop. Who placed is the server's
 *                 result; nothing is computed here but the order the result already gives.
 *                 Nothing here is fitted: the stage is as high as its content and the window scrolls.
 * Depends on:     react, @smg-game/registry/web (types), @smg/contracts, @smg/ui, ./PlayerMarker,
 *                 ./playerMarks, ./resultRules, ./resultStage.css
 * Used by:        ./RoomResult
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import { Podium, type PodiumPlace } from '@smg/ui';
import type { ReactElement, ReactNode } from 'react';

import { roundMarks } from './playerMarks.js';
import { TOP_PLACES } from './resultRules.js';
import { colorsOf } from './PlayerMarker.js';
import './resultStage.css';

// The players who placed, by place, at most three (equal places keep the result's order).
function podiumOf(state: RoundStateView, viewerKey: string | null): PodiumPlace[] {
  const placed = (state.results ?? []).filter(
    (r): r is typeof r & { readonly place: number } => r.place !== null,
  );
  return [...placed]
    .sort((a, b) => a.place - b.place)
    .slice(0, TOP_PLACES)
    .map((r) => ({
      key: r.playerId,
      name: state.names[r.playerId] ?? r.playerId,
      figure: state.figures?.[r.playerId],
      place: r.place,
      own: r.playerId === viewerKey,
    }));
}

export function ResultStage(p: {
  readonly state: RoundStateView;
  readonly game: GameWeb | null;
  readonly viewerKey: string | null;
  readonly reveal: ReactNode;
}): ReactElement {
  const { state, game } = p;
  const places = podiumOf(state, p.viewerKey);
  const podium = places.length === 0 ? null : <Podium places={places} />;
  const Stage = game?.Stage;
  // The game's backdrop holds the podium; without one it stands alone. No podium, no stage: an
  // empty backdrop would still take room beside the object and push it off centre.
  const left =
    podium === null || Stage === undefined ? (
      podium
    ) : (
      <Stage
        view={state.game}
        names={state.names}
        colors={colorsOf(state)}
        figures={state.figures}
        viewerKey={p.viewerKey}
        marks={roundMarks(state, game, p.viewerKey)}
        part="reveal"
        podium={podium}
      />
    );
  return (
    <div className="result-stage" data-testid="result-stage">
      {left === null ? null : <div className="result-stage-podium">{left}</div>}
      <div className="result-stage-reveal">{p.reveal}</div>
    </div>
  );
}
