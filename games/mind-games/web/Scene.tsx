/**
 * @file   games/mind-games/web/Scene.tsx
 * @module games/mind-games/web
 * @brief  The round as one table scene: the phase strip, the standings, the table with its cards.
 *
 * Responsibility: 02e §11 (O202, O204). The stage of a player and of a spectator. The phase strip is the
 *                 scene's slim first row; below it the scene's body (`.mg-main`) holds everything
 *                 else on the scene itself: the standings as text on the room at the left edge (not
 *                 on a phone, which shows the action only: the countdown, the cards, the feed)
 *                 (the platform draws the feed's head, note and lines as text at the right edge,
 *                 ../../../apps/web/src/round/roundSplit.css), the table in the middle with the
 *                 cards on its felt, and the small controls the caller passes (`below`: "Hide my
 *                 switches", the phone's line). No bordered boxes beside the table. On a desktop
 *                 the standings and the table are one picture (`data-composition`, O211), designed
 *                 at 1280 × 720 and scaled as a whole by the platform
 *                 (../../../apps/web/src/round/useComposition), the feed's column with it; the
 *                 body is its frame, and "Hide my switches", a control, stays outside it at its
 *                 own size. The phone's body is a fitted root (the kit's useFitScale, `self`):
 *                 where the window is short its sizes follow `--fit` down to the kit's floor.
 *                 Which scene (the oval or the phone's felt surface) is ./useScene's.
 * Depends on:     react, @seasonal/kit/react (useFitScale), @smg-game/mind-games, @smg/game-sdk,
 *                 ./ChoiceButtons, ./PhaseStrip, ./Standings, ./Table, ./useScene
 * Used by:        ./MindInput, ./FeedPanels
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useFitScale } from '@seasonal/kit/react';
import { optionsOf, type Choice, type SpectatorView } from '@smg-game/mind-games';
import type { Figures, PhasedTiming, StandingRow } from '@smg/game-sdk';
import type { ReactElement, ReactNode } from 'react';

import { ChoiceButtons } from './ChoiceButtons.js';
import { PhaseStrip } from './PhaseStrip.js';
import { figuresOf, rosterOf } from './seats.js';
import { Standings } from './Standings.js';
import { Table } from './Table.js';
import { useScene } from './useScene.js';

interface SceneProps {
  readonly view: SpectatorView;
  readonly timing?: PhasedTiming | undefined;
  readonly standings: readonly StandingRow[] | undefined;
  readonly viewerKey: string | null;
  // The viewer's current choice, live; null without one (and for a spectator).
  readonly own: Choice | null;
  readonly names: Readonly<Record<string, string>>;
  // The round's figure codes by key, as the platform passes them (O212 K2).
  readonly figures: Figures | undefined;
  // Null: a spectator, who watches without choosing.
  readonly choose: ((c: Choice) => void) | null;
  readonly canAct: boolean;
  // Over the table's corner (a spectator's feed head), and under it (the controls).
  readonly head?: ReactNode;
  readonly below?: ReactNode;
}

// The table with the cards on its felt.
function tableOf(p: SceneProps, scene: ReturnType<typeof useScene>['scene']): ReactElement {
  return (
    <Table
      view={p.view}
      timing={p.timing}
      viewerKey={p.viewerKey}
      own={p.own}
      names={rosterOf(p.standings, p.names)}
      figures={figuresOf(p.standings, p.figures)}
      scene={scene}
    >
      <ChoiceButtons
        view={p.view}
        own={p.own}
        choose={p.choose}
        canAct={p.canAct}
        names={p.names}
        timing={p.timing}
      />
    </Table>
  );
}

export function Scene(p: SceneProps): ReactElement {
  const { scene, large } = useScene();
  const options = optionsOf(p.view.rules.allOption).length;
  const oval = scene === 'oval';
  // The phone's fit; the oval's picture is scaled by the platform instead (no ref given it).
  const fit = useFitScale<HTMLDivElement>(
    'mini-games',
    `${scene}|${String(large)}|${String(options)}`,
    true,
  );
  const table = tableOf(p, scene);
  return (
    <div
      className="mg-stage"
      data-testid="mind-stage"
      data-scene={scene}
      {...(large ? { 'data-large-text': '' } : {})}
    >
      <PhaseStrip view={p.view} timing={p.timing} />
      <div ref={oval ? undefined : fit} className="mg-main mg-scene">
        {oval ? (
          <div className="mg-composition" data-composition="">
            <Standings standings={p.standings} viewerKey={p.viewerKey} />
            {p.head}
            {table}
          </div>
        ) : (
          <>
            {p.head}
            {table}
          </>
        )}
        {p.below}
      </div>
    </div>
  );
}
