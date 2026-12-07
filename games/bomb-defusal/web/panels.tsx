/**
 * @file   games/bomb-defusal/web/panels.tsx
 * @module games/bomb-defusal/web
 * @brief  The round's scene for players and spectators, the bunker; the phone's info line.
 *
 * Responsibility: `PlayerPanel` and `SpectatorPanel` are the round's scene, the bunker (./Bunker,
 *                 02c §11.1, O208): the bomb's facts, the drawn bomb with the viewer's own correct
 *                 cuts, the ranking; the platform draws it in the stage and keeps the whole list
 *                 with the events in its Log panel, the input row (./WireInput) as the bar under
 *                 it. A spectator also sees the bomb's wires as named chips, since no input row
 *                 shows them (02c §10), and only the shared hint. Nothing about a secret. The
 *                 phone's info line names the bomb's facts in one line (`InfoLine`, T141; the
 *                 registry's contract, which the scene layout does not show). The drawn timer's
 *                 clock comes from the props' round end and server time where they carry one.
 * Depends on:     react, @smg/game-sdk (props), @smg-game/bomb-defusal (types), ./bombClock
 *                 (type), ./BombFacts (Bomb), ./Bunker, ./text
 * Used by:        ./index
 * Spec:           docs/spec/02c-game-bomb-defusal.md §10, §11, §11.1
 */
import type { PlayerView, SpectatorView } from '@smg-game/bomb-defusal';
import type { PlayerPanelProps, SpectatorPanelProps } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import type { RoundClock } from './bombClock.js';
import type { Bomb } from './BombFacts.js';
import { Bunker } from './Bunker.js';
import { shortHint } from './text.js';

// The round's end on the server's clock for the drawn timer (02c §11.1): read where the panel's
// props carry `endsAt` beside `now`. Today's @smg/game-sdk props have no round end for a guess
// round, so the timer reads "--:--" until the platform passes one.
interface Clocked {
  readonly endsAt?: number | null;
  readonly now?: () => number;
}
function clockOf(props: object): RoundClock | null {
  const p = props as Clocked;
  return typeof p.endsAt === 'number' && p.now !== undefined
    ? { endsAt: p.endsAt, now: p.now }
    : null;
}

export function PlayerPanel(props: PlayerPanelProps): ReactElement {
  return (
    <Bunker
      view={props.view as PlayerView}
      player
      names={props.names}
      viewerKey={props.viewerKey ?? null}
      standings={props.standings}
      clock={clockOf(props)}
    />
  );
}

export function SpectatorPanel(props: SpectatorPanelProps): ReactElement {
  return (
    <Bunker
      view={props.view as SpectatorView}
      player={false}
      names={props.names}
      viewerKey={props.viewerKey ?? null}
      standings={props.standings}
      clock={clockOf(props)}
    />
  );
}

// The phone's line: short parts, each whole (T141, T150): "6 wires · cut 4", the harmless wires
// marked so far, the hint; the penalty and the wires are in the scene.
export function InfoLine(props: SpectatorPanelProps): ReactElement {
  const bomb = props.view as Bomb;
  return (
    <span className="bd-line" data-testid="bd-line">
      <strong>
        {bomb.wires.length} wires · cut {bomb.cuts}
      </strong>
      {bomb.harmless.length === 0 ? null : (
        <span className="sk-chip bd-line-chip">Harmless {bomb.harmless.length}</span>
      )}
      {bomb.hint === null ? null : <span className="sk-chip smg-hint">{shortHint(bomb.hint)}</span>}
    </span>
  );
}
