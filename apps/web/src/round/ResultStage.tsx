/**
 * @file   apps/web/src/round/ResultStage.tsx
 * @module web/round
 * @brief  The result's reveal in the game's room: the podium of the placed players, and the reveal.
 *
 * Responsibility: DECISIONS O213 M4. The result's first part stands in the game's room (its
 *                 `room`, @smg/ui `.smg-room`), as "Before the round" does: the podium of the
 *                 players who placed, up to three, by place (@smg/ui Podium, their full figures
 *                 laughing), drawn in the game's own backdrop where it has one (`Stage`: spotlights,
 *                 the open safe door, the bomb's timer or its smoke), and beside it the game's
 *                 reveal on the room's solid panel. Nobody placed: no podium (the game's Stage may
 *                 still draw its scene). Who placed is the server's result; nothing is computed
 *                 here but the order the result already gives.
 * Depends on:     react, @smg-game/registry/web (types), @smg/contracts, @smg/ui, ./RoundSide,
 *                 ./playerMarks, ./resultStage.css
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import { Podium, type PodiumPlace } from '@smg/ui';
import type { ReactElement, ReactNode } from 'react';

import { roundMarks } from './playerMarks.js';
import { colorsOf } from './RoundSide.js';
import './resultStage.css';

// The players who placed, by place, at most three (equal places keep the result's order).
export function podiumOf(state: RoundStateView, viewerKey: string | null): PodiumPlace[] {
  const placed = (state.results ?? []).filter(
    (r): r is typeof r & { readonly place: number } => r.place !== null,
  );
  return [...placed]
    .sort((a, b) => a.place - b.place)
    .slice(0, 3)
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
  return (
    <div className={`smg-room ${game?.room ?? ''} result-stage`} data-testid="result-stage">
      <div className="result-stage-podium">
        {Stage === undefined ? (
          podium
        ) : (
          <Stage
            view={state.game}
            names={state.names}
            colors={colorsOf(state)}
            figures={state.figures}
            viewerKey={p.viewerKey}
            marks={roundMarks(state, game ?? null, p.viewerKey)}
            part="reveal"
            podium={podium}
          />
        )}
      </div>
      <div className="smg-room-panel result-stage-reveal">{p.reveal}</div>
    </div>
  );
}
