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
 *                 three places in sight and the viewer's own line stuck to its edge (./table.css; no
 *                 box, a soft veil behind the words, O203); on a phone it is compact lines (./phoneScene.css). The client
 *                 ranks nothing; nothing is drawn for a match without standings.
 * Depends on:     react, @smg/game-sdk (StandingRow), @smg/ui (Bust, NameWords: a name wraps between words only)
 * Used by:        ./MindInput, ./FeedPanels
 * Spec:           docs/spec/02e-game-mind-games.md §9, §11
 */
import type { StandingRow } from '@smg/game-sdk';
import { Bust, NameWords } from '@smg/ui';
import type { ReactElement } from 'react';

export function Standings(p: {
  readonly standings: readonly StandingRow[] | undefined;
  readonly viewerKey: string | null;
}): ReactElement | null {
  const rows = p.standings ?? [];
  if (rows.length === 0) return null;
  return (
    <section className="mg-standings" aria-label="Match standings" data-testid="mind-standings">
      <h2 className="mg-standings-title">Standings</h2>
      {/* Focusable, so the keyboard can scroll the list where it overflows (axe: scrollable-region-focusable). */}
      <ol className="mg-standings-rows" data-sk-volatile tabIndex={0}>
        {rows.map((s) => (
          <li
            key={s.playerKey}
            className="mg-standing"
            data-own={s.playerKey === p.viewerKey}
            data-testid="mind-standing"
          >
            <span className="mg-standing-place">{s.rank}</span>
            <span className="mg-standing-name">
              {/* The player's figure as a small bust before the name (O212 K2). */}
              <Bust code={s.figure} seed={s.playerKey} />
              <span className="mg-standing-text" title={s.name}>
                <NameWords name={s.name} />
              </span>
              {s.playerKey === p.viewerKey ? <b className="mg-standing-you"> you</b> : null}
            </span>
            <span className="mg-standing-points">{s.points}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
