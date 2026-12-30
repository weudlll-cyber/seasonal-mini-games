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
 *                 at 1280 × 720 and scaled as a whole by the kit's fit (O221), the feed's column
 *                 with it (../../../apps/web/src/round/useComposition); the body is its frame, a
 *                 fitted root of the kit (useFitScale, `self`), and "Hide my switches", a
 *                 control, stays outside the picture at its own size. On a phone the fitted root
 *                 of the table is the platform's stage, the page grid's own item (apps/web
 *                 RoundBody): where the window is short its sizes follow `--fit` down to the kit's
 *                 floor. A phone draws no feed head here: the platform's info line says it
 *                 (`game.Line`, ./FeedPanels).
 *                 Which scene (the oval or the phone's felt surface) is ./useScene's.
 * Depends on:     react, @seasonal/kit/react (useFitScale), @smg-game/mind-games, @smg/game-sdk,
 *                 ./ChoiceButtons, ./PhaseStrip, ./Standings, ./Table, ./useScene
 * Used by:        ./MindInput, ./FeedPanels
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { useFitScale } from '@seasonal/kit/react';
import { optionsOf, type Choice, type SpectatorView } from '@smg-game/mind-games';
import type { Figures, PhasedTiming, StandingRow } from '@smg/game-sdk';
import { PictureBox } from '@smg/ui';
import type { ReactElement, ReactNode } from 'react';

import { ChoiceButtons } from './ChoiceButtons.js';
import { PhaseStrip } from './PhaseStrip.js';
import { figuresOf, rosterOf } from './seats.js';
import { Standings } from './Standings.js';
import { Table } from './Table.js';
import { useScene, type SceneKind } from './useScene.js';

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
  // A spectator's feed head (in the picture's bottom left corner; none on a phone), and the controls under it.
  readonly head?: ReactNode;
  readonly below?: ReactNode;
}

// The table with the cards on its felt.
function tableOf(p: SceneProps, scene: SceneKind): ReactElement {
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

// The picture's left edge: the standings, and under them a spectator's feed head in the corner a
// player's "Hide my switches" takes; the standings take the height the head leaves (standings.css).
function sideOf(p: SceneProps): ReactElement {
  const standings = <Standings standings={p.standings} viewerKey={p.viewerKey} />;
  if (p.head === undefined) return standings;
  return (
    <div className="mg-side">
      <div className="mg-side-room">{standings}</div>
      {p.head}
    </div>
  );
}

export function Scene(p: SceneProps): ReactElement {
  const scene = useScene();
  const options = optionsOf(p.view.rules.allOption).length;
  const oval = scene === 'oval';
  // On a desktop the body is the scene's fitted root (the kit's fit, O221) and the picture's box its
  // fixed part (@smg/ui PictureBox). On a phone the root is the platform's stage, the page grid's own
  // item (apps/web RoundBody), and the table is its fixed part (`data-sk-fit-fixed`).
  const fit = useFitScale<HTMLDivElement>(`${scene}|${String(options)}`, true);
  const table = tableOf(p, scene);
  return (
    <div className="mg-stage" data-testid="mind-stage" data-scene={scene}>
      <PhaseStrip view={p.view} timing={p.timing} />
      <div ref={oval ? fit : undefined} className="mg-main mg-scene">
        {oval ? (
          <div className="mg-composition" data-composition="">
            <PictureBox />
            {sideOf(p)}
            {table}
          </div>
        ) : (
          table
        )}
        {/* On a phone the caller's small controls are fixed parts of the fit too: the root is the box the stage gives it, and a
            part the fit does not count is cut at its edge. */}
        {p.below === undefined || oval ? (
          p.below
        ) : (
          <div className="mg-below" data-sk-fit-fixed="">
            {p.below}
          </div>
        )}
      </div>
    </div>
  );
}
