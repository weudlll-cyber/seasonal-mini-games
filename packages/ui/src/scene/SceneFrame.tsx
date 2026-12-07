/**
 * @file   packages/ui/src/scene/SceneFrame.tsx
 * @module ui/scene
 * @brief  The round screen's scene of the guessing games: standings, the game's object, the ranking.
 *
 * Responsibility: 02 §12.1 (O208), the part every guessing game shares; the game gives its object,
 *                 its ranking rows' content and its look (a class on the root). A desktop: three
 *                 parts side by side, the match standings on the left (the result's first rows,
 *                 kit K138: the first three and the viewer's own row, placing, name and points, in
 *                 the kit's plain list under a caption), the object in the centre as large as the
 *                 centre allows, the ranking on the right (./SceneRanking); in a narrow scene box
 *                 the standings over the ranking beside the object (O209). A phone: the object
 *                 small on top (`data-scene-row="top"`), the own row and the ranking under the
 *                 platform's input row (`data-scene-row="rest"`, the platform's layout
 *                 apps/web/src/round/roundScene.css); the standings are the Players panel's there.
 *                 Standings without rows draw nothing. The client ranks nothing: the standings and
 *                 the rows come in the server's order. The object is a fitted root (the kit's
 *                 `useFitScale`, `self`); what its floors leave over scrolls in its box, a Tab
 *                 stop while it does (`useScrollTabStop`). Layout and motion: ./sceneFrame.css.
 * Depends on:     react, @seasonal/kit/react (useFitScale, useScrollTabStop), @seasonal/kit/plain.css
 *                 (.sk-plain-list, .sk-caption), @seasonal/kit/scroll-box.css, ./SceneRanking,
 *                 ./sceneFrame.css
 * Used by:        ../index (games/<game>/web)
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import { useFitScale, useScrollTabStop } from '@seasonal/kit/react';
import type { ReactElement, ReactNode } from 'react';

import { SceneRanking, type SceneRankingProps, type SceneRankRow } from './SceneRanking.js';
import '@seasonal/kit/plain.css';
import '@seasonal/kit/scroll-box.css';
import './sceneFrame.css';

// One line of the match standings, as the platform hands them to a game (`StandingRow`).
export interface SceneStanding {
  readonly playerKey: string;
  readonly name: string;
  readonly rank: number;
  readonly points: number;
}

export interface SceneFrameProps<R extends SceneRankRow> {
  // The game's class on the scene's root, for its look (`gtn-studio`).
  readonly look: string;
  // The game's object, drawn in the centre.
  readonly object: ReactNode;
  readonly standings?: readonly SceneStanding[] | undefined;
  readonly viewerKey: string | null;
  readonly ranking: SceneRankingProps<R>;
  // The object's content in short: a new key fits it from its full size again.
  readonly fitKey?: string;
}

// The first three lines and the viewer's own where it is not among them (K138).
export function standingsShown(
  rows: readonly SceneStanding[],
  viewerKey: string | null,
): readonly SceneStanding[] {
  const top = rows.slice(0, 3);
  const own = rows.find((r) => r.playerKey === viewerKey);
  return own === undefined || top.includes(own) ? top : [...top, own];
}

function SceneStandings(p: {
  readonly rows: readonly SceneStanding[];
  readonly viewerKey: string | null;
}): ReactElement | null {
  if (p.rows.length === 0) return null;
  return (
    <section className="smg-scene-standings" aria-label="Match standings">
      <h2 className="sk-caption smg-scene-caption">Standings</h2>
      <ol className="sk-plain-list sk-plain-list--dense" data-testid="scene-standings">
        {standingsShown(p.rows, p.viewerKey).map((s) => (
          <li
            key={s.playerKey}
            className="smg-scene-row"
            data-own={s.playerKey === p.viewerKey ? 'true' : undefined}
          >
            <span className="smg-scene-place">{s.rank}</span>
            <span className="smg-scene-name" title={s.name}>
              {s.name}
            </span>
            {/* Thousands separators, en-US, as @smg/game-sdk's formatNumber writes them (T114). */}
            <span className="smg-scene-points">{s.points.toLocaleString('en-US')}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function SceneFrame<R extends SceneRankRow>(p: SceneFrameProps<R>): ReactElement {
  // The object is a fitted root (the kit's fit, floor 0.6): where its part of the window is
  // short, its sizes follow `--fit` down to the kit's floors; past them the rest scrolls in the
  // object's box (O111), a Tab stop, named, while it does (WCAG 2.1.1).
  const fit = useFitScale<HTMLDivElement>('mini-games', p.fitKey ?? 'scene', true);
  useScrollTabStop(fit, 'This round');
  return (
    <div className={`smg-scene ${p.look}`} data-testid="scene">
      <SceneStandings rows={p.standings ?? []} viewerKey={p.viewerKey} />
      <div ref={fit} className="smg-scene-object" data-scene-row="top">
        {p.object}
      </div>
      <SceneRanking {...p.ranking} />
    </div>
  );
}
