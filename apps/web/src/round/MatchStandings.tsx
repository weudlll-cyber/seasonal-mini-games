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
 *                 In the docked room's scrolling panel (`pinOwn`) the viewer's row stands once more
 *                 at the top of the list, pinned, unless it is the first row: the "More below" fade
 *                 never covers it (O218 4; the pinned copy of the round rankings, @smg/ui SceneRanking).
 * Depends on:     react, @smg/contracts (MatchStandingView), @smg/game-sdk (formatNumber),
 *                 ./PlayerName
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { MatchStandingView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { PlayerName } from './PlayerName.js';
import { rowAttrs } from './ResultParts.js';

function StandingRow(p: {
  readonly s: MatchStandingView;
  readonly viewerKey: string | null;
  // The pinned copy of the viewer's own row (O218 4): hidden from a screen reader, which has the row.
  readonly pinned?: boolean;
}): ReactElement {
  const { s, viewerKey } = p;
  return (
    <tr {...rowAttrs(s.playerKey === viewerKey, p.pinned === true, 'standing-own')}>
      <td>{formatNumber(s.rank)}</td>
      <td>
        <span className="round-player">
          <PlayerName
            name={s.name}
            steps={s.steps}
            figure={{ code: s.figure, seed: s.playerKey }}
          />
          {s.playerKey === viewerKey ? <span className="round-you-mark"> (you)</span> : null}
        </span>
      </td>
      <td>{formatNumber(s.points)}</td>
      <td>{formatNumber(s.wins)}</td>
    </tr>
  );
}

export function MatchStandings({
  standings,
  viewerKey,
  pinOwn = false,
}: {
  readonly standings: readonly MatchStandingView[];
  readonly viewerKey: string | null;
  // The viewer's own row stands once more at the top of the list, unless it is the first row (the
  // docked room's panel, where the "More below" fade covers the foot of the list, O218 4).
  readonly pinOwn?: boolean;
}): ReactElement | null {
  if (standings.length === 0) return null;
  const own = standings.find((s) => s.playerKey === viewerKey);
  const pinned = pinOwn && own !== undefined && standings[0]?.playerKey !== viewerKey ? own : null;
  return (
    <section aria-labelledby="standings-title">
      <h2 id="standings-title">Match standings</h2>
      {/* It scrolls sideways at a large text size: a keyboard reaches it (axe). */}
      <div
        className="round-table-wrap"
        role="region"
        aria-labelledby="standings-title"
        tabIndex={0}
      >
        <table className="round-table" data-testid="match-standings" data-sk-volatile>
          <caption className="smg-visually-hidden">Match standings</caption>
          <thead>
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
            {pinned === null ? null : <StandingRow s={pinned} viewerKey={viewerKey} pinned />}
            {standings.map((s) => (
              <StandingRow key={s.playerKey} s={s} viewerKey={viewerKey} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
