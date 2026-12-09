/**
 * @file   games/mind-games/web/Table.tsx
 * @module games/mind-games/web
 * @brief  The round's table: a casino table with the countdown and the cards on its felt and the
 *         players seated behind its rail as figures; on a phone the felt surface alone.
 *
 * Responsibility: 02e §11, the table scene (O200, O202, O203, O204). The shared scene's table (@smg/ui
 *                 SceneTable) holds the countdown in large type, the same time as the round bar's
 *                 (`tableClock`, ./phases), and the cards (the children) on its felt. One figure per
 *                 player of the round sits around the rim from the round's start (./seats), the kit's
 *                 player figure of that player (O212 K2): the viewer's first and crowned at the
 *                 front, as many as the rim holds, the rest one "+N more" button that opens the
 *                 round bar's Players panel; the disc under a figure is neutral until the delayed
 *                 view shows its player's first choice, then it carries that season's colour (a
 *                 hidden switch stays hidden). Players who join or leave glide in
 *                 and out (the shared ring). Nothing here counts or decides. In the phone scene
 *                 (./useScene) there are no figures and no names: a felt surface the width of the
 *                 screen with the action only. The seats are decoration for a screen reader (the Players panel
 *                 and the lines say the same in words). The sky over the table is the layer the flights
 *                 are drawn in (./FlightBand), so one can leave its mover's figure.
 * Depends on:     react, @smg-game/mind-games (views), @smg/game-sdk (Figures, PhasedTiming),
 *                 @smg/ui (SceneTable), ./phases, ./seats, ./useScene
 * Used by:        ./Scene
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { Choice, SpectatorView } from '@smg-game/mind-games';
import type { Figures, PhasedTiming } from '@smg/game-sdk';
import { SceneTable } from '@smg/ui';
import type { ReactElement, ReactNode } from 'react';

import { tableClock } from './phases.js';
import { seatsOf } from './seats.js';
import type { SceneKind } from './useScene.js';

interface TableProps {
  readonly view: SpectatorView;
  readonly timing?: PhasedTiming | undefined;
  readonly viewerKey: string | null;
  readonly own: Choice | null;
  readonly names: Readonly<Record<string, string>>;
  // Every player's figure code by key (./seats figuresOf, O212 K2).
  readonly figures: Figures;
  readonly scene: SceneKind;
  readonly children: ReactNode;
}

// "+N more" opens the round bar's Players panel (the platform's button, `focus-players`).
const openPlayers = (): void => {
  document.querySelector<HTMLElement>('[data-testid="focus-players"]')?.click();
};

export function Table(p: TableProps): ReactElement {
  const { seats, unnamed } = seatsOf({
    view: p.view,
    viewerKey: p.viewerKey,
    own: p.own,
    names: p.names,
    figures: p.figures,
  });
  return (
    <div className="mg-table" data-testid="mind-table" data-scene={p.scene} data-sk-fit-fixed="">
      <SceneTable seats={seats} unnamed={unnamed} onMore={openPlayers} flat={p.scene === 'phone'}>
        {p.timing === undefined ? null : (
          <p className="mg-clock" data-testid="table-clock" aria-hidden="true">
            {tableClock(p.timing)}
          </p>
        )}
        {p.children}
      </SceneTable>
      {/* The layer the flights are drawn in (./FlightBand), over the seats and the cards. */}
      <div className="mg-sky" aria-hidden="true" />
    </div>
  );
}
