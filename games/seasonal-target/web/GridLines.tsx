/**
 * @file   games/seasonal-target/web/GridLines.tsx
 * @module games/seasonal-target/web
 * @brief  The grid's lines: a halved area and Spring's hint on the room's plaque; the phone's line.
 *
 * Responsibility: `GridLines`, the grid's companions on the target room's plaque (./Room, O208):
 *                 the current target area once a halving has shrunk it ("Target area: columns
 *                 6–15, rows 1–20", 02d §8.4) or the caller's size line, and Spring Herald's two
 *                 quarters as a highlighted "Free hint: …" line (02d §8.1, O35, O61); the whole
 *                 grid's size is not repeated, the grid shows it. `InfoLine`, the phone's info line
 *                 of the registry's contract (T141): the halved area, else the hint in a few words,
 *                 else the heat legend (the scene layout shows none; the room's plaque says it).
 *                 Moved out of ./PlayerPanel, which now draws the room that uses these.
 * Depends on:     react, @smg/game-sdk (props), @smg-game/seasonal-target (types), ./HeatLegend,
 *                 ./words
 * Used by:        ./Room, ./index
 * Spec:           docs/spec/02d-game-seasonal-target.md §8, §11, §11.1
 */
import type { Area, MapSize, PlayerView, QuarterPair } from '@smg-game/seasonal-target';
import type { SpectatorPanelProps } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { HeatLegend } from './HeatLegend.js';
import { areaLine, freeHint, shortHint } from './words.js';

const whole = (a: Area, map: MapSize): boolean =>
  a.left === 1 && a.top === 1 && a.right === map.width && a.bottom === map.height;

export function GridLines(p: {
  readonly map: MapSize;
  readonly area: Area | null;
  readonly sizeLine: string | null;
  readonly hint: QuarterPair | null;
}): ReactElement {
  const areaText = p.area !== null && !whole(p.area, p.map) ? areaLine(p.area) : p.sizeLine;
  return (
    <>
      {areaText === null ? null : (
        <p className="st-area" data-testid="area-line">
          {areaText}
        </p>
      )}
      {p.hint === null ? null : (
        <section className="st-hint-note" aria-label="Free hint">
          <p className="st-hint" data-testid="hint">
            {freeHint(p.hint)}
          </p>
        </section>
      )}
    </>
  );
}

// The phone's info line (T141): the target area once a halving shrank it, else Spring's
// quarters ("Hint: NW or SE", in the season colour), else the heat legend of the round's mode, its words
// and swatches spaced (T151); a spectator's view in individual mode has no area of its own.
export function InfoLine(props: SpectatorPanelProps): ReactElement {
  const v = props.view as Pick<PlayerView, 'map' | 'hint' | 'feedbackMode'> & {
    readonly area: Area | null;
  };
  const shrunk = v.area !== null && !whole(v.area, v.map) ? areaLine(v.area) : null;
  if (shrunk === null && v.hint !== null) {
    return (
      <span className="st-line" data-testid="st-line">
        <span className="sk-chip smg-hint">{shortHint(v.hint)}</span>
      </span>
    );
  }
  return (
    <span className="st-line" data-testid="st-line">
      {shrunk === null ? <HeatLegend mode={v.feedbackMode} /> : <strong>{shrunk}</strong>}
    </span>
  );
}
