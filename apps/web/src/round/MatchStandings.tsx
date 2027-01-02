/**
 * @file   apps/web/src/round/MatchStandings.tsx
 * @module web/round
 * @brief  The match's player standings on the result screen: rank, player, points, round wins.
 *
 * Responsibility: the sum over the match's ended rounds as the server ranks it (02 §9), as the kit's `Ranking` table
 *                 (K323) with each player's bust before the name (O212 K2) and the viewer's line marked as the kit marks
 *                 it (`data-sk-own`: bold, with its bar, held under the head while it is out of sight, O290); nothing
 *                 before the match has a standing. The places are the server's (`rank`, shared ones stay shared). The
 *                 match summary shows the same table (../match/MatchSummary). The block is the kit's scroll box where the
 *                 table is the part that scrolls, as in the match summary, and a plain box (`scroll={false}`) inside a
 *                 panel that scrolls (@smg/ui RoomPanel), so the panel is the one box that scrolls.
 * Depends on:     react, @seasonal/kit/react (Ranking), @smg/contracts (MatchStandingView),
 *                 @smg/game-sdk (formatNumber), ./PlayerName, ./ResultParts (Shortened)
 * Used by:        ./ResultScreen, ./RoomResult, ../match/MatchSummary
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { Ranking, type RankRowBase } from '@seasonal/kit/react';
import type { MatchStandingView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { PlayerName } from './PlayerName.js';
import { Shortened } from './ResultParts.js';

interface StandingRow extends RankRowBase {
  readonly s: MatchStandingView;
}

const COLUMNS = [
  { id: 'player', head: 'Player' },
  { id: 'points', head: <Shortened long="Points" short="Pts" />, className: 'round-col-num' },
  { id: 'wins', head: 'Wins', className: 'round-col-num' },
];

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
  const rows: StandingRow[] = standings.map((s) => ({
    key: s.playerKey,
    place: s.rank,
    s,
    // The capture's mask for what changes between two looks (the standings move while a match runs).
    attrs: { 'data-sk-volatile': '' },
  }));
  return (
    <section aria-labelledby="standings-title">
      <h2 id="standings-title">Match standings</h2>
      <Ranking
        form="table"
        label="Match standings"
        data-testid="match-standings"
        rows={rows}
        {...(viewerKey === null ? {} : { own: viewerKey })}
        scroll={!inPanel}
        placeHead={<Shortened long="Rank" short="#" />}
        placeText={(row) => formatNumber(row.s.rank)}
        columns={COLUMNS}
        renderCells={({ s }) => [
          <span key="player" className="round-player">
            <PlayerName
              name={s.name}
              steps={s.steps}
              figure={{ code: s.figure, seed: s.playerKey }}
              kept
              after={
                s.playerKey === viewerKey ? <span className="round-you-mark"> (you)</span> : null
              }
            />
          </span>,
          formatNumber(s.points),
          formatNumber(s.wins),
        ]}
      />
    </section>
  );
}
