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
 *                 The viewer's own row stands in its place and, as the body's first row, has the kit's pinned copy (`data-sk-own-pin`,
 *                 v0.66.2, O290): at the scroll box's top edge under the head while the row is out of sight. The wrapper is the
 *                 panel's body (a result room) or, where the table is the part that scrolls, as in the match summary, the kit's
 *                 scroll box with whole rows (round 22), which says "More below".
 *                 In a result room's panel the team result that follows is the table's foot (`tail`): the kit holds the
 *                 viewer's row inside its table, so a table that ended above the team result let the row scroll away
 *                 at the end of the panel.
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
import { pinAttrs, rowAttrs } from './ResultParts.js';

function StandingRow(p: {
  readonly s: MatchStandingView;
  readonly viewerKey: string | null;
  // The kit's pinned copy of the viewer's row (./ResultParts pinAttrs).
  readonly copy?: boolean;
}): ReactElement {
  const { s, viewerKey } = p;
  return (
    <tr {...(p.copy === true ? pinAttrs : rowAttrs(s.playerKey === viewerKey))}>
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
// scrolls (@smg/ui RoomPanel) a plain box, so the panel is the one box that scrolls.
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
    <ScrollBox {...attrs}>{p.children}</ScrollBox>
  );
}

export function MatchStandings({
  standings,
  viewerKey,
  inPanel = false,
  tail,
}: {
  readonly standings: readonly MatchStandingView[];
  readonly viewerKey: string | null;
  readonly inPanel?: boolean;
  // What follows the rows in the same scrolling body (the team result): it is the table's foot, so the table reaches
  // to the end of the body and the kit holds the viewer's row at the box's edge to the very end (it left the box
  // when the table ended above this).
  readonly tail?: ReactNode;
}): ReactElement | null {
  if (standings.length === 0) return null;
  // Every wrapper is a scroll box (the panel's body or the kit's ScrollBox): the viewer's row has its pinned copy.
  const own = standings.find((s) => s.playerKey === viewerKey);
  return (
    <section aria-labelledby="standings-title">
      {/* In a panel its heading is the panel's head, above the scrolling body. */}
      {inPanel ? null : <h2 id="standings-title">Match standings</h2>}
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
          </thead>
          <tbody>
            {own === undefined ? null : (
              <StandingRow key="pin" s={own} viewerKey={viewerKey} copy />
            )}
            {standings.map((s) => (
              <StandingRow key={s.playerKey} s={s} viewerKey={viewerKey} />
            ))}
          </tbody>
          {tail === undefined ? null : (
            <tfoot>
              <tr>
                <td colSpan={4}>{tail}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </Wrap>
    </section>
  );
}
