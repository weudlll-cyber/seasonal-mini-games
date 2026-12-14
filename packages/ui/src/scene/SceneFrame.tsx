/**
 * @file   packages/ui/src/scene/SceneFrame.tsx
 * @module ui/scene
 * @brief  The round screen's scene of the guessing games: standings, the game's object, the ranking.
 *
 * Responsibility: 02 §12.1 (O208), the part every guessing game shares; the game gives its object,
 *                 its ranking rows' content and its look (a class on the root). A desktop: three
 *                 parts side by side, the match standings on the left (the result's first rows,
 *                 kit K138: the first three and the viewer's own row, placing, the player's bust
 *                 (../Bust, O212 K2), name and points, in
 *                 the kit's plain list under a caption), the object in the centre as large as the
 *                 centre allows, the ranking on the right (./SceneRanking); in a narrow scene box
 *                 the standings over the ranking beside the object (O209). A phone: the object
 *                 small on top (`data-scene-row="top"`), the own row and the ranking under the
 *                 platform's input row (`data-scene-row="rest"`, the platform's layout
 *                 apps/web/src/round/roundScene.css); the standings are the Players panel's there.
 *                 Standings without rows draw nothing. The client ranks nothing: the standings and
 *                 the rows come in the server's order. On a desktop the scene is one picture
 *                 (`data-composition`, O211), designed at 1280 × 720 and scaled as a whole by the
 *                 kit's fit of its frame (the platform's stage, O221), the object with it; on a
 *                 phone (./useSceneView) the object is a fitted root of its own (the kit's `useFitScale`, `self`). What the
 *                 floors leave over scrolls in the object's box, a Tab stop while it does
 *                 (`useScrollTabStop`). Layout and motion: ./sceneFrame.css.
 * Depends on:     react, @seasonal/kit/react (useFitScale, useScrollHint, useScrollTabStop,
 *                 useWholeRows), @seasonal/kit/plain.css
 *                 (.sk-plain-list, .sk-caption), @seasonal/kit/scroll-box.css, ../Bust,
 *                 ./SceneRanking, ./PictureBox, ./useSceneView, ./sceneFrame.css
 * Used by:        ../index (games/<game>/web)
 * Spec:           docs/spec/02-game-guess-the-number.md §12.1
 */
import { useFitScale, useScrollHint, useScrollTabStop, useWholeRows } from '@seasonal/kit/react';
import { useCallback, useRef, type ReactElement, type ReactNode } from 'react';

import { Bust } from '../Bust.js';
import { PictureBox } from './PictureBox.js';
import { SceneRanking, type SceneRankingProps, type SceneRankRow } from './SceneRanking.js';
import { useSceneView } from './useSceneView.js';
import '@seasonal/kit/plain.css';
import '@seasonal/kit/scroll-box.css';
import './sceneFrame.css';

// One line of the match standings, as the platform hands them to a game (`StandingRow`).
export interface SceneStanding {
  readonly playerKey: string;
  readonly name: string;
  readonly rank: number;
  readonly points: number;
  // The player's figure code, as the server sends it (O212 K2).
  readonly figure?: string | undefined;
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
  // The object's box, where it scrolls, shows whole lines only above "More below" (the kit's whole
  // rows). Not for an object that is one drawing: it would be hidden as a whole.
  readonly objectWholeRows?: boolean;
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

// What of a name stays in sight at least: its first ten characters, with the ellipsis where it is
// longer (the kit's name rule K177).
function kept(name: string): string {
  const chars = Array.from(name);
  return chars.length <= 10 ? name : `${chars.slice(0, 10).join('')}…`;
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
            <Bust code={s.figure} seed={s.playerKey} />
            <span className="smg-scene-name" title={s.name} data-keep={kept(s.name)}>
              <span>{s.name}</span>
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
  // On a desktop the whole scene is one picture, the fixed part of its frame's fit (./PictureBox; the
  // platform's stage is a fitted root of the kit, O211, O221): its `--fit` is the picture's, so the object takes
  // it. Elsewhere (a phone) the object is a fitted root of its own (the kit's fit, floor 0.6): where
  // its part of the window is short, its sizes follow `--fit` down to the kit's floors. Past them the
  // rest scrolls in the object's box (O111), a Tab stop, named, while it does (WCAG 2.1.1).
  const { picture } = useSceneView();
  const fit = useFitScale<HTMLDivElement>(
    'mini-games',
    `${p.fitKey ?? 'scene'}|${String(picture)}`,
    true,
  );
  const scrolls = useScrollTabStop(undefined, 'This round');
  const box = useRef<HTMLDivElement | null>(null);
  const unwatched = useRef<HTMLDivElement | null>(null);
  // On a phone the kit's fit marks the object it fits; inside a desktop's picture nothing would, and
  // the object would scroll with no sign (the warning line under the scene takes that height away).
  const marked = p.objectWholeRows === true && picture;
  useScrollHint(marked ? box : unwatched);
  useWholeRows(box, p.objectWholeRows === true);
  const object = useCallback(
    (el: HTMLDivElement | null): void => {
      box.current = el;
      fit.current = picture ? null : el;
      // A fit of its own left from before the window became a desktop's would hide the picture's.
      if (picture && el !== null) {
        el.style.removeProperty('--fit');
        el.removeAttribute('data-sk-fit-scale');
      }
      scrolls(el);
    },
    [picture, fit, scrolls],
  );
  return (
    <div
      className={`smg-scene ${p.look}`}
      data-testid="scene"
      {...(picture ? { 'data-composition': '' } : {})}
    >
      {picture ? <PictureBox /> : null}
      <SceneStandings rows={p.standings ?? []} viewerKey={p.viewerKey} />
      <div
        ref={object}
        className={marked ? 'smg-scene-object sk-scroll-box' : 'smg-scene-object'}
        data-scene-row="top"
      >
        {p.object}
      </div>
      <SceneRanking {...p.ranking} />
    </div>
  );
}
