/**
 * @file   games/mind-games/web/Standings.tsx
 * @module games/mind-games/web
 * @brief  The match standings, text on the room at the scene's left edge: one compact line per player.
 *
 * Responsibility: 02e §11, the table scene (O200, O202). The standings as the server ranks them (the
 *                 panel's `standings`, the platform's match standings in its order, equal points
 *                 sharing a place; in round 1 everyone at 0), each line the place, the player's
 *                 bust (the kit's player figure, O212 K2), the name and the points; the viewer's line is marked by a "you" tag and strong type besides its tint.
 *                 The list is a whole number of lines tall and scrolls where there are more, the first
 *                 three places in sight (./standings.css; no box, a soft veil behind the words, O203). The
 *                 viewer's line is marked `data-sk-own`: the kit holds it at the list's edge while it is out of
 *                 sight (O229), the game builds no copy; on a phone
 *                 it is compact lines (./phoneScene.css). The client ranks nothing; nothing is drawn
 *                 for a match without standings.
 * Depends on:     react, @seasonal/kit (scroll-box.css), @smg/game-sdk (StandingRow), @smg/ui (Bust, KeptName)
 * Used by:        ./MindInput, ./FeedPanels
 * Spec:           docs/spec/02e-game-mind-games.md §9, §11
 */
import type { StandingRow } from '@smg/game-sdk';
import { Bust, KeptName } from '@smg/ui';
import { type ReactElement } from 'react';

import '@seasonal/kit/scroll-box.css';

interface Props {
  readonly standings: readonly StandingRow[] | undefined;
  readonly viewerKey: string | null;
}

// One line's parts; the viewer's carries the "you" tag.
function Parts(p: { readonly row: StandingRow; readonly you: boolean }): ReactElement {
  return (
    <>
      <span className="mg-standing-place">{p.row.rank}</span>
      <span className="mg-standing-name">
        {/* The player's figure as a small bust before the name (O212 K2). */}
        <Bust code={p.row.figure} seed={p.row.playerKey} />
        <KeptName name={p.row.name} />
        {p.you ? <b className="mg-standing-you"> you</b> : null}
      </span>
      <span className="mg-standing-points">{p.row.points}</span>
    </>
  );
}

// The list, mounted only with rows.
function Lines(p: {
  readonly rows: readonly StandingRow[];
  readonly viewerKey: string | null;
}): ReactElement {
  return (
    // Focusable, so the keyboard can scroll the list where it overflows (axe: scrollable-region-focusable).
    <ol className="mg-standings-rows sk-scroll-box" data-sk-volatile tabIndex={0}>
      {p.rows.map((s) => {
        const you = s.playerKey === p.viewerKey;
        return (
          <li
            key={s.playerKey}
            className="mg-standing"
            data-own={you}
            data-sk-own={you ? '' : undefined}
            data-testid="mind-standing"
          >
            <Parts row={s} you={you} />
          </li>
        );
      })}
    </ol>
  );
}

export function Standings(p: Props): ReactElement | null {
  const rows = p.standings ?? [];
  if (rows.length === 0) return null;
  return (
    <section className="mg-standings" aria-label="Match standings" data-testid="mind-standings">
      <h2 className="mg-standings-title">Standings</h2>
      <Lines rows={rows} viewerKey={p.viewerKey} />
    </section>
  );
}
