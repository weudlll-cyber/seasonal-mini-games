/**
 * @file   games/bomb-defusal/web/Bunker.tsx
 * @module games/bomb-defusal/web
 * @brief  Seasonal Bomb Defusal's round scene: the bunker in the shared scene frame.
 *
 * Responsibility: 02c §11.1 (O208). The shared frame (@smg/ui SceneFrame: the match standings, the
 *                 object, the ranking with the viewer's own row pinned) with the game's object, the
 *                 bunker: the bomb's facts (./BombFacts: wires and cuts, the penalty, the hint, the
 *                 harmless wires; a spectator's also the wires) above the drawn bomb (./BombArt),
 *                 which shows only the viewer's own correct cuts from their own best attempt, the
 *                 server's `ranking.own.best` (D4), and the round's time left on its timer (the
 *                 platform's clock, `clock`). The ranking's rows are the server's
 *                 (`view.ranking`), each drawn by ./RankLine. The same scene for a player and a
 *                 spectator; a spectator has no own row, so no cut is drawn. The look is
 *                 ./bunker.css.
 * Depends on:     react, @smg-game/bomb-defusal (views), @smg/game-sdk (Figures, StandingRow), @smg/ui
 *                 (SceneFrame), ./BombArt, ./bombClock (type), ./BombFacts, ./RankLine
 * Used by:        ./panels
 * Spec:           docs/spec/02c-game-bomb-defusal.md §10, §11, §11.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { SpectatorView } from '@smg-game/bomb-defusal';
import type { Figures, StandingRow } from '@smg/game-sdk';
import { SceneFrame } from '@smg/ui';
import type { ReactElement } from 'react';

import { BombArt, ownCuts } from './BombArt.js';
import type { RoundClock } from './bombClock.js';
import { BombFacts } from './BombFacts.js';
import { RankLine, rankSignature, type RankRow } from './RankLine.js';

export interface BunkerProps {
  // A player's view or a spectator's: both carry the bomb and the ranking.
  readonly view: SpectatorView;
  // A player's own row is the server's `ranking.own`; a spectator sees the wires as chips.
  readonly player: boolean;
  readonly names: Readonly<Record<string, string>>;
  readonly viewerKey: string | null;
  readonly standings?: readonly StandingRow[] | undefined;
  // Each player's figure code by key, for the ranking rows' busts (O212 K2).
  readonly figures?: Figures | undefined;
  // The round's end and the server's time, for the drawn timer; null reads "--:--".
  readonly clock: RoundClock | null;
}

export function Bunker(p: BunkerProps): ReactElement {
  const v = p.view;
  const cuts = ownCuts(v.ranking.own);
  const renderRow = (r: RankRow): ReactElement => (
    <RankLine
      row={r}
      name={p.names[r.playerId] ?? r.playerId}
      you={r.playerId === p.viewerKey}
      cuts={v.cuts}
    />
  );
  const object = (
    <div className="bd-stage">
      <BombFacts bomb={v} showWires={!p.player} />
      <BombArt
        wires={v.wires}
        harmless={v.harmless}
        cuts={cuts}
        attempt={v.ranking.own?.best?.receiveSeq ?? null}
        label={p.player ? 'Your bomb' : 'The bomb'}
        clock={p.clock}
      />
    </div>
  );
  // The object fits anew when its parts change in number (a hint, harmless wires).
  const fitKey = [v.hint === null, v.harmless.length, v.wires.length];
  return (
    <SceneFrame
      look="bd-bunker"
      object={object}
      standings={p.standings}
      viewerKey={p.viewerKey}
      ranking={{ ...v.ranking, renderRow, signature: rankSignature, figures: p.figures }}
      fitKey={fitKey.join('|')}
    />
  );
}
