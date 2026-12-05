/**
 * @file   games/mind-games/web/Standings.tsx
 * @module games/mind-games/web
 * @brief  The match standings in the round's left column: one compact line per player.
 *
 * Responsibility: 02e §11, the table look (O200). The standings as the server ranks them before this
 *                 round (the panel's `standings`, the platform's match standings in its order, equal
 *                 points sharing a place), each line the place, the name and the points; the
 *                 viewer's line is marked by a "you" tag and strong type besides its tint. The box
 *                 scrolls inside itself where the lines do not fit, and keeps the first three places
 *                 in sight (./table.css). The client ranks nothing. Not drawn on a phone
 *                 (./table.css), and not before a match has standings (the first round).
 * Depends on:     react, @smg/game-sdk (StandingRow)
 * Used by:        ./MindInput, ./FeedPanels
 * Spec:           docs/spec/02e-game-mind-games.md §9, §11
 */
import type { StandingRow } from '@smg/game-sdk';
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
      <ol className="mg-standings-rows" data-sk-volatile>
        {rows.map((s) => (
          <li
            key={s.playerKey}
            className="mg-standing"
            data-own={s.playerKey === p.viewerKey}
            data-testid="mind-standing"
          >
            <span className="mg-standing-place">{s.rank}</span>
            <span className="mg-standing-name" title={s.name}>
              {s.name}
              {s.playerKey === p.viewerKey ? <b className="mg-standing-you"> you</b> : null}
            </span>
            <span className="mg-standing-points">{s.points}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
