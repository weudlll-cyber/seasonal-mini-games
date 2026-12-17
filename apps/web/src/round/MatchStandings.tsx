/**
 * @file   apps/web/src/round/MatchStandings.tsx
 * @module web/round
 * @brief  The match's player standings on the result screen: rank, player, points, round wins.
 *
 * Responsibility: the sum over the match's ended rounds as the server ranks it (02 §9), as a
 *                 table with each player's bust before the name (O212 K2) and the viewer's
 *                 line highlighted like the placings, with the
 *                 placings' fixed columns so it fits a 390 px phone; nothing before the match
 *                 has a standing. The match summary shows the same table (../match/MatchSummary).
 *                 The viewer's own row stands in its place; where the head is pinned to the box's top edge (the docked
 *                 room, @smg/ui RoomPanel) the head holds a hidden-from-readers copy of it, shown while the row in the
 *                 list is out of sight: the way the round rankings pin it above the rows (../round/roomResultSide.css,
 *                 round 20). Where the table's wrapper is the part that scrolls, as in the match summary, it is the
 *                 kit's scroll box with whole rows (round 22) and says "More below".
 * Depends on:     react, @seasonal/kit/react (ScrollBox), @smg/contracts (MatchStandingView),
 *                 @smg/game-sdk (formatNumber), ./PlayerName
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { ScrollBox } from '@seasonal/kit/react';
import type { MatchStandingView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement, ReactNode } from 'react';

import '@seasonal/kit/scroll-box.css';
import { PlayerName } from './PlayerName.js';
import { rowAttrs } from './ResultParts.js';

function StandingRow(p: {
  readonly s: MatchStandingView;
  readonly viewerKey: string | null;
  // The head's pinned copy of the viewer's row (`rowAttrs`).
  readonly pinned?: boolean;
}): ReactElement {
  const { s, viewerKey } = p;
  return (
    <tr {...rowAttrs(s.playerKey === viewerKey, p.pinned)}>
      <td>{formatNumber(s.rank)}</td>
      <td>
        <span className="round-player">
          <PlayerName
            name={s.name}
            steps={s.steps}
            figure={{ code: s.figure, seed: s.playerKey }}
            kept
            after={
              s.playerKey === viewerKey ? <span className="round-you-mark"> (you)</span> : null
            }
          />
        </span>
      </td>
      <td>{formatNumber(s.points)}</td>
      <td>{formatNumber(s.wins)}</td>
    </tr>
  );
}

// The table's wrapper: the scroll box where it is the part that scrolls; inside a panel that
// scrolls (@smg/ui RoomPanel) a plain box, so the panel is the one box that pins the viewer's row.
function Wrap(p: { readonly inPanel: boolean; readonly children: ReactNode }): ReactElement {
  const attrs = {
    className: 'round-table-wrap',
    role: 'region',
    'aria-labelledby': 'standings-title',
    tabIndex: 0,
  };
  // It scrolls sideways at a large text size: a keyboard reaches it (axe).
  return p.inPanel ? (
    <div {...attrs}>{p.children}</div>
  ) : (
    <ScrollBox {...attrs} wholeRows>
      {p.children}
    </ScrollBox>
  );
}

export function MatchStandings({
  standings,
  viewerKey,
  inPanel = false,
}: {
  readonly standings: readonly MatchStandingView[];
  readonly viewerKey: string | null;
  readonly inPanel?: boolean;
}): ReactElement | null {
  if (standings.length === 0) return null;
  const pinned = standings.find((s) => s.playerKey === viewerKey);
  return (
    <section aria-labelledby="standings-title">
      <h2 id="standings-title">Match standings</h2>
      <Wrap inPanel={inPanel}>
        <table className="round-table" data-testid="match-standings" data-sk-volatile>
          <caption className="sk-visually-hidden">Match standings</caption>
          <thead data-pin="top">
            <tr>
              <th scope="col" className="round-col-place">
                Rank
              </th>
              <th scope="col">Player</th>
              <th scope="col" className="round-col-num">
                Points
              </th>
              <th scope="col" className="round-col-num">
                Wins
              </th>
            </tr>
            {pinned === undefined ? null : <StandingRow s={pinned} viewerKey={viewerKey} pinned />}
          </thead>
          <tbody>
            {standings.map((s) => (
              <StandingRow key={s.playerKey} s={s} viewerKey={viewerKey} />
            ))}
          </tbody>
        </table>
      </Wrap>
    </section>
  );
}
